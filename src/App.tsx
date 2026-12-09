import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { I18nProvider } from "@/lib/i18n";
import Index from "./pages/Index";
import Login from "./pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import AdminDashboard from "./pages/AdminDashboard";
import Landing from "./pages/Landing";
import Safety from "./pages/Safety";
import ProfileEdit from "./pages/ProfileEdit";
import OfflineIndicator from "@/components/features/OfflineIndicator";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60000, retry: 1 },
  },
});

// Register service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 border-4 border-white/30 border-t-white rounded-full animate-spin" />
          <p className="text-white font-bold text-sm">Loading Spark Dating...</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/landing" replace />;
  return <>{children}</>;
}

function OnboardingGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function MainAppGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const [profileStatus, setProfileStatus] = useState<"checking" | "complete" | "incomplete" | "error">("checking");
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    setProfileStatus("checking");
    setCheckedUserId(null);
    supabase
      .from("user_profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Could not verify onboarding status:", error);
          setCheckedUserId(user.id);
          setProfileStatus("error");
          return;
        }
        setCheckedUserId(user.id);
        setProfileStatus(data?.onboarding_completed ? "complete" : "incomplete");
      });

    // Update last active without blocking route access.
    void supabase
      .from("user_profiles")
      .update({ last_active_at: new Date().toISOString() })
      .eq("id", user.id);

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading || (user && (checkedUserId !== user.id || profileStatus === "checking"))) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 border-4 border-white/30 border-t-white rounded-full animate-spin" />
          <p className="text-white font-bold text-sm">Loading Spark Dating...</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/landing" replace />;
  if (profileStatus === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 px-6 text-center">
        <p className="text-white font-semibold">We couldn't verify your profile. Check your connection and try again.</p>
        <button onClick={() => window.location.reload()} className="rounded-xl bg-white px-5 py-3 font-bold text-purple-700">
          Try again
        </button>
      </div>
    );
  }
  if (profileStatus === "incomplete") return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public landing */}
      <Route path="/landing" element={<Landing />} />
      <Route path="/safety" element={<Safety />} />

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Onboarding — requires auth but not full app */}
      <Route
        path="/onboarding"
        element={
          <OnboardingGuard>
            <Onboarding />
          </OnboardingGuard>
        }
      />

      {/* Main app */}
      <Route
        path="/"
        element={
          <MainAppGuard>
            <Index />
          </MainAppGuard>
        }
      />

      {/* Profile Edit */}
      <Route
        path="/profile/edit"
        element={
          <MainAppGuard>
            <ProfileEdit />
          </MainAppGuard>
        }
      />

      {/* Admin — server-side role check inside component */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Catch all */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <I18nProvider>
        <Toaster />
        <Sonner position="top-center" />
        <BrowserRouter>
          <AuthProvider>
            <OfflineIndicator />
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </I18nProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
