import { supabase } from "@/lib/supabase";
import { mapSupabaseUser } from "@/contexts/AuthContext";
import type { AuthUser } from "@/types";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const validateEmail = (email: string) => {
  const normalized = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error("Please enter a valid email address.");
  }
  return normalized;
};

export class AuthService {
  async sendOtp(email: string) {
    const normalizedEmail = validateEmail(email);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
        // Support both numeric OTP templates and email confirmation links.
        emailRedirectTo: `${window.location.origin}/register?verified=1`,
      },
    });
    if (error) throw error;
  }

  async verifyEmailOtp(email: string, token: string): Promise<void> {
    const normalizedEmail = validateEmail(email);
    if (!/^\d{4}$/.test(token)) {
      throw new Error("Enter the complete 4-digit verification code.");
    }

    // Always verify the code entered for this registration attempt.
    // A pre-existing session for the same email must not bypass OTP validation.
    const { data, error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token,
      type: "email",
    });
    if (error) throw error;
    if (!data.user) throw new Error("Email verification could not be completed.");
  }

  async verifyOtpAndSetPassword(
    email: string,
    token: string,
    password: string,
    username: string,
    dateOfBirth: string
  ): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    const normalizedUsername = username.trim();

    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }
    if (normalizedUsername.length < 2 || normalizedUsername.length > 30) {
      throw new Error("Username must be between 2 and 30 characters.");
    }
    const birthDate = new Date(`${dateOfBirth}T00:00:00`);
    if (!dateOfBirth || Number.isNaN(birthDate.getTime())) {
      throw new Error("Please enter a valid date of birth.");
    }
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();
    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) age--;
    if (age < 18 || age > 100) throw new Error("You must be between 18 and 100 years old to use Spark Dating.");

    // The OTP is verified on the previous registration step. Do not consume
    // the same one-time code a second time while saving the password.
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    const verifiedSession = sessionData.session;
    const sessionMatchesEmail =
      verifiedSession?.user?.email?.toLowerCase() === normalizedEmail &&
      Boolean(verifiedSession.user.email_confirmed_at);

    if (!sessionMatchesEmail) {
      await this.verifyEmailOtp(normalizedEmail, token);
    }

    const { data, error } = await supabase.auth.updateUser({
      password,
      data: { username: normalizedUsername },
    });
    if (error) throw error;
    if (!data.user) throw new Error("Your account was verified but the profile could not be loaded.");

    const { error: profileError } = await supabase.from("user_profiles").upsert(
      {
        id: data.user.id,
        email: normalizedEmail,
        username: normalizedUsername,
        date_of_birth: dateOfBirth,
        age,
        onboarding_completed: false,
        last_active_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (profileError) {
      throw new Error("Your account was created, but profile setup failed. Please sign in again or contact support.");
    }

    return mapSupabaseUser(data.user);
  }

  async signInWithGoogle(): Promise<void> {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw error;
  }

  async signInWithPassword(email: string, password: string): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    if (!password) throw new Error("Please enter your password.");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw error;
    if (!data.user) throw new Error("Sign in failed. Please try again.");

    // Activity tracking is best-effort and must never block a valid sign-in.
    void supabase
      .from("user_profiles")
      .update({ last_active_at: new Date().toISOString() })
      .eq("id", data.user.id);

    return mapSupabaseUser(data.user);
  }

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  async updatePassword(password: string): Promise<void> {
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      throw new Error("Your reset session has expired. Request a new password reset email.");
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  }

  async resetPassword(email: string) {
    const normalizedEmail = validateEmail(email);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }
}

export const authService = new AuthService();
