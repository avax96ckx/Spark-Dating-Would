import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, ArrowRight, Eye, EyeOff, Flame, Calendar, Shield, Phone, User } from "lucide-react";
import { authService } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

type Step = "age" | "account";

const COUNTRY_DIAL_CODES: Record<string, string> = {
  Tanzania: "+255",
  Kenya: "+254",
  Uganda: "+256",
  Rwanda: "+250",
  Burundi: "+257",
  "DR Congo": "+243",
  Nigeria: "+234",
  Ghana: "+233",
  "South Africa": "+27",
  Zambia: "+260",
  Malawi: "+265",
  Ethiopia: "+251",
  Somalia: "+252",
  "United States": "+1",
  Canada: "+1",
  "United Kingdom": "+44",
  India: "+91",
  "United Arab Emirates": "+971",
  "Saudi Arabia": "+966",
  Australia: "+61",
};

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState<Step>("age");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get("email") ?? "");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [gender, setGender] = useState("");
  const [interestedIn, setInterestedIn] = useState("");
  const [relationshipGoal, setRelationshipGoal] = useState("");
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
    if (!country) return toast.error("Please select your country");
    if (!phone.trim()) return toast.error("Please enter your phone number");
    if (!username.trim()) return toast.error("Please enter a username");
    if (password.length < 8) return toast.error("Password must be at least 8 characters");
    setLoading(true);
    try {
      const user = await authService.registerWithPassword(email, password, username, phone, dob, country, city, gender, interestedIn, relationshipGoal);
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
            <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-4 space-y-3">
              <div>
                <label htmlFor="registration-country" className="block text-sm font-bold text-gray-800">Country <span className="text-red-500">*</span></label>
                <p className="mt-1 text-xs text-gray-500">Choose your country first. Its calling code will be added to your phone number.</p>
              </div>
              <select
                id="registration-country"
                name="country"
                required
                aria-label="Choose your country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="block w-full min-h-12 rounded-xl border-2 border-purple-200 bg-white px-4 py-3 text-base font-medium text-gray-900 shadow-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
              >
                <option value="" disabled>— Select your country —</option>
                <option value="Tanzania">Tanzania (+255)</option>
<option value="Kenya">Kenya (+254)</option>
<option value="Uganda">Uganda (+256)</option>
<option value="Rwanda">Rwanda (+250)</option>
<option value="Burundi">Burundi (+257)</option>
<option value="DR Congo">DR Congo (+243)</option>
<option value="Nigeria">Nigeria (+234)</option>
<option value="Ghana">Ghana (+233)</option>
<option value="South Africa">South Africa (+27)</option>
<option value="Zambia">Zambia (+260)</option>
<option value="Malawi">Malawi (+265)</option>
<option value="Ethiopia">Ethiopia (+251)</option>
<option value="Somalia">Somalia (+252)</option>
<option value="United States">United States (+1)</option>
<option value="Canada">Canada (+1)</option>
<option value="United Kingdom">United Kingdom (+44)</option>
<option value="India">India (+91)</option>
<option value="United Arab Emirates">United Arab Emirates (+971)</option>
<option value="Saudi Arabia">Saudi Arabia (+966)</option>
<option value="Australia">Australia (+61)</option>
              </select>
              {!country && <p className="text-xs font-semibold text-red-600">Please select your country to continue.</p>}
              <label className="block text-xs font-semibold text-gray-600">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city (e.g. Mwanza)" autoComplete="address-level2" className={inputClass.replace("pl-11", "pl-4")} />
              <label className="block text-xs font-semibold text-gray-600">Phone number</label>
              <div className="flex gap-2">
                <div className="shrink-0 rounded-2xl bg-purple-50 px-3 flex items-center text-sm font-bold text-purple-700">{COUNTRY_DIAL_CODES[country] ?? "Select country"}</div>
                <input type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))} placeholder="Enter number (e.g. 0712345678)" autoComplete="tel-national" className={inputClass.replace("pl-11", "pl-4")} />
              </div>
              <p className="text-xs text-gray-400">Country code is added automatically. You may type your number with or without the first 0.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Your gender</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full rounded-2xl bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none">
                  <option value="">Select gender</option><option value="woman">Woman</option><option value="man">Man</option><option value="non-binary">Non-binary</option><option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Interested in</label>
                <select value={interestedIn} onChange={(e) => setInterestedIn(e.target.value)} className="w-full rounded-2xl bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none">
                  <option value="">Select preference</option><option value="women">Women</option><option value="men">Men</option><option value="everyone">Everyone</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">What are you looking for?</label>
              <select value={relationshipGoal} onChange={(e) => setRelationshipGoal(e.target.value)} className="w-full rounded-2xl bg-gray-50 px-4 py-3.5 text-sm text-gray-900 outline-none">
                <option value="">Choose relationship goal</option><option value="long-term">Long-term relationship</option><option value="marriage">Marriage</option><option value="dating">Dating</option><option value="friendship">Friendship</option><option value="casual">Casual dating</option>
              </select>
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
