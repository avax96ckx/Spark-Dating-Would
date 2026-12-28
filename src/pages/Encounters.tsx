import { useState, useEffect, useCallback } from "react";
import {
  Users, Heart, X, Star, Lock, BadgeCheck, Globe, Crown, RefreshCw, ChevronRight
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDiscoveryProfilesSafe, recordSwipe } from "@/lib/discovery";
import type { Profile, DiscoveryFilters } from "@/types";
import { toast } from "sonner";
import ProfileDetailSheet from "@/components/features/ProfileDetailSheet";
import { COUNTRIES } from "@/constants/countries";

const DEFAULT_FILTERS: DiscoveryFilters = {
  ageMin: 18, ageMax: 99, distance: 10000, country: "",
  discoveryMode: "worldwide", gender: "everyone", relationshipGoal: "", verifiedOnly: false,
};

interface LikedByProfile {
  id: string;
  name: string;
  photos: string[];
  age: number;
  country: string;
  verified: boolean;
  likeType: string;
}

export default function Encounters() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [likedByProfiles, setLikedByProfiles] = useState<LikedByProfile[]>([]);
  const [loadingLikedBy, setLoadingLikedBy] = useState(true);
  const [isPremium, setIsPremium] = useState(false);
  const [globalPremiumEnabled, setGlobalPremiumEnabled] = useState(true);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<"liked_you" | "browse">("liked_you");

  // Check premium settings
  useEffect(() => {
    supabase.from("app_settings").select("value").eq("key", "global_premium_enabled").maybeSingle().then(({ data }) => {
      if (data) setGlobalPremiumEnabled(data.value === true || data.value === "true");
    });
    if (user) {
      supabase.from("user_profiles").select("premium").eq("id", user.id).maybeSingle().then(({ data }) => {
        setIsPremium(data?.premium || false);
      });
    }
  }, [user]);

  const canSeeAll = !globalPremiumEnabled || isPremium;

  const loadBrowseProfiles = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const result = await fetchDiscoveryProfilesSafe(user.id, DEFAULT_FILTERS, 0, 20);
    if (result.status === "success") {
      setProfiles(result.profiles);
    } else {
      setProfiles([]);
    }
    setLoading(false);
  }, [user]);

  const loadLikedBy = useCallback(async () => {
    if (!user) return;
    setLoadingLikedBy(true);
    const { data: myProfile } = await supabase.from("user_profiles").select("gender").eq("id", user.id).maybeSingle();
    const ownGender = String(myProfile?.gender || "").toLowerCase();
    const oppositeGender = ["man", "male", "men"].includes(ownGender)
      ? ["woman", "female", "women"]
      : ["woman", "female", "women"].includes(ownGender)
      ? ["man", "male", "men"]
      : [];
    const { data: likes, error: likesError } = await supabase
      .from("likes")
      .select("from_user_id, type")
      .eq("to_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!likesError && likes?.length) {
      const profileIds = [...new Set(likes.map((like) => like.from_user_id))];
      const { data: profiles } = await supabase
        .from("public_profiles")
        .select("id, username, first_name, photos, verified, age, country")
        .in("id", profileIds);
      const { data: genderRows } = await supabase.from("user_profiles").select("id, gender").in("id", profileIds);
      const genderById = new Map((genderRows || []).map((row) => [row.id, row.gender]));
      const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
      const mapped = likes.map((like) => {
        const p = profileById.get(like.from_user_id);
        if (!p || !oppositeGender.includes(String(genderById.get(like.from_user_id) || "").toLowerCase())) return null;
        const photos = (p.photos || []).filter((photo: string) => typeof photo === "string" && photo.trim());
        if (!photos.length) return null;
        return {
          id: p.id,
          name: p.first_name || p.username || "User",
          age: p.age || 25,
          photos,
          verified: p.verified || false,
          country: p.country || "",
          likeType: like.type || "like",
        };
      }).filter(Boolean) as LikedByProfile[];
      setLikedByProfiles(mapped);
    }
    setLoadingLikedBy(false);
  }, [user]);

  useEffect(() => {
    loadBrowseProfiles();
    loadLikedBy();
  }, [loadBrowseProfiles, loadLikedBy]);

  const handleVote = async (vote: "yes" | "no" | "super", targetId?: string) => {
    const profileId = targetId || profiles[currentIndex]?.id;
    if (!profileId || !user) return;

    const direction = vote === "yes" ? "right" : vote === "super" ? "super" : "left";
    let matched = false;
    try {
      ({ matched } = await recordSwipe(user.id, profileId, direction));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your action. Please try again.");
      return;
    }

    const name = targetId
      ? likedByProfiles.find(p => p.id === targetId)?.name
      : profiles[currentIndex]?.name;

    if (vote === "yes") {
      if (matched) toast.success(`🎉 It's a match with ${name}!`, { duration: 3000 });
      else toast.success(`Liked ${name}!`, { duration: 1500 });
    } else if (vote === "super") {
      toast("⭐ Super Like sent!", { description: `${name} will be notified`, duration: 2000 });
    }

    if (!targetId) {
      setCurrentIndex(i => i + 1);
    } else {
      setLikedByProfiles(prev => prev.filter(p => p.id !== targetId));
    }
  };

  const profile = profiles[currentIndex];
  const isDone = !loading && currentIndex >= profiles.length;

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="px-5 pt-5 lg:pt-6 pb-4 bg-white shadow-sm flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
            <Users size={18} className="text-purple-500" />
            Encounters
          </h1>
          {likedByProfiles.length > 0 && (
            <div className="flex items-center gap-1 bg-pink-50 border border-pink-200 rounded-full px-3 py-1">
              <Heart size={11} className="text-pink-500 fill-pink-500" />
              <span className="text-pink-600 text-xs font-bold">{likedByProfiles.length} liked you</span>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setActiveTab("liked_you")}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === "liked_you" ? "gradient-brand text-white shadow-sm" : "bg-gray-100 text-gray-500"}`}>
            <Heart size={12} className={activeTab === "liked_you" ? "fill-white text-white" : "text-pink-400"} />
            Liked You
            {likedByProfiles.length > 0 && (
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${activeTab === "liked_you" ? "bg-white/25 text-white" : "bg-pink-100 text-pink-600"}`}>{likedByProfiles.length}</span>
            )}
          </button>
          <button onClick={() => setActiveTab("browse")}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === "browse" ? "gradient-brand text-white shadow-sm" : "bg-gray-100 text-gray-500"}`}>
            Browse
          </button>
        </div>
      </header>

      {/* LIKED YOU TAB */}
      {activeTab === "liked_you" && (
        <div className="flex-1 overflow-y-auto px-4 py-4 no-scrollbar pb-4">
          {!canSeeAll && likedByProfiles.length > 0 && (
            <button
              onClick={() => toast("Upgrade to Premium to see everyone who liked you!")}
              className="w-full gradient-brand rounded-2xl p-4 mb-4 flex items-center gap-3 shadow-md"
            >
              <Crown size={20} className="text-yellow-300 flex-shrink-0" />
              <div className="flex-1 text-left">
                <p className="text-white font-bold text-sm">{likedByProfiles.length} people liked you</p>
                <p className="text-white/70 text-xs">Upgrade Premium to see everyone</p>
              </div>
              <ChevronRight size={16} className="text-white/70" />
            </button>
          )}

          {loadingLikedBy ? (
            <div className="flex items-center justify-center py-16">
              <div className="w-8 h-8 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
            </div>
          ) : likedByProfiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center mb-4">
                <Heart size={36} className="text-pink-200" />
              </div>
              <h3 className="text-lg font-bold text-gray-700 mb-2">No likes yet</h3>
              <p className="text-gray-400 text-sm max-w-xs">Keep swiping! When someone likes you, they'll appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {likedByProfiles.map((p, i) => {
                const isBlurred = !canSeeAll && i >= 1;
                const countryObj = COUNTRIES.find(c => c.code === p.country);
                return (
                  <div key={p.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex items-center gap-3 p-3">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden flex-shrink-0">
                      <img
                        src={p.photos[0] || ""}
                        alt={isBlurred ? "?" : p.name}
                        className={`w-full h-full object-cover ${isBlurred ? "blur-xl scale-110" : ""} ${p.photos[0] ? "" : "hidden"}`}
                      />
                      {!p.photos[0] && <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100 text-2xl">👤</div>}
                      {isBlurred && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-2xl">
                          <Lock size={18} className="text-white" />
                        </div>
                      )}
                      {p.likeType === "super_like" && !isBlurred && (
                        <div className="absolute top-1 right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center shadow">
                          <Star size={9} className="text-white fill-white" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      {isBlurred ? (
                        <div className="space-y-1.5">
                          <div className="h-4 bg-gray-200 rounded-full w-24" style={{ filter: "blur(4px)" }} />
                          <div className="h-3 bg-gray-100 rounded-full w-16" style={{ filter: "blur(3px)" }} />
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1 mb-0.5">
                            <p className="font-semibold text-gray-900 text-sm">{p.name}, {p.age}</p>
                            {p.verified && <BadgeCheck size={12} className="text-blue-500" />}
                          </div>
                          {countryObj && (
                            <p className="text-xs text-gray-400 flex items-center gap-1">
                              <Globe size={10} /> {countryObj.flag} {countryObj.name}
                            </p>
                          )}
                          {p.likeType === "super_like" && (
                            <p className="text-xs text-yellow-600 font-semibold mt-0.5">⭐ Super Liked you!</p>
                          )}
                        </>
                      )}
                    </div>

                    {!isBlurred ? (
                      <div className="flex gap-2 flex-shrink-0">
                        <button onClick={e => { e.stopPropagation(); handleVote("no", p.id); }}
                          className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-red-100 transition-colors active:scale-95" aria-label="Pass">
                          <X size={16} className="text-red-400" />
                        </button>
                        <button onClick={e => { e.stopPropagation(); handleVote("yes", p.id); }}
                          className="w-10 h-10 gradient-brand rounded-full flex items-center justify-center shadow-md hover:opacity-90 transition-opacity active:scale-95" aria-label="Like back">
                          <Heart size={16} className="text-white fill-white" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => toast("Upgrade to Premium to interact!")}
                        className="flex-shrink-0 gradient-brand text-white text-xs font-bold px-3 py-2 rounded-xl shadow-sm hover:opacity-90 transition-opacity"
                      >
                        Unlock
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BROWSE TAB */}
      {activeTab === "browse" && (
        <div className="flex-1 overflow-y-auto px-4 py-4 no-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="w-10 h-10 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
              <p className="text-gray-400 text-sm">Finding profiles...</p>
            </div>
          ) : isDone ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-16">
              <div className="w-20 h-20 gradient-brand rounded-full flex items-center justify-center mb-5 shadow-lg">
                <Globe size={36} className="text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">All done!</h3>
              <p className="text-gray-500 text-sm mb-6">Check the Discover tab for more profiles worldwide.</p>
              <button onClick={() => { setCurrentIndex(0); loadBrowseProfiles(); }} className="gradient-brand text-white font-semibold px-8 py-3 rounded-2xl shadow-md hover:opacity-90 transition-opacity">
                <RefreshCw size={14} className="inline mr-2" />Refresh
              </button>
            </div>
          ) : profile ? (
            <div className="max-w-[420px] mx-auto w-full">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                  <div className="gradient-brand h-1.5 rounded-full transition-all" style={{ width: `${profiles.length > 0 ? (currentIndex / profiles.length) * 100 : 0}%` }} />
                </div>
                <p className="text-xs text-gray-400 flex-shrink-0">{Math.max(0, profiles.length - currentIndex)} left</p>
              </div>

              <div className="bg-white rounded-3xl overflow-hidden shadow-xl mb-5 border border-gray-100">
                {/* Tap photo/info area to open detail — NOT buttons */}
                <button className="w-full text-left" onClick={() => setDetailProfile(profile)}>
                  <div className="relative h-80 lg:h-[420px]">
                    {profile.photos?.[0] ? <img src={profile.photos[0]} alt={profile.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center text-6xl">👤</div>}
                    <div className="gradient-card-overlay absolute inset-0" />
                    {profile.country && (() => { const c = COUNTRIES.find(x => x.code === profile.country); return c ? <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-sm rounded-full px-2 py-1"><span className="text-white text-xs">{c.flag} {c.name}</span></div> : null; })()}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-white text-xl font-bold">{profile.name}, {profile.age}</h2>
                        {profile.verified && <BadgeCheck size={16} className="text-blue-400" />}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {profile.tags.slice(0, 3).map(tag => <span key={tag} className="glass text-white/90 text-xs px-2.5 py-1 rounded-full">{tag}</span>)}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-gray-600 text-sm leading-relaxed line-clamp-2">{profile.bio || "Hey! I'm on Spark Dating."}</p>
                  </div>
                </button>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-center gap-5">
                <button onClick={e => { e.stopPropagation(); handleVote("no"); }} className="w-15 h-15 bg-white border-2 border-red-200 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95 hover:border-red-400" style={{ width: 60, height: 60 }}>
                  <X size={24} className="text-red-400" strokeWidth={2} />
                </button>
                <button onClick={e => { e.stopPropagation(); handleVote("super"); }} className="w-14 h-14 gradient-brand rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95" style={{ width: 52, height: 52 }}>
                  <Star size={20} className="text-white fill-white" />
                </button>
                <button onClick={e => { e.stopPropagation(); handleVote("yes"); }} className="bg-white border-2 border-pink-200 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95 hover:border-pink-400" style={{ width: 60, height: 60 }}>
                  <Heart size={24} className="text-pink-500" strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {detailProfile && (
        <ProfileDetailSheet
          profile={detailProfile}
          onClose={() => setDetailProfile(null)}
          onLike={() => { handleVote("yes"); setDetailProfile(null); }}
          onPass={() => { handleVote("no"); setDetailProfile(null); }}
          onSuperLike={() => { handleVote("super"); setDetailProfile(null); }}
        />
      )}
    </div>
  );
}
