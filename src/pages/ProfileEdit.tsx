
import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Plus, X, Check, Camera, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import {
  COUNTRIES, CITIES_BY_COUNTRY, RELATIONSHIP_GOALS,
  GENDER_OPTIONS, INTEREST_OPTIONS, LANGUAGE_OPTIONS, LOOKING_FOR_OPTIONS
} from "@/constants/countries";
import { toast } from "sonner";

const PLACEHOLDER = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80";

interface ProfileData {
  first_name: string;
  username: string;
  bio: string;
  date_of_birth: string;
  gender: string;
  looking_for: string;
  country: string;
  city: string;
  relationship_goal: string;
  interests: string[];
  languages: string[];
  occupation: string;
  photos: string[];
}

export default function ProfileEdit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<ProfileData>({
    first_name: "", username: "", bio: "", date_of_birth: "",
    gender: "", looking_for: "everyone", country: "", city: "",
    relationship_goal: "", interests: [], languages: [], occupation: "", photos: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cityMode, setCityMode] = useState<"select" | "type">("select");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load current profile
  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data: d }) => {
        if (d) {
          setData({
            first_name: d.first_name || "",
            username: d.username || "",
            bio: d.bio || "",
            date_of_birth: d.date_of_birth || "",
            gender: d.gender || "",
            looking_for: d.looking_for || "everyone",
            country: d.country || "",
            city: d.city || "",
            relationship_goal: d.relationship_goal || "",
            interests: d.interests || [],
            languages: d.languages || [],
            occupation: d.occupation || "",
            photos: d.photos || [],
          });
        }
        setLoading(false);
      });
  }, [user]);

  const countryObj = COUNTRIES.find((c) => c.code === data.country);
  const availableCities = data.country ? (CITIES_BY_COUNTRY[data.country] || []) : [];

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
      toast.success("Photo uploaded!");
    } catch {
      toast.error("Photo upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    setData((d) => ({ ...d, photos: d.photos.filter((_, i) => i !== index) }));
  };

  // Reorder photos (move up/down)
  const movePhoto = (from: number, to: number) => {
    if (to < 0 || to >= data.photos.length) return;
    const photos = [...data.photos];
    [photos[from], photos[to]] = [photos[to], photos[from]];
    setData((d) => ({ ...d, photos }));
  };

  const handleSave = useCallback(async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("user_profiles")
      .upsert({
        id: user.id,
        email: user.email,
        first_name: data.first_name || null,
        username: data.username || null,
        bio: data.bio || null,
        date_of_birth: data.date_of_birth || null,
        gender: data.gender || null,
        looking_for: data.looking_for || null,
        country: data.country || null,
        city: data.city || null,
        relationship_goal: data.relationship_goal || null,
        interests: data.interests.length > 0 ? data.interests : null,
        languages: data.languages.length > 0 ? data.languages : null,
        occupation: data.occupation || null,
        photos: data.photos.length > 0 ? data.photos : null,
        last_active_at: new Date().toISOString(),
      }, { onConflict: "id" });

    if (error) {
      toast.error(`Save failed: ${error.message}`);
    } else {
      toast.success("Profile saved!");
      navigate(-1);
    }
    setSaving(false);
  }, [user, data, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center justify-between shadow-sm">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <h1 className="text-base font-black text-gray-900">Edit Profile</h1>
        <button
          onClick={handleSave}
          disabled={saving}
          className="gradient-brand text-white text-sm font-bold px-4 py-2 rounded-full hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          Save
        </button>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-5 pb-20">
        {/* Photos */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-800">Photos ({data.photos.length}/6)</h2>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || data.photos.length >= 6}
              className="text-xs text-purple-600 font-semibold flex items-center gap-1 disabled:opacity-40"
            >
              <Plus size={13} /> Add
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
          />
          <div className="grid grid-cols-3 gap-2">
            {data.photos.map((photo, i) => (
              <div key={i} className="relative aspect-square rounded-xl overflow-hidden group">
                <img src={photo} alt="" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                  <button onClick={() => removePhoto(i)} className="w-7 h-7 bg-red-500 rounded-full flex items-center justify-center">
                    <X size={12} className="text-white" />
                  </button>
                  <div className="flex gap-1">
                    {i > 0 && (
                      <button onClick={() => movePhoto(i, i - 1)} className="w-6 h-6 bg-white/80 rounded-full text-[10px] font-bold text-gray-700">←</button>
                    )}
                    {i < data.photos.length - 1 && (
                      <button onClick={() => movePhoto(i, i + 1)} className="w-6 h-6 bg-white/80 rounded-full text-[10px] font-bold text-gray-700">→</button>
                    )}
                  </div>
                </div>
                {i === 0 && (
                  <span className="absolute top-1.5 left-1.5 bg-purple-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md">Main</span>
                )}
              </div>
            ))}
            {data.photos.length < 6 && (
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="aspect-square rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-purple-300 transition-colors"
              >
                {uploading ? <Loader2 size={18} className="text-purple-400 animate-spin" /> : <Camera size={18} className="text-gray-300" />}
                <span className="text-[10px] text-gray-300">{uploading ? "Uploading..." : "Add photo"}</span>
              </button>
            )}
          </div>
        </section>

        {/* Basic info */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">Basic Info</h2>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">First Name</label>
            <input
              type="text"
              value={data.first_name}
              onChange={(e) => setData((d) => ({ ...d, first_name: e.target.value }))}
              placeholder="Your first name"
              className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Username</label>
            <input
              type="text"
              value={data.username}
              onChange={(e) => setData((d) => ({ ...d, username: e.target.value.replace(/\s/g, "_").toLowerCase() }))}
              placeholder="username"
              className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Date of Birth</label>
            <input
              type="date"
              value={data.date_of_birth}
              max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]}
              onChange={(e) => setData((d) => ({ ...d, date_of_birth: e.target.value }))}
              className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Occupation</label>
            <input
              type="text"
              value={data.occupation}
              onChange={(e) => setData((d) => ({ ...d, occupation: e.target.value }))}
              placeholder="What do you do?"
              className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
            />
          </div>
        </section>

        {/* Bio */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-sm font-bold text-gray-800 mb-3">Bio</h2>
          <textarea
            value={data.bio}
            onChange={(e) => setData((d) => ({ ...d, bio: e.target.value.slice(0, 300) }))}
            placeholder="Tell people about yourself..."
            rows={4}
            className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors resize-none"
          />
          <p className="text-xs text-gray-400 text-right mt-1">{data.bio.length}/300</p>
        </section>

        {/* Gender & Looking For */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">Identity</h2>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Gender</label>
            <div className="grid grid-cols-2 gap-2">
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g.value}
                  onClick={() => setData((d) => ({ ...d, gender: g.value }))}
                  className={`py-3 rounded-xl text-sm font-semibold border-2 transition-all ${
                    data.gender === g.value ? "gradient-brand text-white border-transparent" : "border-gray-200 text-gray-600"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Interested in</label>
            <div className="flex gap-2">
              {LOOKING_FOR_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setData((d) => ({ ...d, looking_for: o.value }))}
                  className={`flex-1 py-3 rounded-xl text-xs font-semibold border-2 transition-all ${
                    data.looking_for === o.value ? "gradient-brand text-white border-transparent" : "border-gray-200 text-gray-600"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">Location</h2>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Country *</label>
            <select
              value={data.country}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors appearance-none"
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
          {data.country && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-gray-500">City</label>
                {availableCities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setCityMode(m => m === "select" ? "type" : "select"); setData(d => ({ ...d, city: "" })); }}
                    className="text-xs text-purple-600 font-semibold"
                  >
                    {cityMode === "select" ? "Type manually" : "Choose from list"}
                  </button>
                )}
              </div>
              {availableCities.length > 0 && cityMode === "select" ? (
                <select
                  value={data.city}
                  onChange={(e) => setData((d) => ({ ...d, city: e.target.value }))}
                  className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors appearance-none"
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
                  placeholder="Enter your city"
                  className="w-full px-3 py-3 bg-gray-50 rounded-xl text-sm text-gray-800 outline-none border-2 border-transparent focus:border-purple-400 transition-colors"
                />
              )}
            </div>
          )}
        </section>

        {/* Relationship Goal */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-sm font-bold text-gray-800 mb-3">Relationship Goal</h2>
          <div className="space-y-2">
            {RELATIONSHIP_GOALS.map((goal) => (
              <button
                key={goal}
                onClick={() => setData((d) => ({ ...d, relationship_goal: goal }))}
                className={`w-full py-3 rounded-xl text-sm font-semibold border-2 text-left px-4 flex items-center justify-between transition-all ${
                  data.relationship_goal === goal
                    ? "gradient-brand text-white border-transparent"
                    : "border-gray-200 text-gray-700"
                }`}
              >
                {goal}
                {data.relationship_goal === goal && <Check size={15} />}
              </button>
            ))}
          </div>
        </section>

        {/* Interests */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-800">Interests</h2>
            <span className="text-xs text-gray-400">{data.interests.length}/10</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => (
              <button
                key={interest}
                onClick={() => toggleInterest(interest)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                  data.interests.includes(interest)
                    ? "gradient-brand text-white border-transparent"
                    : "border-gray-200 text-gray-600"
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        </section>

        {/* Languages */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-sm font-bold text-gray-800 mb-3">Languages</h2>
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((lang) => (
              <button
                key={lang}
                onClick={() => toggleLanguage(lang)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                  data.languages.includes(lang)
                    ? "gradient-brand text-white border-transparent"
                    : "border-gray-200 text-gray-600"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </section>

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full gradient-brand text-white font-black py-4 rounded-2xl shadow-md hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 text-base"
        >
          {saving ? <><Loader2 size={18} className="animate-spin" /> Saving...</> : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
