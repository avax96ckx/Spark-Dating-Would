import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Eye, EyeOff, Flame, Calendar, Shield } from "lucide-react";
import { authService } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Step = "age" | "email" | "otp" | "profile";

export default function Register() {
  const navigate = useNavigate();
  const { login, user, loading: authLoading } = useAuth();
  const [step, setStep] = useState<Step>("age");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get("email") ?? "");
  const [otp, setOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [otpProof, setOtpProof] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  // Confirmation links return here with a verified session and the email used
  // during signup. Move directly to password/profile setup in that case.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("verified") !== "1" || authLoading) return;

    if (user?.verified && (!email.trim() || user.email.toLowerCase() === email.trim().toLowerCase())) {
      // Trust the email attached to the verified Supabase session. This also
      // supports opening the confirmation link in a fresh browser tab.
      setEmail(user.email);
      setEmailVerified(true);
      toast.success("Email verified. Continue with your date of birth.");
    } else {
      toast.error("The confirmation link could not be verified for this registration. Request a new email code and try again.");
    }
    navigate("/register", { replace: true });
  }, [authLoading, user, email, navigate]);

  // Calculate age from DOB
  function calcAge(dobStr: string): number {
    const birth = new Date(`${dobStr}T00:00:00`);
    if (Number.isNaN(birth.getTime())) return -1;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  }

  const confirmAge = () => {
    if (!dob) return toast.error("Please enter your date of birth");
    const age = calcAge(dob);
    if (age < 0) return toast.error("Please enter a valid date of birth");
    if (age < 18) {
      toast.error("You must be 18 or older to use Spark Dating");
      return;
    }
    setStep(emailVerified ? "profile" : "email");
  };

  const sendOtp = async () => {
    if (!email.trim()) return toast.error("Please enter your email");
    setLoading(true);
    try {
      await authService.sendOtp(email);
      toast.success("Verification code sent to your email!");
      setResendCooldown(60);
      setOtp("");
      setOtpProof("");
      setEmailVerified(false);
      setStep("otp");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send code");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 4) return toast.error("Please enter the complete 4-digit code");
    setLoading(true);
    try {
      // Accept either the six-digit code or a confirmation link already opened
      // in this browser. Supabase consumes the code when a link is used.
      const proof = await authService.verifyEmailOtp(email, otp);
      setOtpProof(proof);
      setEmailVerified(true);
      setStep("profile");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Email verification failed. Request a new code and try again.");
    } finally {
      setLoading(false);
    }
  };

  const createAccount = async () => {
    if (!username.trim()) return toast.error("Please enter a username");
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    setLoading(true);
    try {
      const user = await authService.verifyOtpAndSetPassword(email, otpProof, password, username, dob);

      login(user);
      navigate("/onboarding");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
      setLoading(false);
    }
  };

  const STEPS = ["age", "email", "otp", "profile"] as Step[];
  const stepIndex = STEPS.indexOf(step);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-14 pb-6">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 shadow-lg backdrop-blur-sm">
          <Flame size={32} className="text-white" />
        </div>
        <h1 className="text-4xl font-black text-white mb-1">Spark Dating</h1>
        <p className="text-white/80 text-sm text-center max-w-xs">
          Serious Relationships. Real People. Global Connections.
        </p>
      </div>

      <div className="bg-white rounded-t-3xl px-6 pt-6 pb-10 shadow-2xl">
        <div className="flex items-center justify-center gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step === s ? "gradient-brand text-white shadow-md scale-110" :
                stepIndex > i ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"
              }`}>
                {stepIndex > i ? "✓" : i + 1}
              </div>
              {i < 3 && <div className={`w-6 h-0.5 rounded ${stepIndex > i ? "bg-green-300" : "bg-gray-200"}`} />}
            </div>
          ))}
        </div>

        {step === "age" && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Shield size={18} className="text-purple-600" />
                <h2 className="text-xl font-black text-gray-900">Age Verification</h2>
              </div>
              <p className="text-sm text-gray-400">Spark Dating is for adults 18 and older only.</p>
            </div>
            <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4">
              <p className="text-xs text-purple-700 font-medium mb-3">
                Your date of birth is used to verify your age and will be shown as your age on your profile.
              </p>
              <div className="relative">
                <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]}
                  className="w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl text-gray-900 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
                />
              </div>
              {dob && calcAge(dob) >= 18 && (
                <p className="text-xs text-green-600 font-medium mt-2 text-center">
                  ✓ Age: {calcAge(dob)} years old
                </p>
              )}
            </div>
            <button
              onClick={confirmAge}
              className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity"
            >
              I'm 18 or older <ArrowRight size={18} />
            </button>
            <p className="text-xs text-gray-400 text-center">
              By continuing you agree to our Terms of Service and confirm you are 18+
            </p>
          </div>
        )}

        {step === "email" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-black text-gray-900 mb-1">What's your email?</h2>
              <p className="text-sm text-gray-400">We'll send a verification code to confirm it's you.</p>
            </div>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendOtp()}
                placeholder="your@email.com"
                className="w-full pl-11 pr-4 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
                autoComplete="email"
              />
            </div>
            <button onClick={sendOtp} disabled={loading} className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity disabled:opacity-60">
              {loading ? "Sending..." : "Send Code"} <ArrowRight size={18} />
            </button>
          </div>
        )}

        {step === "otp" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-black text-gray-900 mb-1">Enter the code</h2>
              <p className="text-sm text-gray-400">Sent to <span className="font-medium text-gray-700">{email}</span>. The code expires in 10 minutes.</p>
            </div>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{4}"
              aria-label="Four-digit email verification code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="0 0 0 0"
              className="w-full text-center text-3xl font-black tracking-[0.5em] py-4 bg-gray-50 rounded-2xl text-gray-900 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
              maxLength={4}
            />
            <button onClick={verifyOtp} disabled={loading || otp.length !== 4} className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity disabled:opacity-60">
              {loading ? "Verifying..." : "Verify Code"} <ArrowRight size={18} />
            </button>
            <button
              onClick={sendOtp}
              disabled={loading || resendCooldown > 0}
              className="w-full text-sm text-purple-600 hover:text-purple-700 disabled:text-gray-400 transition-colors py-1"
            >
              {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend verification code"}
            </button>
            <button onClick={() => setStep("email")} className="w-full text-sm text-gray-400 hover:text-gray-600 transition-colors py-2">
              ← Change email
            </button>
          </div>
        )}

        {step === "profile" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-gray-900 mb-1">Set up your profile</h2>
              <p className="text-sm text-gray-400">Choose a username and secure password.</p>
            </div>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Username (visible to others)"
              className="w-full px-4 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
            />
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createAccount()}
                placeholder="Password (min 8 chars)"
                className="w-full pl-11 pr-11 py-3.5 bg-gray-50 rounded-2xl text-gray-900 placeholder-gray-400 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm"
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button onClick={createAccount} disabled={loading} className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity disabled:opacity-60">
              {loading ? "Creating account..." : "Create Account 🎉"}
            </button>
          </div>
        )}

        <div className="mt-5 text-center">
          <p className="text-sm text-gray-400">
            Already have an account?{" "}
            <button onClick={() => navigate("/login")} className="font-semibold text-purple-600 hover:text-purple-700 transition-colors">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
