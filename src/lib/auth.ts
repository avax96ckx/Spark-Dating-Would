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
  private async registrationOtp(payload: Record<string, string>) {
    const { data, error } = await supabase.functions.invoke("spark-registration-otp", { body: payload });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data;
  }

  async sendOtp(email: string) {
    const normalizedEmail = validateEmail(email);
    await this.registrationOtp({ action: "send", email: normalizedEmail });
  }

  async verifyEmailOtp(email: string, token: string): Promise<string> {
    const normalizedEmail = validateEmail(email);
    if (!/^\d{4}$/.test(token)) {
      throw new Error("Enter the complete 4-digit verification code.");
    }
    const result = await this.registrationOtp({ action: "verify", email: normalizedEmail, code: token });
    if (typeof result?.proof !== "string" || result.proof.length < 32) throw new Error("Email verification could not be completed. Please try again.");
    return result.proof;
  }

  async verifyOtpAndSetPassword(
    email: string,
    proof: string,
    password: string,
    username: string,
    dateOfBirth: string
  ): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    if (password.length < 8) throw new Error("Password must be at least 8 characters long.");
    await this.registrationOtp({
      action: "complete",
      email: normalizedEmail,
      password,
      username: username.trim(),
      dateOfBirth,
      proof,
    });
    const { data, error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) throw error;
    if (!data.user) throw new Error("Your account was created, but sign in could not be completed.");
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
