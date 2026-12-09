import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Eye, EyeOff, Flame, Calendar, Shield, Phone, User } from "lucide-react";
import { authService } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Step = "age" | "account";

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState<Step>("age");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get("email") ?? "");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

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
    if (age < 18) return toast.error("You must be 18 or older to use Spark Dating");
    setStep("account");
  };

  const createAccount = async () => {
    if (!email.trim()) return toast.error("Please enter your email");
    if (!phone.trim()) return toast.error("Please enter your phone number");
    if (!username.trim()) return toast.error("Please enter a username");
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    setLoading(true);
    try {
      const user = await authService.registerWithPassword(email, password, username, phone, dob);
      login(user);
      toast.success("Account created successfully!");
      navigate("/onboarding");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const steps: Step[] = ["age", "account"];
  const stepIndex = steps.indexOf(step);
  const inputClass = "w-full rounded-2xl border-2 border-transparent bg-gray-50 py-3.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-purple-400";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
      <div className="flex-1 flex flex-col items-center justify-center px-6 pt-14 pb-6">
        <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 shadow-lg backdrop-blur-sm">
          <Flame size={32} className="text-white" />
        </div>
        <h1 className="text-4xl font-black text-white mb-1">Spark Dating</h1>
        <p className="text-white/80 text-sm text-center max-w-xs">Serious Relationships. Real People. Global Connections.</p>
      </div>

      <div className="bg-white rounded-t-3xl px-6 pt-6 pb-10 shadow-2xl">
        <div className="flex items-center justify-center gap-2 mb-6">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === s ? "gradient-brand text-white shadow-md scale-110" : stepIndex > i ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"}`}>
                {stepIndex > i ? "✓" : i + 1}
              </div>
              {i < steps.length - 1 && <div className={`w-8 h-0.5 rounded ${stepIndex > i ? "bg-green-300" : "bg-gray-200"}`} />}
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
              <p className="text-xs text-purple-700 font-medium mb-3">Your date of birth is used to confirm you meet the 18+ age requirement.</p>
              <div className="relative">
                <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]} className="w-full pl-11 pr-4 py-3.5 bg-white rounded-2xl text-gray-900 outline-none border-2 border-transparent focus:border-purple-400 transition-colors text-sm" />
              </div>
              {dob && calcAge(dob) >= 18 && <p className="text-xs text-green-600 font-medium mt-2 text-center">✓ Age: {calcAge(dob)} years old</p>}
            </div>
            <button onClick={confirmAge} className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity">
              Continue <ArrowRight size={18} />
            </button>
            <p className="text-xs text-gray-400 text-center">By continuing you agree to our Terms of Service and confirm you are 18+.</p>
          </div>
        )}

        {step === "account" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-gray-900 mb-1">Create your account</h2>
              <p className="text-sm text-gray-400">Use your email and password. No verification code required.</p>
            </div>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" autoComplete="username" className={inputClass} />
            </div>
            <div className="relative">
              <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" autoComplete="email" className={inputClass} />
            </div>
            <div className="relative">
              <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number (e.g. +255...)" autoComplete="tel" className={inputClass} />
            </div>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && createAccount()} placeholder="Password (minimum 8 characters)" autoComplete="new-password" className={inputClass + " pr-12"} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <button onClick={createAccount} disabled={loading} className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity disabled:opacity-60">
              {loading ? "Creating account..." : "Create Account 🎉"} <ArrowRight size={18} />
            </button>
            <button onClick={() => setStep("age")} className="w-full text-sm text-gray-400 hover:text-gray-600 py-1">← Back</button>
          </div>
        )}

        <div className="mt-5 text-center">
          <p className="text-sm text-gray-400">Already have an account?{" "}
            <button onClick={() => navigate("/login")} className="font-semibold text-purple-600 hover:text-purple-700 transition-colors">Sign in</button>
          </p>
        </div>
      </div>
    </div>
  );
}
