import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Flame, ArrowLeft, Chrome, ShieldCheck } from "lucide-react";
import { authService } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Screen = "choice" | "login" | "forgot-email" | "forgot-sent";

export default function Login() {
  const navigate = useNavigate();
  const { login, user, loading } = useAuth();
  const [screen, setScreen] = useState<Screen>("choice");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  const handleLogin = async () => {
    if (!email.trim() || !password) return toast.error("Enter your email and password.");
    setSubmitting(true);
    try {
      const authUser = await authService.signInWithPassword(email, password);
      login(authUser);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid email or password.");
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      await authService.signInWithGoogle();
      // Supabase redirects to Google; AuthContext restores the session on return.
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Google sign-in is unavailable. Please try again.");
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) return toast.error("Enter your email address.");
    setSubmitting(true);
    try {
      await authService.resetPassword(email);
      setScreen("forgot-sent");
      toast.success("Password reset link sent. Check your email.");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not send the reset email.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full rounded-2xl border-2 border-transparent bg-gray-50 py-3.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-purple-400";

  return (
    <main className="flex min-h-[100dvh] flex-col bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
      <header className="flex flex-1 flex-col items-center justify-center px-6 pb-8 pt-14 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 shadow-lg backdrop-blur-sm">
          <Flame size={32} className="text-white" />
        </div>
        <h1 className="mb-2 text-4xl font-black text-white">Spark Dating</h1>
        <p className="max-w-xs text-center text-sm text-white/80">Serious Relationships. Real People. Global Connections.</p>
      </header>

      <section className="rounded-t-3xl bg-white px-6 pb-10 pt-8 shadow-2xl">
        {screen === "choice" && (
          <div className="mx-auto w-full max-w-md space-y-4">
            <div className="mb-6 text-center">
              <h2 className="mb-1 text-xl font-black text-gray-900">Welcome to Spark Dating</h2>
              <p className="text-sm text-gray-400">Sign in or create an account to continue.</p>
            </div>
            <button onClick={() => setScreen("login")} className="w-full rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 py-4 text-base font-bold text-white shadow-md transition-opacity hover:opacity-90">
              Login to Account
            </button>
            <button onClick={() => navigate("/register")} className="w-full rounded-2xl border-2 border-purple-200 py-4 text-base font-bold text-purple-700 transition-colors hover:bg-purple-50">
              Create New Account
            </button>
            <button onClick={handleGoogleLogin} disabled={submitting} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white py-4 font-bold text-gray-800 transition-colors hover:bg-gray-50 disabled:opacity-60">
              <Chrome size={20} /> Continue with Google
            </button>
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-gray-50 p-3 text-left">
              <ShieldCheck size={17} className="shrink-0 text-purple-600" />
              <p className="text-xs text-gray-500">Your account is protected by secure authentication.</p>
            </div>
            <button onClick={() => navigate("/landing")} className="w-full pt-2 text-xs text-gray-400 hover:text-gray-600">
              ← Back to home
            </button>
          </div>
        )}

        {screen === "login" && (
          <div className="mx-auto w-full max-w-md space-y-4">
            <button onClick={() => setScreen("choice")} className="mb-1 flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800">
              <ArrowLeft size={16} /> Back
            </button>
            <h2 className="text-xl font-black text-gray-900">Welcome back 👋</h2>
            <p className="text-sm text-gray-400">Enter your credentials to continue.</p>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleLogin()} placeholder="Email address" autoComplete="email" className={inputClass} />
            </div>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleLogin()} placeholder="Password" autoComplete="current-password" className={inputClass + " pr-12"} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button onClick={handleLogin} disabled={submitting} className="w-full rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 py-4 font-bold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-60">
              {submitting ? "Signing in..." : "Login"}
            </button>
            <div className="flex items-center justify-between gap-3 text-sm">
              <p className="text-gray-400">No account? <button onClick={() => navigate("/register")} className="font-bold text-purple-600">Register</button></p>
              <button onClick={() => setScreen("forgot-email")} className="text-xs text-gray-500 hover:text-purple-600">Forgot password?</button>
            </div>
            <button onClick={handleGoogleLogin} disabled={submitting} className="flex w-full items-center justify-center gap-3 rounded-2xl border border-gray-200 py-3.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">
              <Chrome size={18} /> Continue with Google
            </button>
          </div>
        )}

        {screen === "forgot-email" && (
          <div className="mx-auto w-full max-w-md space-y-4">
            <button onClick={() => setScreen("login")} className="flex items-center gap-2 text-sm text-gray-500"><ArrowLeft size={16} /> Back to Login</button>
            <h2 className="text-xl font-black text-gray-900">Reset Password</h2>
            <p className="text-sm text-gray-400">We'll send a secure reset link to your email address.</p>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleForgotPassword()} placeholder="Your email address" autoComplete="email" className={inputClass} />
            </div>
            <button onClick={handleForgotPassword} disabled={submitting} className="w-full rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 py-4 font-bold text-white disabled:opacity-60">
              {submitting ? "Sending..." : "Send Reset Link →"}
            </button>
          </div>
        )}

        {screen === "forgot-sent" && (
          <div className="mx-auto w-full max-w-md space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50 text-green-600"><Mail size={28} /></div>
            <h2 className="text-xl font-black text-gray-900">Check Your Email</h2>
            <p className="text-sm text-gray-500">If an account exists for <strong>{email}</strong>, a password reset link has been sent. Check your inbox and spam folder.</p>
            <p className="text-xs text-gray-400">Open the link to choose a new password, then sign in again.</p>
            <button onClick={() => setScreen("login")} className="w-full rounded-2xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 py-4 font-bold text-white">Back to Login</button>
            <button onClick={handleForgotPassword} disabled={submitting} className="w-full py-2 text-sm text-gray-500 hover:text-purple-600">{submitting ? "Sending..." : "Resend email"}</button>
          </div>
        )}
      </section>
    </main>
  );
}
