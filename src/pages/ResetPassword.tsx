import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Eye, EyeOff, Flame, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function ResetPassword() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleReset = async () => {
    if (password.length < 8) return toast.error("Password must be at least 8 characters.");
    if (password !== confirmPassword) return toast.error("Passwords do not match.");
    if (!user && !loading) return toast.error("Your reset link is invalid or has expired. Request a new one.");

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated successfully. Please sign in.");
      await supabase.auth.signOut();
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Could not update password. Request a new reset link.");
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
        <p className="text-white/80 text-sm text-center">Create a new secure password.</p>
      </div>

      <div className="bg-white rounded-t-3xl px-6 pt-8 pb-10 shadow-2xl">
        <h2 className="text-xl font-black text-gray-900 mb-1">Reset password</h2>
        <p className="text-sm text-gray-400 mb-6">Choose a password with at least 8 characters.</p>

        <div className="space-y-4">
          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="New password"
              autoComplete="new-password"
              className="w-full pl-11 pr-11 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
            />
            <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && handleReset()}
              placeholder="Confirm new password"
              autoComplete="new-password"
              className="w-full pl-11 pr-4 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
            />
          </div>

          <button
            onClick={handleReset}
            disabled={submitting || loading}
            className="w-full gradient-brand text-white font-bold py-4 rounded-2xl shadow-md hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {submitting ? "Updating password..." : "Update Password"}
          </button>
        </div>

        <div className="mt-5 text-center">
          <button onClick={() => navigate("/login")} className="text-sm text-purple-600 font-semibold hover:text-purple-700 inline-flex items-center gap-2">
            <ArrowLeft size={15} /> Back to sign in
          </button>
        </div>
      </div>
    </div>
  );
}
