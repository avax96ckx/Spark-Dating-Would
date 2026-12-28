import { useState, useCallback, useEffect, useRef } from "react";
import { Sliders, RefreshCw, AlertCircle, RotateCcw, X, Star, Heart, Zap, Info } from "lucide-react";
import SwipeCard from "@/components/features/SwipeCard";
import MatchModal from "@/components/features/MatchModal";
import FilterSheet from "@/components/features/FilterSheet";
import ProfileDetailSheet from "@/components/features/ProfileDetailSheet";
import NotificationBell from "@/components/features/NotificationBell";
import { fetchDiscoveryProfilesSafe, recordSwipe } from "@/lib/discovery";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import type { Profile, DiscoveryFilters } from "@/types";
import { toast } from "sonner";

const PLACEHOLDER_PHOTOS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=600&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=600&q=80",
  "https://images.unsplash.com/photo-1488161628813-04466f872be2?w=600&q=80",
];

function ensurePhoto(profile: Profile): Profile {
  return profile;
}

interface DiscoverProps {
  onGoToMessages: () => void;
}

const DEFAULT_FILTERS: DiscoveryFilters = {
  ageMin: 18, ageMax: 99, distance: 10000,
  country: "", discoveryMode: "worldwide",
  gender: "everyone", relationshipGoal: "",
  verifiedOnly: false, language: "",
};

const DISCOVERY_MODE_LABELS: Record<string, string> = {
  nearby: "Nearby", country: "My Country", africa: "Africa", worldwide: "Worldwide",
};

type LoadState = "loading" | "success" | "empty" | "error";

