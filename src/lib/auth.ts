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

const getAuthErrorMessage = (error: { message?: string; code?: string }) => {
  const message = (error.message || "").toLowerCase();
  if (
    message.includes("token has expired") ||
    message.includes("otp_expired") ||
    message.includes("invalid token") ||
    message.includes("invalid otp") ||
    message.includes("otp is invalid")
  ) {
    return "This verification code has expired or is incorrect. Request a new 6-digit code and try again.";
  }
  if (message.includes("rate limit") || message.includes("too many")) {
    return "Too many attempts. Please wait a little before requesting another code.";
  }
  if (message.includes("invalid login credentials")) {\n    return "Email or password is incorrect. Check your details or reset your password.";\n  }\n  if (message.includes("email not confirmed")) {\n    return "Please verify your email before signing in. Request a new verification code if needed.";\n  }\n  if (message.includes("already registered") || message.includes("user already exists")) {
    return "An account with this email already exists. Please sign in instead.";
  }
  return error.message || "Something went wrong. Please try again.";
};

export class AuthService {
  async sendOtp(email: string) {
    const normalizedEmail = validateEmail(email);
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: true },
    });
    if (error) throw new Error(getAuthErrorMessage(error));
  }

  async verifyEmailOtp(email: string, token: string) {
    const normalizedEmail = validateEmail(email);
    const code = token.trim();

    if (!/^\d{4}$/.test(code)) {
      throw new Error("Enter the complete 6-digit verification code.");
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token: code,
      type: "email",
    });

    if (error) throw new Error(getAuthErrorMessage(error));
    if (!data.user || !data.session) {
      throw new Error("Email verification did not complete. Request a new code and try again.");
    }

    return mapSupabaseUser(data.user);
  }

  async completeRegistration(
    password: string,
    username: string,
    dateOfBirth: string
  ): Promise<AuthUser> {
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
    if (age < 18) throw new Error("You must be 18 or older to use Spark Dating.");

    // Require the verified Supabase session before allowing profile/password setup.
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw new Error(getAuthErrorMessage(sessionError));
    const currentUser = sessionData.session?.user;
    if (!currentUser?.email || !currentUser.email_confirmed_at) {
      throw new Error("Verify your email with the 6-digit code before creating your account.");
    }

    const { data, error } = await supabase.auth.updateUser({
      password,
      data: { username: normalizedUsername },
    });
    if (error) throw new Error(getAuthErrorMessage(error));
    if (!data.user) throw new Error("Your account could not be completed. Please try again.");

    const { error: profileError } = await supabase.from("user_profiles").upsert(
      {
        id: data.user.id,
        email: data.user.email ?? currentUser.email,
        username: normalizedUsername,
        date_of_birth: dateOfBirth,
        age,
        onboarding_completed: false,
        last_active_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (profileError) {
      throw new Error("Your email is verified, but profile setup could not be saved. Please try again.");
    }

    return mapSupabaseUser(data.user);
  }

  async signInWithPassword(email: string, password: string): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    if (!password) throw new Error("Please enter your password.");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) throw new Error(getAuthErrorMessage(error));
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
    if (error) throw new Error(getAuthErrorMessage(error));
  }

  async resetPassword(email: string) {
    const normalizedEmail = validateEmail(email);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw new Error(getAuthErrorMessage(error));
  }
}

export const authService = new AuthService();
