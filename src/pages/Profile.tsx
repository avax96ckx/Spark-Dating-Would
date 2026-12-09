import { useState, useEffect, useRef, useCallback } from "react";
import {
  Camera, Edit3, Settings, Star, Heart, BadgeCheck,
  Crown, ChevronRight, MapPin, LogOut, Globe,
  Shield, UserX, Plus, X, Check, Briefcase, Zap, AlertTriangle, ShieldCheck, Loader2
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/lib/auth";
import VerificationModal from "@/components/features/VerificationModal";
import { COUNTRIES, RELATIONSHIP_GOALS, GENDER_OPTIONS, INTEREST_OPTIONS, LANGUAGE_OPTIONS } from "@/constants/countries";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface ProfileData {
  id: string;
  username: string;
  first_name: string;
  email: string;
  bio: string;
  age: number | null;
  date_of_birth: string | null;
  gender: string;
  country: string;
  city: string;
  relationship_goal: string;
  interests: string[];
  languages: string[];
  occupation: string;
  education: string;
  photos: string[];
  verified: boolean;
  premium: boolean;
  profile_completeness: number;
  discovery_mode: string;
  show_online_status: boolean;
  show_read_receipts: boolean;
}

function computeAge(dob: string | null): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editField, setEditField] = useState<string | null>(null);
  const [showVerification, setShowVerification] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [stats, setStats] = useState({ likes: 0, matches: 0 });
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [checkingPremium, setCheckingPremium] = useState(false);
  const [upgradingPremium, setUpgradingPremium] = useState(false);
  const [boostedUntil, setBoostedUntil] = useState<Date | null>(null);
  const [boostSecondsLeft, setBoostSecondsLeft] = useState(0);
  const [boosting, setBoosting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [appSettings, setAppSettings] = useState<{ whatsapp: string; appUrl: string; appVersion: string }>({ whatsapp: "", appUrl: "", appVersion: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check admin role using secure RPC function to avoid RLS issues
  useEffect(() => {
    if (!user) return;
    // Use the secure SECURITY DEFINER RPC function
    supabase.rpc("get_my_admin_role").then(({ data, error }) => {
      console.log("[Profile] Admin role check:", { data, error, userId: user.id });
      if (!error && data) {
        setIsAdmin(true);
      } else {
        // Fallback: direct table query
        supabase
          .from("admin_roles")
          .select("role")
          .eq("user_id", user.id)
          .maybeSingle()
          .then(({ data: roleData, error: roleError }) => {
            console.log("[Profile] Admin fallback query:", { roleData, roleError });
            setIsAdmin(!!roleData);
          });
      }
    });
  }, [user]);

  // Check premium subscription
  const checkPremium = useCallback(async () => {
    if (!user) return;
    setCheckingPremium(true);
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;
    if (!token) { setCheckingPremium(false); return; }
    const { data, error } = await supabase.functions.invoke("check-subscription", {
      body: {},
    });
    if (!error && data) {
      setIsPremium(data.subscribed || false);
    }
    setCheckingPremium(false);
  }, [user]);

  useEffect(() => { checkPremium(); }, [checkPremium]);

  const handleUpgradePremium = async () => {
    setUpgradingPremium(true);
    const { data, error } = await supabase.functions.invoke("create-checkout", {
      body: { price_id: "price_1U3CLW7sp8a4U2l7b08yiUGe" },
    });
    if (error) {
      let errMsg = error.message;
      if (error instanceof FunctionsHttpError) {
        try { errMsg = await error.context?.text(); } catch {}
      }
      toast.error(`Checkout error: ${errMsg}`);
    } else if (data?.url) {
      window.open(data.url, "_blank");
    }
    setUpgradingPremium(false);
  };

  const handleManageSubscription = async () => {
    const { data, error } = await supabase.functions.invoke("customer-portal", { body: {} });
    if (error) {
      toast.error("Could not open billing portal");
    } else if (data?.url) {
      window.open(data.url, "_blank");
    }
  };

  const loadProfile = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (data) {
      setProfileData({
        id: data.id,
        username: data.username || "",
        first_name: data.first_name || "",
        email: data.email || user.email,
        bio: data.bio || "",
        age: computeAge(data.date_of_birth),
        date_of_birth: data.date_of_birth || null,
        gender: data.gender || "",
        country: data.country || "",
        city: data.city || "",
        relationship_goal: data.relationship_goal || "",
        interests: data.interests || [],
        languages: data.languages || [],
        occupation: data.occupation || "",
        education: data.education || "",
        photos: data.photos || [],
        verified: data.verified || false,
        premium: data.premium || false,
        profile_completeness: data.profile_completeness || 0,
        discovery_mode: data.discovery_mode || "worldwide",
        show_online_status: data.show_online_status !== false,
        show_read_receipts: data.show_read_receipts !== false,
      });
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // Load app settings
  useEffect(() => {
    supabase.from("app_settings").select("key, value").in("key", ["support_whatsapp", "app_download_url", "app_version"]).then(({ data }) => {
      if (data) {
        const s = { whatsapp: "", appUrl: "", appVersion: "" };
        data.forEach((r: { key: string; value: unknown }) => {
          if (r.key === "support_whatsapp") s.whatsapp = String(r.value).replace(/"/g, "");
          if (r.key === "app_download_url") s.appUrl = String(r.value).replace(/"/g, "");
          if (r.key === "app_version") s.appVersion = String(r.value).replace(/"/g, "");
        });
        setAppSettings(s);
      }
    });
  }, []);

  // Load stats
  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("likes").select("id", { count: "exact", head: true }).eq("to_user_id", user.id),
      supabase.from("matches").select("id", { count: "exact", head: true }).or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`).eq("status", "active"),
      supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false),
    ]).then(([likes, matches, notifs]) => {
      setStats({ likes: likes.count || 0, matches: matches.count || 0 });
      setUnreadNotifications(notifs.count || 0);
    });
  }, [user]);

  const saveProfile = async (updates: Partial<ProfileData>) => {
    if (!user) return;
    const { error } = await supabase
      .from("user_profiles")
      .update({ ...updates, last_active_at: new Date().toISOString() })
      .eq("id", user.id);
    if (!error) {
      setProfileData((prev) => prev ? { ...prev, ...updates } : prev);
      toast.success("Profile updated!");
    } else {
      toast.error("Failed to update profile");
    }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!user) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be 8 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${user.id}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("profile-photos")
        .upload(fileName, file, { contentType: file.type, upsert: true });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("profile-photos")
        .getPublicUrl(fileName);

      const newPhotos = [...(profileData?.photos || []), urlData.publicUrl];
      await saveProfile({ photos: newPhotos });
    } catch (err: unknown) {
      toast.error("Photo upload failed");
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (index: number) => {
    if (!profileData) return;
    const newPhotos = profileData.photos.filter((_, i) => i !== index);
    await saveProfile({ photos: newPhotos });
  };

  const toggleInterest = (interest: string) => {
    if (!profileData) return;
    const interests = profileData.interests.includes(interest)
      ? profileData.interests.filter((i) => i !== interest)
      : [...profileData.interests, interest].slice(0, 10);
    setProfileData((prev) => prev ? { ...prev, interests } : prev);
  };

  // Boost countdown
  useEffect(() => {
    if (!user) return;
    supabase.from("user_profiles").select("boosted_until").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.boosted_until) {
        const until = new Date(data.boosted_until);
        if (until > new Date()) setBoostedUntil(until);
      }
    });
  }, [user]);

  useEffect(() => {
    if (!boostedUntil) return;
    const interval = setInterval(() => {
      const sec = Math.max(0, Math.floor((boostedUntil.getTime() - Date.now()) / 1000));
      setBoostSecondsLeft(sec);
      if (sec === 0) { setBoostedUntil(null); clearInterval(interval); }
    }, 1000);
    return () => clearInterval(interval);
  }, [boostedUntil]);

  const activateBoost = async () => {
    if (!user) return;
    setBoosting(true);
    const until = new Date(Date.now() + 30 * 60 * 1000);
    const { error } = await supabase.from("user_profiles").update({ boosted_until: until.toISOString() }).eq("id", user.id);
    if (!error) {
      setBoostedUntil(until);
      toast.success("🚀 Profile Boost active for 30 minutes!");
    } else {
      toast.error("Boost failed");
    }
    setBoosting(false);
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirmed = window.confirm("Are you absolutely sure? This cannot be undone. Your profile will be deleted.");
    if (!confirmed) return;
    const { error } = await supabase.from("user_profiles").update({
      deleted_at: new Date().toISOString(),
      pause_dating: true,
      bio: null,
      photos: null,
    }).eq("id", user.id);
    if (!error) {
      toast.success("Account scheduled for deletion.");
      await authService.signOut();
      logout();
    } else {
      toast.error("Delete failed: " + error.message);
    }
  };

  const handleLogout = async () => {
    try { await authService.signOut(); } catch {}
    logout();
  };

  const countryObj = COUNTRIES.find((c) => c.code === profileData?.country);

  if (loading) {
    return (
      <div className="flex flex-col h-full items-center justify-center bg-gray-50">
        <div className="w-10 h-10 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
      </div>
    );
  }

  const displayName = profileData?.first_name || profileData?.username || user?.username || "You";
  const age = profileData?.age;

  const completeness = profileData?.profile_completeness || (() => {
    if (!profileData) return 0;
    let score = 0;
    if (profileData.first_name) score += 15;
    if (profileData.bio) score += 15;
    if (profileData.date_of_birth) score += 10;
    if (profileData.gender) score += 10;
    if (profileData.country) score += 10;
    if (profileData.photos.length > 0) score += 15;
    if (profileData.interests.length > 0) score += 10;
    if (profileData.relationship_goal) score += 10;
    if (profileData.languages.length > 0) score += 5;
    return score;
  })();

  return (
    <div className="flex flex-col h-full bg-gray-50 overflow-y-auto no-scrollbar pb-24">
      {/* Header */}
      <header className="px-5 pt-12 pb-4 bg-white shadow-sm flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">My Profile</h1>
          {unreadNotifications > 0 && (
            <p className="text-xs text-purple-600 font-medium">{unreadNotifications} new notifications</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => navigate("/admin")}
              className="flex items-center gap-1.5 bg-red-50 text-red-600 font-semibold text-xs px-3 py-2 rounded-full hover:bg-red-100 transition-colors"
            >
              <ShieldCheck size={13} /> Admin
            </button>
          )}
          <button
            onClick={() => navigate("/profile/edit")}
            className="flex items-center gap-1.5 bg-purple-50 text-purple-700 font-semibold text-xs px-3 py-2 rounded-full hover:bg-purple-100 transition-colors"
          >
            <Edit3 size={13} /> Edit
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            aria-label="Settings"
          >
            <Settings size={18} className="text-gray-600" />
          </button>
        </div>
      </header>

      {/* Profile completeness */}
      {completeness < 100 && (
        <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-bold text-gray-800">Profile Strength</p>
            <span className="text-sm font-bold text-purple-600">{completeness}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full gradient-brand rounded-full transition-all duration-500"
              style={{ width: `${completeness}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">Complete your profile to get more matches</p>
        </div>
      )}

      {/* Photo section */}
      <div className="relative bg-white pb-4 mt-4">
        {/* Photos grid */}
        <div className="mx-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-bold text-gray-700">Photos ({profileData?.photos.length || 0}/6)</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="text-xs text-purple-600 font-semibold hover:text-purple-700 flex items-center gap-1"
            >
              <Plus size={13} /> Add Photo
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
            {/* Main photo */}
            {profileData && profileData.photos.length > 0 ? (
              profileData.photos.slice(0, 6).map((photo, i) => (
                <div key={i} className="relative aspect-square rounded-2xl overflow-hidden shadow-sm group">
                  <img src={photo} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => removePhoto(i)}
                      className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center"
                    >
                      <X size={14} className="text-white" />
                    </button>
                  </div>
                  {i === 0 && (
                    <span className="absolute top-1.5 left-1.5 bg-purple-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-lg">Main</span>
                  )}
                </div>
              ))
            ) : (
              <div className="relative aspect-square rounded-2xl overflow-hidden shadow-sm border-2 border-dashed border-gray-200">
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-violet-100 via-fuchsia-50 to-rose-100">
                  <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-3xl font-black uppercase text-violet-600 shadow-sm">{displayName.charAt(0)}</span>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center gap-1"
                  >
                    <Camera size={20} className="text-gray-400" />
                    <span className="text-xs text-gray-400">Add photo</span>
                  </button>
                </div>
              </div>
            )}

            {/* Add more slots */}
            {(profileData?.photos.length || 0) < 6 && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-purple-300 transition-colors bg-white"
              >
                <Plus size={20} className="text-gray-300" />
                <span className="text-[10px] text-gray-300">Add</span>
              </button>
            )}
          </div>

          {uploading && (
            <div className="mt-2 flex items-center gap-2 text-xs text-purple-600">
              <div className="w-3 h-3 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" />
              Uploading...
            </div>
          )}
        </div>

        {/* Name & basic info */}
        <div className="mx-5 mt-4 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-gray-900">{displayName}{age ? `, ${age}` : ""}</h2>
              {profileData?.verified && <BadgeCheck size={20} className="text-blue-500" />}
              {profileData?.premium && <Crown size={16} className="text-yellow-500" />}
            </div>
            <button onClick={() => setEditField(editField === "name" ? null : "name")} className="text-xs text-purple-600 font-semibold">
              <Edit3 size={14} />
            </button>
          </div>

          {editField === "name" ? (
            <div className="space-y-2">
              <input
                type="text"
                defaultValue={profileData?.first_name}
                placeholder="First name"
                onBlur={(e) => saveProfile({ first_name: e.target.value })}
                className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
              />
              <input
                type="text"
                defaultValue={profileData?.username}
                placeholder="Username"
                onBlur={(e) => saveProfile({ username: e.target.value })}
                className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
              />
              <input
                type="date"
                defaultValue={profileData?.date_of_birth || ""}
                onBlur={(e) => saveProfile({ date_of_birth: e.target.value })}
                className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split("T")[0]}
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              {countryObj && (
                <p className="text-sm text-gray-500 flex items-center gap-1.5">
                  <MapPin size={13} className="text-purple-400" />
                  {countryObj.flag} {profileData?.city ? `${profileData.city}, ` : ""}{countryObj.name}
                </p>
              )}
              {profileData?.relationship_goal && (
                <p className="text-sm text-gray-500 flex items-center gap-1.5">
                  <Heart size={13} className="text-pink-400" />
                  {profileData.relationship_goal}
                </p>
              )}
              {profileData?.occupation && (
                <p className="text-sm text-gray-500 flex items-center gap-1.5">
                  <Briefcase size={13} className="text-gray-400" />
                  {profileData.occupation}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Verification CTA */}
        {!profileData?.verified && (
          <button
            onClick={() => setShowVerification(true)}
            className="mx-5 mt-3 w-[calc(100%-40px)] flex items-center justify-between bg-blue-50 border border-blue-200 rounded-2xl p-3.5 hover:bg-blue-100 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
                <BadgeCheck size={18} className="text-white" />
              </div>
              <div className="text-left">
                <p className="text-blue-800 font-bold text-sm">Verify your profile</p>
                <p className="text-blue-500 text-xs">Get a blue badge · 2 minutes</p>
              </div>
            </div>
            <ChevronRight size={16} className="text-blue-400" />
          </button>
        )}

        {/* Premium CTA */}
        {isPremium ? (
          <div className="mx-5 mt-3 bg-yellow-50 border border-yellow-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown size={22} className="text-yellow-500" />
              <div>
                <p className="text-yellow-700 font-bold text-sm">Premium Active ✨</p>
                <p className="text-yellow-500 text-xs">Unlimited likes · See who liked you</p>
              </div>
            </div>
            <button onClick={handleManageSubscription} className="text-xs text-yellow-600 font-semibold">Manage</button>
          </div>
        ) : (
          <button
            onClick={handleUpgradePremium}
            disabled={upgradingPremium || checkingPremium}
            className="mx-5 mt-3 w-[calc(100%-40px)] gradient-brand rounded-2xl p-4 flex items-center justify-between shadow-md hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <Crown size={24} className="text-yellow-300" />
              <div className="text-left">
                <p className="text-white font-bold text-sm">Upgrade to Premium · $9.99/mo</p>
                <p className="text-white/70 text-xs">See who liked you · Unlimited likes · Boost</p>
              </div>
            </div>
            {upgradingPremium ? <Loader2 size={18} className="text-white animate-spin" /> : <ChevronRight size={20} className="text-white/80" />}
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <p className="text-sm font-semibold text-gray-700 mb-4">Your Stats</p>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Likes", value: stats.likes, icon: Heart, color: "text-pink-500" },
            { label: "Matches", value: stats.matches, icon: Star, color: "text-yellow-500" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="flex flex-col items-center text-center">
              <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center mb-2">
                <Icon size={18} className={color} />
              </div>
              <p className={`text-xl font-black ${color}`}>{value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bio */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">About Me</p>
          <button
            onClick={() => setEditField(editField === "bio" ? null : "bio")}
            className="flex items-center gap-1.5 text-xs text-purple-600 font-semibold"
          >
            <Edit3 size={13} />
            {editField === "bio" ? "Done" : "Edit"}
          </button>
        </div>
        {editField === "bio" ? (
          <textarea
            defaultValue={profileData?.bio}
            onBlur={(e) => saveProfile({ bio: e.target.value })}
            placeholder="Tell people about yourself..."
            className="w-full text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-xl p-3 outline-none resize-none border border-purple-200 focus:border-purple-400 transition-colors"
            rows={4}
          />
        ) : (
          <p className="text-sm text-gray-600 leading-relaxed">
            {profileData?.bio || <span className="text-gray-300 italic">Add a bio to attract more matches</span>}
          </p>
        )}
      </div>

      {/* Details */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">Profile Details</p>
          <button onClick={() => setEditField(editField === "details" ? null : "details")} className="text-xs text-purple-600 font-semibold">
            <Edit3 size={13} />
          </button>
        </div>
        {editField === "details" ? (
          <div className="space-y-3">
            <select
              value={profileData?.gender || ""}
              onChange={(e) => saveProfile({ gender: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
            >
              <option value="">Select gender...</option>
              {GENDER_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
            <select
              value={profileData?.country || ""}
              onChange={(e) => saveProfile({ country: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
            >
              <option value="">Select country...</option>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
            </select>
            <input
              type="text"
              defaultValue={profileData?.city}
              placeholder="City"
              onBlur={(e) => saveProfile({ city: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
            />
            <select
              value={profileData?.relationship_goal || ""}
              onChange={(e) => saveProfile({ relationship_goal: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
            >
              <option value="">Relationship goal...</option>
              {RELATIONSHIP_GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <input
              type="text"
              defaultValue={profileData?.occupation}
              placeholder="Occupation"
              onBlur={(e) => saveProfile({ occupation: e.target.value })}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl text-sm outline-none border-2 border-transparent focus:border-purple-400"
            />
          </div>
        ) : (
          <div className="space-y-2">
            {[
              { label: "Gender", value: profileData?.gender },
              { label: "Country", value: countryObj ? `${countryObj.flag} ${countryObj.name}` : "" },
              { label: "City", value: profileData?.city },
              { label: "Looking for", value: profileData?.relationship_goal },
              { label: "Occupation", value: profileData?.occupation },
            ].map(({ label, value }) => value ? (
              <div key={label} className="flex items-center justify-between">
                <span className="text-xs text-gray-400">{label}</span>
                <span className="text-sm text-gray-700 font-medium capitalize">{value}</span>
              </div>
            ) : null)}
          </div>
        )}
      </div>

      {/* Interests */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">Interests</p>
          <button onClick={() => setEditField(editField === "interests" ? null : "interests")} className="text-xs text-purple-600 font-semibold">
            {editField === "interests" ? <Check size={14} /> : <Edit3 size={13} />}
          </button>
        </div>
        {editField === "interests" ? (
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((interest) => (
              <button
                key={interest}
                onClick={() => toggleInterest(interest)}
                onMouseLeave={() => editField === "interests" && saveProfile({ interests: profileData?.interests || [] })}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                  profileData?.interests.includes(interest)
                    ? "gradient-brand text-white border-transparent"
                    : "border-gray-100 text-gray-600 bg-gray-50"
                }`}
              >
                {interest}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(profileData?.interests || []).length > 0 ? (
              profileData!.interests.map((tag) => (
                <span key={tag} className="gradient-brand-soft text-purple-700 text-sm font-medium px-4 py-1.5 rounded-full border border-purple-100">
                  {tag}
                </span>
              ))
            ) : (
              <p className="text-sm text-gray-300 italic">Add interests to help people find you</p>
            )}
          </div>
        )}
      </div>

      {/* Languages */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-semibold text-gray-700">Languages</p>
          <button onClick={() => setEditField(editField === "langs" ? null : "langs")} className="text-xs text-purple-600 font-semibold">
            {editField === "langs" ? <Check size={14} /> : <Edit3 size={13} />}
          </button>
        </div>
        {editField === "langs" ? (
          <div className="flex flex-wrap gap-2">
            {LANGUAGE_OPTIONS.map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  const langs = profileData?.languages.includes(lang)
                    ? profileData.languages.filter((l) => l !== lang)
                    : [...(profileData?.languages || []), lang];
                  setProfileData((p) => p ? { ...p, languages: langs } : p);
                  saveProfile({ languages: langs });
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-all ${
                  profileData?.languages.includes(lang)
                    ? "gradient-brand text-white border-transparent"
                    : "border-gray-100 text-gray-600 bg-gray-50"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(profileData?.languages || []).length > 0
              ? profileData!.languages.map((l) => (
                <span key={l} className="bg-blue-50 text-blue-600 text-xs font-medium px-3 py-1 rounded-full">{l}</span>
              ))
              : <p className="text-sm text-gray-300 italic">Add languages you speak</p>
            }
          </div>
        )}
      </div>

      {/* Privacy settings */}
      {showSettings && (
        <div className="mx-5 mt-4 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <p className="text-sm font-bold text-gray-800 p-4 pb-2 flex items-center gap-2">
            <Shield size={15} className="text-purple-500" /> Privacy & Settings
          </p>
          {[
            {
              label: "Show online status",
              key: "show_online_status" as const,
              value: profileData?.show_online_status,
            },
            {
              label: "Show read receipts",
              key: "show_read_receipts" as const,
              value: profileData?.show_read_receipts,
            },
          ].map(({ label, key, value }) => (
            <div key={key} className="flex items-center justify-between px-4 py-3.5 border-b border-gray-50">
              <span className="text-sm text-gray-700">{label}</span>
              <button
                onClick={() => saveProfile({ [key]: !value })}
                className={`w-10 h-5 rounded-full relative transition-all ${value ? "gradient-brand" : "bg-gray-200"}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${value ? "left-5" : "left-0.5"}`} />
              </button>
            </div>
          ))}

          {/* Discovery mode */}
          <div className="px-4 py-3.5 border-b border-gray-50">
            <p className="text-sm text-gray-700 mb-2">Discovery Mode</p>
            <div className="flex gap-2 flex-wrap">
              {["nearby","country","africa","worldwide"].map((mode) => (
                <button
                  key={mode}
                  onClick={() => saveProfile({ discovery_mode: mode })}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    profileData?.discovery_mode === mode
                      ? "gradient-brand text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Pause Dating */}
          <button
            onClick={() => toast("Pause Dating feature coming soon!")}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors border-b border-gray-50"
          >
            <div className="flex items-center gap-2">
              <UserX size={15} className="text-orange-500" />
              <span className="text-sm text-gray-700">Pause Dating</span>
            </div>
            <ChevronRight size={15} className="text-gray-300" />
          </button>

          {/* Safety Center */}
          <button
            onClick={() => toast("Safety Center: Always meet in public places, never send money, report suspicious users.")}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Shield size={15} className="text-green-500" />
              <span className="text-sm text-gray-700">Safety Center</span>
            </div>
            <ChevronRight size={15} className="text-gray-300" />
          </button>
        </div>
      )}

      {/* Boost Card */}
      {boostedUntil && boostSecondsLeft > 0 ? (
        <div className="mx-5 mt-4 bg-orange-50 border border-orange-200 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Zap size={22} className="text-orange-500" />
            <div>
              <p className="text-orange-700 font-bold text-sm">Boost Active!</p>
              <p className="text-orange-400 text-xs">{Math.floor(boostSecondsLeft / 60)}:{String(boostSecondsLeft % 60).padStart(2, "0")} remaining</p>
            </div>
          </div>
          <span className="text-orange-500 text-xs font-bold">🔥 TOP</span>
        </div>
      ) : (
        <button
          onClick={activateBoost}
          disabled={boosting}
          className="mx-5 mt-4 w-[calc(100%-40px)] flex items-center justify-between bg-orange-50 border border-orange-200 rounded-2xl p-3.5 hover:bg-orange-100 transition-colors disabled:opacity-50"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Zap size={18} className="text-white" />
            </div>
            <div className="text-left">
              <p className="text-orange-700 font-bold text-sm">Boost Profile · 30 min</p>
              <p className="text-orange-400 text-xs">Appear at top of discovery</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-orange-400" />
        </button>
      )}

      {/* App Download Card */}
      {appSettings.appUrl && (
        <a
          href={appSettings.appUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-5 mt-4 flex items-center gap-3 bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
        >
          <div className="w-10 h-10 gradient-brand rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-xl">📱</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-900">Download App</p>
            <p className="text-xs text-gray-400">Spark Dating {appSettings.appVersion && `v${appSettings.appVersion}`} · Official APK</p>
          </div>
          <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
        </a>
      )}

      {/* WhatsApp Support Card */}
      {appSettings.whatsapp && (
        <a
          href={`https://wa.me/${appSettings.whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-5 mt-3 flex items-center gap-3 bg-green-50 border border-green-200 rounded-2xl p-4 hover:bg-green-100 transition-colors"
        >
          <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-xl">💬</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-green-800">Help & Support</p>
            <p className="text-xs text-green-600">Chat with us on WhatsApp</p>
          </div>
          <ChevronRight size={16} className="text-green-400 flex-shrink-0" />
        </a>
      )}

      {/* Account info */}
      <div className="mx-5 mt-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <p className="text-xs text-gray-400 mb-1">Account</p>
        <p className="text-sm text-gray-700 font-medium">{profileData?.email || user?.email}</p>
        <p className="text-xs text-purple-500 font-medium mt-0.5">@{profileData?.username || user?.username}</p>
      </div>

      {/* Logout */}
      <div className="mx-5 mt-4">
        <button
          onClick={handleLogout}
          className="w-full py-3.5 border-2 border-red-200 text-red-500 font-semibold rounded-2xl hover:bg-red-50 transition-colors text-sm flex items-center justify-center gap-2"
        >
          <LogOut size={16} />
          Log Out
        </button>
      </div>

      {/* Delete Account */}
      <div className="mx-5 mt-2 mb-4">
        <button
          onClick={handleDeleteAccount}
          className="w-full py-3 text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center justify-center gap-1.5"
        >
          <AlertTriangle size={13} /> Delete Account
        </button>
      </div>

      {showVerification && (
        <VerificationModal
          onClose={() => setShowVerification(false)}
          onVerified={async () => {
            await supabase.from("verifications").upsert({
              user_id: user?.id,
              status: "pending",
              updated_at: new Date().toISOString(),
            });
            toast.success("Verification submitted! Blue badge coming soon 🎉");
          }}
        />
      )}
    </div>
  );
}