export default function Discover({ onGoToMessages }: DiscoverProps) {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [matchedProfile, setMatchedProfile] = useState<Profile | null>(null);
  const [myPhoto, setMyPhoto] = useState<string>(PLACEHOLDER_PHOTOS[0]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string>("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<DiscoveryFilters>(DEFAULT_FILTERS);
  const [likedCount, setLikedCount] = useState(0);
  const [swipeHistory, setSwipeHistory] = useState<Profile[]>([]);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  const [quickMsgProfile, setQuickMsgProfile] = useState<Profile | null>(null);
  const [quickMsgText, setQuickMsgText] = useState("");
  const [boostUntil, setBoostUntil] = useState<number | null>(null);
  const [boostSeconds, setBoostSeconds] = useState(0);
  const loadingRef = useRef(false);
  const initialLoadDone = useRef(false);
  const pageRef = useRef(0);
  const allSwipedRef = useRef<Set<string>>(new Set());
  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  useEffect(() => {
    if (!boostUntil) { setBoostSeconds(0); return; }
    const update = () => { const remaining = Math.max(0, Math.ceil((boostUntil - Date.now()) / 1000)); setBoostSeconds(remaining); if (remaining === 0) setBoostUntil(null); };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [boostUntil]);
  useEffect(() => {
    if (!user) return;
    supabase.from("user_profiles").select("photos, avatar_url, boosted_until").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.photos?.[0]) setMyPhoto(data.photos[0]);
      else if (data?.avatar_url) setMyPhoto(data.avatar_url);
      if (data?.boosted_until && new Date(data.boosted_until).getTime() > Date.now()) setBoostUntil(new Date(data.boosted_until).getTime());
    });
  }, [user]);

  const loadProfiles = useCallback(async (newFilters: DiscoveryFilters, newPage = 0, append = false) => {
    if (!user || loadingRef.current) return;
    loadingRef.current = true;

    if (!append) {
      setLoadState("loading");
      setLoadError("");
    } else {
      setLoadingMore(true);
    }

    console.log("[Discover] Loading page:", newPage, "filters:", JSON.stringify(newFilters));

    let result = await fetchDiscoveryProfilesSafe(user.id, newFilters, newPage);

    if (result.status === "error") {
      console.error("[Discover] Error:", result.message);
      setLoadError(result.message);
      setLoadState("error");
      loadingRef.current = false;
      setLoadingMore(false);
      return;
    }

    if (result.status === "empty" && allSwipedRef.current.size > 0) {
      // The local swipe queue is exhausted: clear it and make one worldwide request.
      allSwipedRef.current.clear();
      pageRef.current = 0;
      toast("🔄 Refreshing global matches near you & worldwide...", { duration: 1800 });
      const worldwideFilters: DiscoveryFilters = {
        ...newFilters,
        discoveryMode: "worldwide",
        country: "",
        ageMin: 18,
        ageMax: 99,
        relationshipGoal: "",
        language: "",
        verifiedOnly: false,
      };
      result = await fetchDiscoveryProfilesSafe(user.id, worldwideFilters, 0);
    }

    // The worldwide retry can also fail; handle it before reading result.profiles.
    if (result.status === "error") {
      console.error("[Discover] Worldwide retry error:", result.message);
      setLoadError(result.message);
      setLoadState("error");
      loadingRef.current = false;
      setLoadingMore(false);
      return;
    }

    if (result.status === "empty") {
      setLoadState(profilesRef.current.length > 0 ? "success" : "empty");
      loadingRef.current = false;
      setLoadingMore(false);
      return;
    }

    // The server only recycles profiles after the unseen queue is exhausted.
    // Clear the in-memory guard at that exact boundary so old profiles can return.
    if (result.cycled) { allSwipedRef.current.clear(); toast("🔄 Refreshing global matches near you & worldwide...", { duration: 1800 }); }

    const fresh = result.profiles
      .filter(p => !allSwipedRef.current.has(p.id) && p.photos?.some(photo => !!photo))
      .map(p => ensurePhoto(p));

    // Database swipe writes may finish after the next fetch, so recycle the local deck too.
    let profilesToShow = fresh;
    if (!profilesToShow.length && allSwipedRef.current.size > 0 && result.profiles.length > 0) {
      allSwipedRef.current.clear();
      profilesToShow = result.profiles
        .filter(p => p.photos?.some(photo => !!photo))
        .map(p => ensurePhoto(p));
      toast("🔄 Refreshing global matches near you & worldwide...", { duration: 1800 });
    }

    console.log("[Discover] Fresh profiles:", profilesToShow.length);

    if (!append) {
      setProfiles(profilesToShow);
    } else {
      setProfiles(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const newOnes = profilesToShow.filter(p => !existingIds.has(p.id));
        return [...prev, ...newOnes];
      });
    }

    pageRef.current = newPage;
    setLoadState(profilesToShow.length > 0 ? "success" : "empty");
    loadingRef.current = false;
    setLoadingMore(false);
  }, [user]);

  // Initial load
  useEffect(() => {
    if (!user || initialLoadDone.current) return;
    initialLoadDone.current = true;
    loadProfiles(DEFAULT_FILTERS, 0);
  }, [user, loadProfiles]);

  // Retry worldwide automatically instead of leaving Discover at a dead end.
  useEffect(() => {
    if (!user || loadState !== "empty") return;
    const timer = window.setTimeout(() => {
      pageRef.current = 0;
      loadProfiles({
        ...filters, discoveryMode: "worldwide", country: "",
        ageMin: 18, ageMax: 99, relationshipGoal: "", language: "", verifiedOnly: false,
      }, 0, false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [user, loadState, filters, loadProfiles]);

  // Auto-load more when queue is low
  useEffect(() => {
    if (loadState === "success" && profiles.length <= 2 && !loadingMore && user && !loadingRef.current) {
      loadProfiles(filtersRef.current, pageRef.current + 1, true);
    }
  }, [profiles.length, loadState, loadingMore, user, loadProfiles]);

  const handleSwipe = useCallback(async (direction: "left" | "right" | "super") => {
    setProfiles(prev => {
      const current = prev[prev.length - 1];
      if (!current || !user) return prev;

      setSwipeHistory(h => [...h, current]);
      allSwipedRef.current.add(current.id);

      if (direction === "right" || direction === "super") setLikedCount(c => c + 1);

      recordSwipe(user.id, current.id, direction).then(({ matched }) => {
        if (matched) {
          setTimeout(() => setMatchedProfile(current), 400);
        } else if (direction === "right") {
          toast.success(`You liked ${current.name}!`, { duration: 1500 });
        } else if (direction === "super") {
          toast("⭐ Super Like sent!", { description: `${current.name} will see your Super Like`, duration: 2000 });
        }
      });

      return prev.slice(0, -1);
    });
  }, [user]);

  const handleUndo = useCallback(async () => {
    if (swipeHistory.length === 0) { toast("Nothing to undo"); return; }
    const last = swipeHistory[swipeHistory.length - 1];
    setSwipeHistory(h => h.slice(0, -1));
    allSwipedRef.current.delete(last.id);
    setProfiles(prev => [...prev, last]);
    toast("Undo! Brought back " + last.name);
    if (user) {
      await supabase.from("swipes").delete().eq("swiper_id", user.id).eq("swiped_profile_id", last.id);
      await supabase.from("likes").delete().eq("from_user_id", user.id).eq("to_user_id", last.id);
      await supabase.from("passes").delete().eq("from_user_id", user.id).eq("to_user_id", last.id);
    }
  }, [swipeHistory, user]);

  const handleApplyFilters = (newFilters: DiscoveryFilters) => {
    setFilters(newFilters);
    setShowFilters(false);
    pageRef.current = 0;
    allSwipedRef.current.clear();
    loadProfiles(newFilters, 0, false);
  };

  const triggerSwipe = (direction: "left" | "right" | "super") => {
    window.dispatchEvent(new CustomEvent("spark:swipe", { detail: direction }));
  };

  const activateBoost = async () => {
    if (!user) return;
    const until = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const { error } = await supabase.from("user_profiles").update({ boosted_until: until }).eq("id", user.id);
    if (error) { toast.error("Boost could not be activated: " + error.message); return; }
    setBoostUntil(new Date(until).getTime());
    setBoostSeconds(30 * 60);
    toast.success("Profile Boost activated for 30 minutes!");
  };
  const handleRefresh = () => {
    pageRef.current = 0;
    loadProfiles(filters, 0, false);
  };

  // Send quick message to a profile
  const sendQuickMessage = async () => {
    if (!quickMsgProfile || !user || !quickMsgText.trim()) return;

    // Check if there's an existing match, otherwise create a like + check
    const { matched, matchId } = await recordSwipe(user.id, quickMsgProfile.id, "right");

    if (!matched || !matchId) {
      toast("Liked! They'll see your message when you match.", { duration: 3000 });
      setQuickMsgProfile(null);
      setQuickMsgText("");
      handleSwipe("right");
      return;
    }

    await supabase.from("messages").insert({
      match_id: matchId,
      sender_id: user.id,
      text: quickMsgText.trim(),
      read: false, message_type: "text", status: "sent",
    });

    toast.success(`Message sent to ${quickMsgProfile.name}!`);
    setQuickMsgProfile(null);
    setQuickMsgText("");
    handleSwipe("right");
  };

  const visibleProfiles = profiles.slice(-3);
  const isLoading = loadState === "loading";
  const isEmpty = loadState === "empty" && profiles.length === 0;
  const isError = loadState === "error";

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header — minimal, compact */}
      <header className="flex items-center justify-between px-4 pt-5 lg:pt-6 pb-4 bg-white shadow-sm">
        <div>
          <h1 className="text-xl font-black bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent leading-none">
            spark
          </h1>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">
            {DISCOVERY_MODE_LABELS[filters.discoveryMode]} ·{" "}
            {isLoading ? "loading..." : isError ? "error" : isEmpty ? "no results" : `${profiles.length} profiles`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {swipeHistory.length > 0 && (
            <button onClick={handleUndo} className="w-9 h-9 bg-yellow-50 border border-yellow-200 rounded-full flex items-center justify-center hover:bg-yellow-100 transition-colors" aria-label="Undo">
              <RefreshCw size={15} className="text-yellow-600" />
            </button>
          )}
          <NotificationBell onGoToMessages={onGoToMessages} />
          <button onClick={() => setShowFilters(true)} className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors" aria-label="Filters">
            <Sliders size={16} className="text-gray-600" />
          </button>
          <button onClick={handleRefresh} className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors" aria-label="Refresh">
            <RefreshCw size={16} className="text-gray-600" />
          </button>
        </div>
      </header>

      {/* Card area — full height, no chips */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 overflow-hidden">
        {isLoading && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">Finding people for you...</p>
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center text-center p-8">
            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={28} className="text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Connection Error</h3>
            <p className="text-gray-500 text-sm mb-2 max-w-xs">Could not load profiles. Please check your connection and try again.</p>
            <p className="text-red-400 text-xs mb-5 max-w-xs font-mono">{loadError}</p>
            <button onClick={handleRefresh} className="gradient-brand text-white font-semibold px-6 py-3 rounded-2xl text-sm">Retry</button>
          </div>
        )}

        {isEmpty && !isLoading && !isError && (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <div className="w-12 h-12 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin" />
            <p className="text-sm font-semibold text-gray-600">Refreshing people worldwide...</p>
            <p className="text-xs text-gray-400">We are looking for active profiles with photos.</p>
            <button onClick={handleRefresh} className="gradient-brand text-white font-semibold px-5 py-2.5 rounded-xl text-sm">Try again</button>
          </div>
        )}

        {!isLoading && !isError && profiles.length > 0 && (
          <div className="relative w-full max-w-[420px] lg:max-w-[460px]" style={{ height: "min(61dvh, 570px)", maxHeight: "570px" }}>
            {visibleProfiles.map((profile, i) => {
              const reverseIndex = visibleProfiles.length - 1 - i;
              return (
                <SwipeCard
                  key={profile.id}
                  profile={profile}
                  onSwipe={handleSwipe}
                  onTap={i === visibleProfiles.length - 1 ? () => setDetailProfile(profile) : undefined}
                  isTop={i === visibleProfiles.length - 1}
                  stackIndex={reverseIndex}
                />
              );
            })}
            {visibleProfiles.length > 0 && (
              <button type="button" onClick={() => setDetailProfile(visibleProfiles[visibleProfiles.length - 1])} aria-label="View full profile" title="View full profile" className="absolute top-3 right-3 z-[60] w-10 h-10 rounded-full bg-black/35 border border-white/40 text-white backdrop-blur-md shadow-lg flex items-center justify-center hover:bg-black/55 active:scale-95">
                <Info size={19} />
              </button>
            )}
            {loadingMore && (
              <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-50">
                <div className="bg-white/90 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-2 shadow-md">
                  <div className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-gray-500">Loading more...</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

        {!isLoading && !isError && profiles.length > 0 && (
          <div className="w-full max-w-[420px] lg:max-w-[460px] flex items-center justify-center gap-3 pt-3 pb-1">
            <button type="button" onClick={handleUndo} disabled={swipeHistory.length === 0} title={swipeHistory.length ? "Rewind last swipe" : "Swipe first to rewind"} aria-label="Rewind last swipe" className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-500 shadow-lg flex items-center justify-center transition-all hover:scale-110 active:scale-95 disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed"><RotateCcw size={21} /></button>
            <button type="button" onClick={() => triggerSwipe("left")} aria-label="Nope" className="w-14 h-14 rounded-full bg-white border-2 border-rose-200 text-rose-500 shadow-xl flex items-center justify-center transition-all hover:scale-110 active:scale-90"><X size={27} strokeWidth={2.8} /></button>
            <button type="button" onClick={() => triggerSwipe("super")} aria-label="Super Spark" className="w-12 h-12 rounded-full bg-sky-500 text-white shadow-lg shadow-sky-200 flex items-center justify-center transition-all hover:scale-110 active:scale-90"><Star size={22} fill="currentColor" /></button>
            <button type="button" onClick={() => triggerSwipe("right")} aria-label="Like" className="w-14 h-14 rounded-full bg-gradient-to-br from-emerald-400 to-pink-500 text-white shadow-xl flex items-center justify-center transition-all hover:scale-110 active:scale-90"><Heart size={27} fill="currentColor" /></button>
            <button type="button" onClick={activateBoost} aria-label="Activate 30 minute profile boost" className={boostSeconds > 0 ? "w-12 h-12 rounded-full bg-violet-600 text-white border border-violet-300 animate-pulse shadow-lg shadow-violet-300 flex items-center justify-center" : "w-12 h-12 rounded-full bg-violet-50 text-violet-600 border border-violet-200 shadow-lg flex items-center justify-center"}><Zap size={22} fill={boostSeconds > 0 ? "currentColor" : "none"} /></button>
          </div>
        )}
        {boostSeconds > 0 && <div className="mt-2 rounded-full bg-violet-50 border border-violet-200 px-4 py-2 text-center shadow-sm"><p className="text-xs font-bold text-violet-700">⚡ Boost Active · {String(Math.floor(boostSeconds / 60)).padStart(2, "0")}:{String(boostSeconds % 60).padStart(2, "0")}</p><p className="text-[10px] text-violet-500">Your profile is highlighted while the boost is active.</p></div>}

      {/* Quick Message Overlay */}
      {quickMsgProfile && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm" onClick={() => setQuickMsgProfile(null)}>
          <div className="w-full max-w-sm bg-white rounded-t-3xl p-5 pb-8 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <img src={quickMsgProfile.photos[0]} alt={quickMsgProfile.name} className="w-10 h-10 rounded-full object-cover" />
              <div>
                <p className="font-bold text-gray-900 text-sm">{quickMsgProfile.name}, {quickMsgProfile.age}</p>
                <p className="text-xs text-gray-400">Send a quick message</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-3">
              <input
                type="text"
                value={quickMsgText}
                onChange={e => setQuickMsgText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendQuickMessage()}
                placeholder={`Say hi to ${quickMsgProfile.name}...`}
                className="flex-1 bg-transparent text-sm text-gray-800 outline-none"
                autoFocus
              />
              <button
                onClick={sendQuickMessage}
                disabled={!quickMsgText.trim()}
                className="w-9 h-9 gradient-brand rounded-full flex items-center justify-center disabled:opacity-40"
              >
                <span className="text-white text-lg">→</span>
              </button>
            </div>
            <div className="flex gap-2 mt-3">
              {["Hey! 👋", "You're cute 😍", "I'd love to chat!", "What's up? 🙂"].map(t => (
                <button key={t} onClick={() => setQuickMsgText(t)} className="text-xs bg-purple-50 text-purple-700 px-3 py-1.5 rounded-full font-medium whitespace-nowrap hover:bg-purple-100 transition-colors">
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {matchedProfile && (
        <MatchModal myPhoto={myPhoto} matchProfile={matchedProfile} onClose={() => setMatchedProfile(null)} onMessage={() => { setMatchedProfile(null); onGoToMessages(); }} />
      )}

      {showFilters && (
        <FilterSheet filters={filters} onApply={handleApplyFilters} onClose={() => setShowFilters(false)} />
      )}

      {detailProfile && (
        <ProfileDetailSheet
          profile={detailProfile}
          onClose={() => setDetailProfile(null)}
          onLike={() => { handleSwipe("right"); setDetailProfile(null); }}
          onPass={() => { handleSwipe("left"); setDetailProfile(null); }}
          onSuperLike={() => { handleSwipe("super"); setDetailProfile(null); }}
        />
      )}
    </div>
  );
}
