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
  async registerWithPassword(
    email: string,
    password: string,
    username: string,
    phone: string,
    dateOfBirth: string,
    country: string,
    city: string,
    gender: string,
    interestedIn: string,
    relationshipGoal: string
  ): Promise<AuthUser> {
    const normalizedEmail = validateEmail(email);
    const cleanUsername = username.trim();
    const cleanPhone = phone.replace(/[^0-9]/g, "");
    const callingCode = ({ Tanzania: "+255", Kenya: "+254", Uganda: "+256", Rwanda: "+250", Burundi: "+257", "DR Congo": "+243", Nigeria: "+234", Ghana: "+233", "South Africa": "+27", Zambia: "+260", Malawi: "+265", Ethiopia: "+251", Somalia: "+252", "United States": "+1", Canada: "+1", "United Kingdom": "+44", India: "+91", "United Arab Emirates": "+971", "Saudi Arabia": "+966", Australia: "+61" } as Record<string, string>)[country];
    if (password.length < 8) throw new Error("Password must be at least 8 characters long.");
    if (!cleanUsername) throw new Error("Please enter a username.");
    if (!callingCode) throw new Error("Please select your country.");
    // Accept national numbers with or without a leading trunk zero (e.g. 0712...).
    const nationalPhone = cleanPhone.replace(/^0+/, "");
    if (!/^\\d{7,12}$/.test(nationalPhone)) {
      throw new Error("Enter a valid phone number. You can include or omit the first 0.");
    }
    const normalizedPhone = callingCode + nationalPhone;
    if (!city.trim()) throw new Error("Please enter your city.");
    if (!gender || !interestedIn || !relationshipGoal) throw new Error("Please complete your dating preferences.");

    const birth = new Date(`${dateOfBirth}T00:00:00`);
    if (!dateOfBirth || Number.isNaN(birth.getTime())) throw new Error("Please enter a valid date of birth.");
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
    if (age < 18) throw new Error("You must be 18 or older to use Spark Dating.");

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          username: cleanUsername,
          phone: normalizedPhone,
          date_of_birth: dateOfBirth,
          country,
          city: city.trim(),
          gender,
          interested_in: interestedIn,
          relationship_goal: relationshipGoal,
        },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error("Account creation failed. Please try again.");
    if (!data.session) {
      throw new Error("Akaunti imeundwa lakini Supabase bado inahitaji uthibitisho wa email. Zima Email confirmations kwenye Supabase Dashboard > Authentication > Providers > Email ili usajili na kuingia vifanye kazi bila OTP.");
    }

    const { error: profileError } = await supabase.from("user_profiles").upsert({
      id: data.user.id,
      email: normalizedEmail,
      username: cleanUsername,
      date_of_birth: dateOfBirth,
      age,
    }, { onConflict: "id", ignoreDuplicates: true });
    if (profileError) {
      // The auth account is valid; profile onboarding can complete the profile later.
      console.warn("Initial profile creation deferred to onboarding:", profileError.message);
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
