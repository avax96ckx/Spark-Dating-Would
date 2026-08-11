import { useState, useEffect, useCallback } from "react";
import { Heart, X, Star, Lock, BadgeCheck, Globe, Crown, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDiscoveryProfilesSafe, recordSwipe } from "@/lib/discovery";
import type { Profile, DiscoveryFilters } from "@/types";
import { toast } from "sonner";
import ProfileDetailSheet from "@/components/features/ProfileDetailSheet";
import { COUNTRIES } from "@/constants/countries";

const PLACEHOLDER_PHOTOS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80",
];

function getPhoto(profile: Profile, idx: number): string {
  return profile.photos?.[0] || PLACEHOLDER_PHOTOS[idx % PLACEHOLDER_PHOTOS.length];
}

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
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  // Default to "liked_you" tab so users first see who liked them
  const [activeTab, setActiveTab] = useState<"browse" | "liked_you">("liked_you");

  const loadProfiles = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const result = await fetchDiscoveryProfilesSafe(user.id, DEFAULT_FILTERS, 0, 20);
    if (result.status === "success") {
      const withPhotos = result.profiles.map((p, i) => ({
        ...p,
        photos: p.photos.length > 0 ? p.photos : [PLACEHOLDER_PHOTOS[i % PLACEHOLDER_PHOTOS.length]],
      }));
      setProfiles(withPhotos);
    } else {
      setProfiles([]);
    }
    setLoading(false);
  }, [user]);

  // Load who liked the current user
  const loadLikedBy = useCallback(async () => {
    if (!user) return;
    setLoadingLikedBy(true);
    const { data } = await supabase
      .from("likes")
      .select("from_user_id, type, user_profiles!likes_from_user_id_fkey(id, username, first_name, photos, verified, age, date_of_birth, country)")
      .eq("to_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) {
      const mapped = data.map((d: Record<string, unknown>) => {
        const p = d.user_profiles as Record<string, unknown>;
        if (!p) return null;
        let age = (p.age as number) || 25;
        if (p.date_of_birth) {
          const birth = new Date(p.date_of_birth as string);
          const today = new Date();
          age = today.getFullYear() - birth.getFullYear();
        }
        return {
          id: p.id as string,
          name: (p.first_name as string) || (p.username as string) || "User",
          age,
          photos: (p.photos as string[]) || [],
          verified: (p.verified as boolean) || false,
          country: (p.country as string) || "",
          likeType: (d.type as string) || "like",
        };
      }).filter(Boolean) as LikedByProfile[];
      setLikedByProfiles(mapped);
    }
    setLoadingLikedBy(false);
  }, [user]);

  // Check premium
  useEffect(() => {
    if (!user) return;
    supabase.from("user_profiles").select("premium").eq("id", user.id).maybeSingle().then(({ data }) => {
      setIsPremium(data?.premium || false);
    });
  }, [user]);

  useEffect(() => {
    loadProfiles();
    loadLikedBy();
  }, [loadProfiles, loadLikedBy]);

  const handleVote = async (vote: "yes" | "no" | "super", targetId?: string) => {
    const profileId = targetId || profiles[currentIndex]?.id;
    if (!profileId || !user) return;

    const direction = vote === "yes" ? "right" : vote === "super" ? "super" : "left";
    const { matched } = await recordSwipe(user.id, profileId, direction);

    const name = targetId
      ? likedByProfiles.find((p) => p.id === targetId)?.name
      : profiles[currentIndex]?.name;

    if (vote === "yes") {
      if (matched) toast.success(`🎉 It's a match with ${name}!`, { duration: 3000 });
      else toast.success(`Liked ${name}!`, { duration: 1500 });
    } else if (vote === "super") {
      toast("⭐ Super Like sent!", { description: `${name} will be notified`, duration: 2500 });
    }

    if (!targetId) setCurrentIndex((i) => i + 1);
    else {
      // Remove from liked-by list after responding
      setLikedByProfiles((prev) => prev.filter((p) => p.id !== targetId));
    }
  };

  const profile = profiles[currentIndex];
  const isDone = !loading && currentIndex >= profiles.length;

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <header className="px-5 pt-12 pb-3 bg-white shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
            <Users size={20} className="text-purple-500" />
            Encounters
          </h1>
          {likedByProfiles.length > 0 && (
            <div className="flex items-center gap-1 bg-pink-50 border border-pink-200 rounded-full px-3 py-1.5">
              <Heart size={12} className="text-pink-500 fill-pink-500" />
              <span className="text-pink-600 text-xs font-bold">{likedByProfiles.length} liked you</span>
            </div>
          )}
        </div>

        {/* Tabs — Liked You first */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("liked_you")}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${activeTab === "liked_you" ? "gradient-brand text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
          >
            <Heart size={13} className={activeTab === "liked_you" ? "fill-white text-white" : "text-pink-400"} />
            Liked You
            {likedByProfiles.length > 0 && (
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${activeTab === "liked_you" ? "bg-white/25 text-white" : "bg-pink-100 text-pink-600"}`}>
                {likedByProfiles.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("browse")}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${activeTab === "browse" ? "gradient-brand text-white shadow-sm" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
          >
            Browse
          </button>
        </div>
      </header>

      {/* Liked You Tab */}
      {activeTab === "liked_you" && (
        <div className="flex-1 overflow-y-auto px-4 py-4 no-scrollbar pb-4">
          {/* Premium CTA if not premium */}
          {!isPremium && likedByProfiles.length > 0 && (
            <div className="gradient-brand rounded-2xl p-4 mb-4 flex items-center gap-3 shadow-md">
              <Crown size={22} className="text-yellow-300 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-white font-bold text-sm">See all {likedByProfiles.length} people who liked you</p>
                <p className="text-white/70 text-xs">Upgrade to Premium to see everyone</p>
              </div>
              <button className="bg-white text-purple-700 font-bold text-xs px-3 py-1.5 rounded-full flex-shrink-0 hover:bg-purple-50 transition-colors">
                Upgrade
              </button>
            </div>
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
              <p className="text-gray-400 text-sm max-w-xs">Keep swiping! When someone likes you, they'll appear here so you can like back.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {likedByProfiles.map((p, i) => {
                const isBlurred = !isPremium && i >= 1; // first one always visible
                const countryObj = COUNTRIES.find((c) => c.code === p.country);
                return (
                  <div key={p.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex items-center gap-4 p-3">
                    {/* Photo */}
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0">
                      <img
                        src={p.photos[0] || PLACEHOLDER_PHOTOS[i % PLACEHOLDER_PHOTOS.length]}
                        alt={isBlurred ? "?" : p.name}
                        className={`w-full h-full object-cover transition-all duration-300 ${isBlurred ? "blur-xl scale-110" : ""}`}
                      />
                      {isBlurred && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-2xl">
                          <Lock size={20} className="text-white" />
                        </div>
                      )}
                      {p.likeType === "super_like" && !isBlurred && (
                        <div className="absolute top-1 right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center shadow">
                          <Star size={11} className="text-white fill-white" />
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      {isBlurred ? (
                        <div className="space-y-1.5">
                          <div className="h-4 bg-gray-200 rounded-full w-24" style={{ filter: "blur(4px)" }} />
                          <div className="h-3 bg-gray-100 rounded-full w-16" style={{ filter: "blur(3px)" }} />
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <p className="font-semibold text-gray-900 text-sm">{p.name}, {p.age}</p>
                            {p.verified && <BadgeCheck size={13} className="text-blue-500" />}
                          </div>
                          {countryObj && (
                            <p className="text-xs text-gray-400 flex items-center gap-1">
                              <Globe size={11} /> {countryObj.flag} {countryObj.name}
                            </p>
                          )}
                          {p.likeType === "super_like" && (
                            <p className="text-xs text-yellow-600 font-semibold mt-0.5">⭐ Super Liked you!</p>
                          )}
                        </>
                      )}
                    </div>

                    {/* Actions */}
                    {!isBlurred ? (
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleVote("no", p.id); }}
                          className="w-11 h-11 bg-gray-100 rounded-full flex items-center justify-center hover:bg-red-100 transition-colors active:scale-95"
                          aria-label="Pass"
                        >
                          <X size={18} className="text-red-400" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleVote("yes", p.id); }}
                          className="w-11 h-11 gradient-brand rounded-full flex items-center justify-center shadow-md hover:opacity-90 transition-opacity active:scale-95"
                          aria-label="Like back"
                        >
                          <Heart size={18} className="text-white fill-white" />
                        </button>
                      </div>
                    ) : (
                      <button className="flex-shrink-0 gradient-brand text-white text-xs font-bold px-3 py-2 rounded-xl shadow-sm hover:opacity-90 transition-opacity">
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

      {/* Browse Tab */}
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
              <p className="text-gray-500 text-sm mb-6">Check the Discover tab for more people around the world.</p>
              <button
                onClick={() => { setCurrentIndex(0); loadProfiles(); }}
                className="gradient-brand text-white font-semibold px-8 py-3 rounded-2xl shadow-md hover:opacity-90 transition-opacity"
              >
                Refresh
              </button>
            </div>
          ) : profile ? (
            <div className="max-w-sm mx-auto">
              {/* Progress */}
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                  <div
                    className="gradient-brand h-1.5 rounded-full transition-all duration-500"
                    style={{ width: `${profiles.length > 0 ? (currentIndex / profiles.length) * 100 : 0}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 flex-shrink-0">{Math.max(0, profiles.length - currentIndex)} left</p>
              </div>

              {/* Profile card — only photo/details area opens detail sheet, NOT action buttons */}
              <div className="bg-white rounded-3xl overflow-hidden shadow-xl mb-5 border border-gray-100">
                <button
                  className="w-full text-left"
                  onClick={() => setDetailProfile(profile)}
                >
                  <div className="relative h-72">
                    <img src={getPhoto(profile, currentIndex)} alt={profile.name} className="w-full h-full object-cover" />
                    <div className="gradient-card-overlay absolute inset-0" />
                    {profile.country && (() => {
                      const c = COUNTRIES.find((x) => x.code === profile.country);
                      return c ? (
                        <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
                          <span className="text-white text-xs">{c.flag} {c.name}</span>
                        </div>
                      ) : null;
                    })()}
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-white text-xl font-bold">{profile.name}, {profile.age}</h2>
                        {profile.verified && <BadgeCheck size={16} className="text-blue-400" />}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {profile.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="glass text-white/90 text-xs px-2.5 py-1 rounded-full">{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-gray-600 text-sm leading-relaxed line-clamp-2">{profile.bio || "Hey there! I'm on Spark Dating."}</p>
                  </div>
                </button>
              </div>

              {/* Action buttons — stopPropagation prevents opening profile */}
              <div className="flex items-center justify-center gap-6">
                <button
                  onClick={(e) => { e.stopPropagation(); handleVote("no"); }}
                  className="w-16 h-16 bg-white border-2 border-red-200 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95 hover:border-red-400"
                  aria-label="Pass"
                >
                  <X size={26} className="text-red-400" strokeWidth={2} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleVote("super"); }}
                  className="w-14 h-14 gradient-brand rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95"
                  aria-label="Super Like"
                >
                  <Star size={22} className="text-white fill-white" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleVote("yes"); }}
                  className="w-16 h-16 bg-white border-2 border-pink-200 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-all active:scale-95 hover:border-pink-400"
                  aria-label="Like"
                >
                  <Heart size={26} className="text-pink-500" strokeWidth={2} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Profile detail sheet */}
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
