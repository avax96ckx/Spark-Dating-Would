import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Flame } from "lucide-react";
import { authService } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function Login() {
  const navigate = useNavigate();
  const { login, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate("/", { replace: true });
  }, [user, loading, navigate]);

  const handleLogin = async () => {
    if (!email.trim() || !password) return toast.error("Please fill in all fields");
    setSubmitting(true);
    try {
      const authUser = await authService.signInWithPassword(email, password);
      login(authUser);
      navigate("/");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid email or password");
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) return toast.error("Enter your email address first");
    setSubmitting(true);
    try {
      await authService.resetPassword(email);
      toast.success("Password reset email sent! Check your inbox.");
    } catch {
      toast.error("Could not send reset email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-16 pb-8">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 shadow-lg backdrop-blur-sm">
          <Flame size={32} className="text-white" />
        </div>
        <h1 className="text-4xl font-black text-white mb-2">Spark Dating</h1>
        <p className="text-white/80 text-sm text-center">Serious Relationships. Real People. Global Connections.</p>
      </div>

      <div className="bg-white rounded-t-3xl px-6 pt-8 pb-10 shadow-2xl">
        <h2 className="text-xl font-black text-gray-900 mb-1">Welcome back 👋</h2>
        <p className="text-sm text-gray-400 mb-6">Sign in to continue your journey</p>

        <div className="space-y-4">
          <div className="relative">
            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full pl-11 pr-4 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
              autoComplete="email"
            />
          </div>

          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              placeholder="Password"
              className="w-full pl-11 pr-11 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button
            onClick={handleLogin}
            disabled={submitting}
            className="w-full gradient-brand text-white font-bold py-4 rounded-2xl shadow-md hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </div>

        <div className="mt-5 space-y-3 text-center">
          <p className="text-sm text-gray-400">
            New to Spark?{" "}
            <button
              onClick={() => navigate("/register")}
              className="font-semibold text-purple-600 hover:text-purple-700 transition-colors"
            >
              Create account
            </button>
          </p>
          <button
            onClick={handleForgotPassword}
            disabled={submitting}
            className="text-xs text-gray-400 hover:text-purple-600 transition-colors"
          >
            Forgot password?
          </button>
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={() => navigate("/landing")}
            className="text-xs text-gray-300 hover:text-gray-500 transition-colors"
          >
            ← Back to home
          </button>
        </div>
      </div>
    </div>
  );
}
