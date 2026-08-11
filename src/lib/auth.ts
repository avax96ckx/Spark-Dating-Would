import { supabase } from "@/lib/supabase";
import { mapSupabaseUser } from "@/contexts/AuthContext";
import type { AuthUser } from "@/types";

export class AuthService {
  async sendOtp(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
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
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) throw error;

    const { data: updateData, error: updateError } = await supabase.auth.updateUser({
      password,
      data: { username },
    });
    if (updateError) throw updateError;

    // Ensure user_profiles row exists with onboarding_completed = true
    await supabase.from("user_profiles").upsert({
      id: updateData.user.id,
      email,
      username,
      onboarding_completed: false,
      last_active_at: new Date().toISOString(),
    }, { onConflict: "id" });

    return mapSupabaseUser(updateData.user);
  }

  async signInWithPassword(email: string, password: string): Promise<AuthUser> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;

    // Update last_active_at
    await supabase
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
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }
}

export const authService = new AuthService();
