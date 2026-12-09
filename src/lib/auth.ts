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
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
  }

  async verifyOtpAndSetPassword(
    email: string,
    token: string,
    password: string,
    username: string
  ): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    const normalizedUsername = username.trim();

    if (!/^\d{6}$/.test(token)) {
      throw new Error("Enter the complete 6-digit verification code.");
    }
    if (password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }
    if (normalizedUsername.length < 2 || normalizedUsername.length > 30) {
      throw new Error("Username must be between 2 and 30 characters.");
    }

    const { data: verification, error: verificationError } = await supabase.auth.verifyOtp({
      email: normalizedEmail,
      token,
      type: "email",
    });
    if (verificationError) throw verificationError;
    if (!verification.user) throw new Error("Email verification could not be completed.");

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

  async resetPassword(email: string) {
    const normalizedEmail = validateEmail(email);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }
}

export const authService = new AuthService();
