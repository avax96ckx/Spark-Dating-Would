import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";
import type { AuthUser } from "@/types";

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
});

export function mapSupabaseUser(user: User): AuthUser {
  const email = user.email ?? "";
  return {
    id: user.id,
    email,
    phone: typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : undefined,
    username:
      user.user_metadata?.username ||
      user.user_metadata?.full_name ||
      email.split("@")[0] ||
      "Spark User",
    avatar: user.user_metadata?.avatar_url || user.user_metadata?.picture || undefined,
    verified: Boolean(user.email_confirmed_at || user.phone_confirmed_at),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const login = useCallback((authUser: AuthUser) => {
    setUser(authUser);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    // INITIAL_SESSION is emitted by Supabase when the persisted session is loaded.
    // Listening to one source prevents getSession/auth-event races at startup.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ? mapSupabaseUser(session.user) : null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
