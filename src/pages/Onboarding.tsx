import { useState, useCallback, useEffect } from "react";
import {
  ArrowLeft, ArrowRight, Camera, Globe, Heart, MapPin, User, Check, Plus, X,
  Briefcase, BookOpen, Languages, Star
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { COUNTRIES, CITIES_BY_COUNTRY, RELATIONSHIP_GOALS, GENDER_OPTIONS, INTEREST_OPTIONS, LANGUAGE_OPTIONS, LOOKING_FOR_OPTIONS } from "@/constants/countries";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

type OnboardStep = "age" | "welcome" | "name" | "gender" | "location" | "goal" | "interests" | "languages" | "photo" | "bio" | "done";

const STEPS: OnboardStep[] = ["age", "welcome", "name", "gender", "location", "goal", "interests", "languages", "photo", "bio", "done"];

interface OnboardData {
  first_name: string;
  gender: string;
  looking_for: string;
  country: string;
  city: string;
  relationship_goal: string;
  interests: string[];
  languages: string[];
  bio: string;
  photos: string[];
}

function calculateAge(dateOfBirth: string): number {
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  if (!dateOfBirth || Number.isNaN(birth.getTime())) return -1;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const month = today.getMonth() - birth.getMonth();
  if (month < 0 || (month === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<OnboardStep>("age");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [data, setData] = useState<OnboardData>({
    first_name: "", gender: "", looking_for: "everyone",
    country: "", city: "", relationship_goal: "",
    interests: [], languages: [], bio: "", photos: [],
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cityMode, setCityMode] = useState<"select" | "type">("select");

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from("user_profiles")
      .select("date_of_birth")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data?.date_of_birth && calculateAge(data.date_of_birth) >= 18) {
          setDateOfBirth(data.date_of_birth);
          setStep("welcome");
        } else {
          setStep("age");
        }
      });
    return () => { active = false; };
  }, [user]);

  const stepIndex = STEPS.indexOf(step);
  const progress = Math.round((stepIndex / (STEPS.length - 1)) * 100);

  const next = () => {
    const idx = STEPS.indexOf(step);
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  };
  const back = () => {
    const idx = STEPS.indexOf(step);
    if (idx > 0) setStep(STEPS[idx - 1]);
  };

  const handleCountryChange = (code: string) => {
    setData((d) => ({ ...d, country: code, city: "" }));
    setCityMode("select");
  };

  const toggleInterest = (i: string) => {
    setData((d) => ({
      ...d,
      interests: d.interests.includes(i)
        ? d.interests.filter((x) => x !== i)
        : [...d.interests, i].slice(0, 10),
    }));
  };

  const toggleLanguage = (l: string) => {
    setData((d) => ({
      ...d,
      languages: d.languages.includes(l)
        ? d.languages.filter((x) => x !== l)
        : [...d.languages, l].slice(0, 8),
    }));
  };

  const handlePhotoUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("profile-photos")
        .upload(fileName, file, { contentType: file.type, upsert: true });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from("profile-photos").getPublicUrl(fileName);
      setData((d) => ({ ...d, photos: [...d.photos, urlData.publicUrl] }));
    } catch {
      toast.error("Photo upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const finish = useCallback(async () => {
    if (!user) return;
    setSaving(true);
    try {
      const profileAge = calculateAge(dateOfBirth);
      if (profileAge < 18 || profileAge > 100) {
        toast.error("You must be 18 or older to use Spark Dating.");
        setStep("age");
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("user_profiles")
        .upsert({
          id: user.id,
          email: user.email,
          username: user.username,
          first_name: data.first_name || null,
          gender: data.gender || null,
          looking_for: data.looking_for || null,
          country: data.country || null,
          city: data.city || null,
          relationship_goal: data.relationship_goal || null,
          interests: data.interests.length > 0 ? data.interests : null,
          languages: data.languages.length > 0 ? data.languages : null,
          bio: data.bio || null,
          photos: data.photos.length > 0 ? data.photos : null,
          onboarding_completed: true,
          date_of_birth: dateOfBirth,
          age: profileAge,
          suspended: false,
          banned: false,
          pause_dating: false,
          show_online_status: true,
          last_active_at: new Date().toISOString(),
        }, { onConflict: "id" });

      if (error) {
        console.error("Profile save error:", error);
        toast.error(`Could not save profile: ${error.message}`);
        setSaving(false);
        return;
      }

      navigate("/");
    } catch (err) {
      console.error("Unexpected save error:", err);
      toast.error("An unexpected error occurred. Please try again.");
      setSaving(false);
    }
  }, [user, data, dateOfBirth, navigate]);

  const countryObj = COUNTRIES.find((c) => c.code === data.country);
  const availableCities = data.country ? (CITIES_BY_COUNTRY[data.country] || []) : [];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400">
      {/* Progress bar */}
      <div className="px-5 pt-12 pb-4">
        <div className="flex items-center gap-3 mb-2">
          {stepIndex > 0 && step !== "done" && (
            <button onClick={back} className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
              <ArrowLeft size={16} className="text-white" />
            </button>
          )}
          <div className="flex-1 h-1.5 bg-white/30 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-white/70 text-xs font-medium">{stepIndex + 1}/{STEPS.length}</span>
        </div>
      </div>

      {/* Card */}
      <div className="flex-1 flex flex-col bg-white rounded-t-3xl overflow-hidden">
        <div className="flex-1 overflow-y-auto no-scrollbar px-6 py-8">

          {/* WELCOME */}
          {step === "age" && (
            <div className="space-y-5">
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5"><span className="text-2xl">🔞</span></div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Confirm your age</h2>
              <p className="text-gray-500 text-sm mb-6">Spark Dating is for adults aged 18 and above. Enter your real date of birth to continue.</p>
              <input
                type="date"
                value={dateOfBirth}
                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
                aria-label="Date of birth"
              />
              {dateOfBirth && calculateAge(dateOfBirth) >= 18 && <p className="text-sm text-green-600 font-semibold">Age verified: {calculateAge(dateOfBirth)} years old</p>}
              {dateOfBirth && calculateAge(dateOfBirth) < 18 && <p className="text-sm text-red-600 font-semibold">You must be 18 or older to use Spark Dating.</p>}
            </div>
          )}

          {step === "welcome" && (
            <div className="flex flex-col items-center text-center">
              <div className="w-20 h-20 gradient-brand rounded-2xl flex items-center justify-center mb-6 shadow-xl">
                <span className="text-4xl">🔥</span>
              </div>
              <h1 className="text-3xl font-black text-gray-900 mb-3">Welcome to<br/>Spark Dating!</h1>
              <p className="text-gray-500 text-base leading-relaxed mb-8">
                Serious Relationships. Real People. Global Connections.<br/>
                Let's set up your profile in just a few steps.
              </p>
              <div className="w-full space-y-3">
                {[
                  { icon: "❤️", text: "Meet real people worldwide" },
                  { icon: "🔒", text: "Verified profiles & safe environment" },
                  { icon: "🌍", text: "Connect across cultures & borders" },
                ].map(({ icon, text }) => (
                  <div key={text} className="flex items-center gap-3 bg-purple-50 rounded-2xl p-3.5">
                    <span className="text-2xl">{icon}</span>
                    <span className="text-sm font-medium text-gray-700">{text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NAME */}
          {step === "name" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <User size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">What's your name?</h2>
              <p className="text-gray-400 text-sm mb-6">This is what people will see on your profile.</p>
              <input
                type="text"
                value={data.first_name}
                onChange={(e) => setData((d) => ({ ...d, first_name: e.target.value }))}
                placeholder="Your first name"
                className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 text-lg font-semibold placeholder-gray-300 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
                autoFocus
              />
            </div>
          )}

          {/* GENDER */}
          {step === "gender" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <span className="text-2xl">🧑</span>
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">What's your gender?</h2>
              <p className="text-gray-400 text-sm mb-6">Choose what describes you best.</p>
              <div className="space-y-3 mb-6">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    key={g.value}
                    onClick={() => setData((d) => ({ ...d, gender: g.value }))}
                    className={`w-full py-4 rounded-2xl text-base font-semibold border-2 transition-all ${
                      data.gender === g.value
                        ? "gradient-brand text-white border-transparent shadow-md"
                        : "border-gray-200 text-gray-700 hover:border-purple-300"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <p className="text-sm font-semibold text-gray-700 mb-3">I'm interested in...</p>
              <div className="flex gap-3">
                {LOOKING_FOR_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    onClick={() => setData((d) => ({ ...d, looking_for: o.value }))}
                    className={`flex-1 py-3 rounded-2xl text-sm font-semibold border-2 transition-all ${
                      data.looking_for === o.value
                        ? "gradient-brand text-white border-transparent"
                        : "border-gray-200 text-gray-600 hover:border-purple-300"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* LOCATION */}
          {step === "location" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <MapPin size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Where are you from?</h2>
              <p className="text-gray-400 text-sm mb-6">This helps connect you with people near and far.</p>

              <div className="mb-4">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">Country *</label>
                <select
                  value={data.country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 text-base font-medium outline-none border-2 border-transparent focus:border-purple-400 transition-colors appearance-none"
                >
                  <option value="">Select your country...</option>
                  {Object.entries(
                    COUNTRIES.reduce<Record<string, typeof COUNTRIES>>((acc, c) => {
                      if (!acc[c.region]) acc[c.region] = [];
                      acc[c.region].push(c);
                      return acc;
                    }, {})
                  ).map(([region, countries]) => (
                    <optgroup key={region} label={`── ${region} ──`}>
                      {countries.map((c) => (
                        <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {data.country && countryObj && (
                <div className="bg-purple-50 rounded-2xl p-3.5 flex items-center gap-3 mb-4">
                  <span className="text-2xl">{countryObj.flag}</span>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{countryObj.name}</p>
                    <p className="text-xs text-gray-400">{countryObj.region}</p>
                  </div>
                </div>
              )}

              {data.country && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">City (optional)</label>
                    {availableCities.length > 0 && (
                      <button
                        type="button"
                        onClick={() => { setCityMode(m => m === "select" ? "type" : "select"); setData(d => ({ ...d, city: "" })); }}
                        className="text-xs text-purple-600 font-semibold hover:text-purple-700 transition-colors"
                      >
                        {cityMode === "select" ? "Type manually" : "Choose from list"}
                      </button>
                    )}
                  </div>

                  {availableCities.length > 0 && cityMode === "select" ? (
                    <select
                      value={data.city}
                      onChange={(e) => setData((d) => ({ ...d, city: e.target.value }))}
                      className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 text-base outline-none border-2 border-transparent focus:border-purple-400 transition-colors appearance-none"
                    >
                      <option value="">Select your city...</option>
                      {availableCities.map((city) => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={data.city}
                      onChange={(e) => setData((d) => ({ ...d, city: e.target.value }))}
                      placeholder="Enter your city name"
                      className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 text-base outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
                    />
                  )}

                  {data.city && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-green-600 font-medium">
                      <Check size={14} />
                      <span>{data.city}, {countryObj?.name}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* GOAL */}
          {step === "goal" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <Heart size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">What are you looking for?</h2>
              <p className="text-gray-400 text-sm mb-6">Spark is for meaningful connections.</p>
              <div className="space-y-3">
                {RELATIONSHIP_GOALS.map((goal) => (
                  <button
                    key={goal}
                    onClick={() => setData((d) => ({ ...d, relationship_goal: goal }))}
                    className={`w-full py-4 rounded-2xl text-base font-semibold border-2 transition-all text-left px-5 flex items-center justify-between ${
                      data.relationship_goal === goal
                        ? "gradient-brand text-white border-transparent shadow-md"
                        : "border-gray-200 text-gray-700 hover:border-purple-300"
                    }`}
                  >
                    {goal}
                    {data.relationship_goal === goal && <Check size={18} />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* INTERESTS */}
          {step === "interests" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <Star size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Your interests</h2>
              <p className="text-gray-400 text-sm mb-6">Choose up to 10 — this helps with compatibility.</p>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((interest) => (
                  <button
                    key={interest}
                    onClick={() => toggleInterest(interest)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all ${
                      data.interests.includes(interest)
                        ? "gradient-brand text-white border-transparent"
                        : "border-gray-200 text-gray-600 hover:border-purple-300"
                    }`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-4 text-center">{data.interests.length}/10 selected</p>
            </div>
          )}

          {/* LANGUAGES */}
          {step === "languages" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <Languages size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Languages you speak</h2>
              <p className="text-gray-400 text-sm mb-6">This is great for international connections.</p>
              <div className="flex flex-wrap gap-2">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <button
                    key={lang}
                    onClick={() => toggleLanguage(lang)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all ${
                      data.languages.includes(lang)
                        ? "gradient-brand text-white border-transparent"
                        : "border-gray-200 text-gray-600 hover:border-purple-300"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-4 text-center">{data.languages.length} selected</p>
            </div>
          )}

          {/* PHOTO */}
          {step === "photo" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <Camera size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Add your photos</h2>
              <p className="text-gray-400 text-sm mb-6">Profiles with photos get 5x more matches.</p>

              <div className="grid grid-cols-3 gap-3 mb-4">
                {data.photos.map((photo, i) => (
                  <div key={i} className="relative aspect-square rounded-2xl overflow-hidden shadow-sm">
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setData((d) => ({ ...d, photos: d.photos.filter((_, j) => j !== i) }))}
                      className="absolute top-1 right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center"
                    >
                      <X size={12} className="text-white" />
                    </button>
                    {i === 0 && <span className="absolute bottom-1.5 left-1.5 bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">Main</span>}
                  </div>
                ))}
                {data.photos.length < 6 && (
                  <label className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-purple-300 transition-colors">
                    {uploading ? (
                      <div className="w-5 h-5 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" />
                    ) : (
                      <>
                        <Plus size={20} className="text-gray-300" />
                        <span className="text-[10px] text-gray-300 font-medium">Add photo</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
                    />
                  </label>
                )}
              </div>
              {uploading && (
                <p className="text-center text-purple-600 text-sm font-medium animate-pulse">Uploading photo...</p>
              )}
            </div>
          )}

          {/* BIO */}
          {step === "bio" && (
            <div>
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-5">
                <BookOpen size={22} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-gray-900 mb-2">Tell us about yourself</h2>
              <p className="text-gray-400 text-sm mb-6">A great bio makes you stand out.</p>
              <textarea
                value={data.bio}
                onChange={(e) => setData((d) => ({ ...d, bio: e.target.value.slice(0, 300) }))}
                placeholder="Share something interesting about yourself, your passions, or what you're looking for..."
                rows={6}
                className="w-full px-4 py-4 bg-gray-50 rounded-2xl text-gray-900 text-sm leading-relaxed outline-none border-2 border-transparent focus:border-purple-400 transition-colors resize-none"
              />
              <p className="text-xs text-gray-400 text-right mt-1">{data.bio.length}/300</p>
            </div>
          )}

          {/* DONE */}
          {step === "done" && (
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 gradient-brand rounded-full flex items-center justify-center mb-6 shadow-2xl">
                <span className="text-5xl">🎉</span>
              </div>
              <h1 className="text-3xl font-black text-gray-900 mb-3">You're all set!</h1>
              <p className="text-gray-500 text-base leading-relaxed mb-8">
                Your profile is ready. Start discovering amazing people from around the world!
              </p>
              {data.photos[0] && (
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-purple-200 shadow-lg mb-6">
                  <img src={data.photos[0]} alt="" className="w-full h-full object-cover" />
                </div>
              )}
              <p className="text-gray-700 font-black text-xl mb-1">{data.first_name || user?.username || "Spark User"}</p>
              {data.country && countryObj && (
                <p className="text-gray-400 text-sm flex items-center gap-1.5">
                  <Globe size={13} />
                  {data.city ? `${data.city}, ` : ""}{countryObj.name}
                </p>
              )}
              <div className="w-full mt-6 space-y-2">
                {data.relationship_goal && (
                  <div className="flex items-center gap-2 bg-pink-50 rounded-xl px-4 py-2.5">
                    <Heart size={14} className="text-pink-500" />
                    <span className="text-sm text-gray-700">{data.relationship_goal}</span>
                  </div>
                )}
                {data.interests.length > 0 && (
                  <div className="flex items-center gap-2 bg-purple-50 rounded-xl px-4 py-2.5">
                    <Star size={14} className="text-purple-500" />
                    <span className="text-sm text-gray-700">{data.interests.slice(0, 4).join(", ")}{data.interests.length > 4 ? ` +${data.interests.length - 4}` : ""}</span>
                  </div>
                )}
                {data.languages.length > 0 && (
                  <div className="flex items-center gap-2 bg-blue-50 rounded-xl px-4 py-2.5">
                    <Languages size={14} className="text-blue-500" />
                    <span className="text-sm text-gray-700">{data.languages.join(", ")}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer buttons */}
        <div className="px-6 py-4 pb-8 border-t border-gray-50">
          <button
            onClick={step === "done" ? finish : next}
            disabled={
              (step === "age" && (calculateAge(dateOfBirth) < 18 || calculateAge(dateOfBirth) > 100)) ||
              (step === "name" && !data.first_name.trim()) ||
              (step === "gender" && !data.gender) ||
              (step === "location" && !data.country) ||
              uploading ||
              saving
            }
            className="w-full gradient-brand text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 text-base"
          >
            {saving ? (
              <>
                <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : step === "done" ? (
              "🔥 Start Discovering!"
            ) : (
              <>
                {step === "photo" ? "Continue" : "Next"}
                <ArrowRight size={18} />
              </>
            )}
          </button>
          {step !== "age" && step !== "welcome" && step !== "done" && step !== "name" && (
            <button onClick={next} className="w-full text-gray-400 text-sm py-3 hover:text-gray-600 transition-colors">
              Skip this step
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
