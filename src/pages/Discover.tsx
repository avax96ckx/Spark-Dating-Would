import { useState, useCallback, useEffect, useRef } from "react";
import { Sliders, Globe, RefreshCw, AlertCircle } from "lucide-react";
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

function ensurePhoto(profile: Profile, index: number): Profile {
  if (!profile.photos || profile.photos.length === 0) {
    return { ...profile, photos: [PLACEHOLDER_PHOTOS[index % PLACEHOLDER_PHOTOS.length]] };
  }
  return profile;
}

interface DiscoverProps {
  onGoToMessages: () => void;
}

const DEFAULT_FILTERS: DiscoveryFilters = {
  ageMin: 18,
  ageMax: 99,
  distance: 10000,
  country: "",
  discoveryMode: "worldwide",
  gender: "everyone",
  relationshipGoal: "",
  verifiedOnly: false,
  language: "",
};

const DISCOVERY_MODE_LABELS: Record<string, string> = {
  nearby: "Nearby",
  country: "My Country",
  africa: "Africa",
  worldwide: "Worldwide",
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
  const [page, setPage] = useState(0);
  const [likedCount, setLikedCount] = useState(0);
  const [swipeHistory, setSwipeHistory] = useState<Profile[]>([]);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  const loadingRef = useRef(false);
  const initialLoadDone = useRef(false);

  // Load own photo
  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_profiles")
      .select("photos, avatar_url")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.photos?.[0]) setMyPhoto(data.photos[0]);
        else if (data?.avatar_url) setMyPhoto(data.avatar_url);
      });
  }, [user]);

  const loadProfiles = useCallback(
    async (newFilters: DiscoveryFilters, newPage = 0) => {
      if (!user || loadingRef.current) return;
      loadingRef.current = true;

      if (newPage === 0) {
        setLoadState("loading");
        setLoadError("");
      } else {
        setLoadingMore(true);
      }

      console.log("[Discover] Loading profiles. userId:", user.id, "page:", newPage, "filters:", JSON.stringify(newFilters));

      const result = await fetchDiscoveryProfilesSafe(user.id, newFilters, newPage);

      if (result.status === "error") {
        console.error("[Discover] Discovery error:", result.message);
        setLoadError(result.message);
        setLoadState("error");
        loadingRef.current = false;
        setLoadingMore(false);
        return;
      }

      if (result.status === "empty") {
        if (newPage === 0) {
          console.log("[Discover] No profiles found for these filters");
          setProfiles([]);
          setLoadState("empty");
        } else {
          // No more pages — stay with what we have
          setLoadState(profiles.length > 0 ? "success" : "empty");
        }
        loadingRef.current = false;
        setLoadingMore(false);
        return;
      }

      // success
      const withPhotos = result.profiles.map((p, i) => ensurePhoto(p, newPage * 15 + i));
      console.log("[Discover] Loaded", withPhotos.length, "profiles for page", newPage);

      if (newPage === 0) {
        setProfiles(withPhotos);
      } else {
        setProfiles((prev) => [...prev, ...withPhotos]);
      }
      setPage(newPage);
      setLoadState("success");
      loadingRef.current = false;
      setLoadingMore(false);
    },
    [user, profiles.length]
  );

  // Initial load — only once when user is available
  useEffect(() => {
    if (!user || initialLoadDone.current) return;
    initialLoadDone.current = true;
    loadProfiles(DEFAULT_FILTERS, 0);
  }, [user, loadProfiles]);

  // Auto-load more when queue is low (only when there are profiles and not erroring)
  useEffect(() => {
    if (
      loadState === "success" &&
      profiles.length <= 2 &&
      !loadingMore &&
      user
    ) {
      console.log("[Discover] Auto-loading more profiles, queue low");
      loadProfiles(filters, page + 1);
    }
  }, [profiles.length, loadState, loadingMore, user, loadProfiles, filters, page]);

  const handleSwipe = useCallback(
    async (direction: "left" | "right" | "super") => {
      setProfiles((prev) => {
        const current = prev[prev.length - 1];
        if (!current || !user) return prev;
        setSwipeHistory((h) => [...h, current]);
        if (direction === "right" || direction === "super") setLikedCount((c) => c + 1);

        recordSwipe(user.id, current.id, direction).then(({ matched }) => {
          if (matched) {
            setTimeout(() => setMatchedProfile(current), 400);
          } else if (direction === "right") {
            toast.success(`You liked ${current.name}!`, { duration: 1800 });
          } else if (direction === "super") {
            toast("⭐ Super Like sent!", {
              description: `${current.name} will see your Super Like`,
              duration: 2500,
            });
          }
        });
        return prev.slice(0, -1);
      });
    },
    [user]
  );

  const handleUndo = useCallback(async () => {
    if (swipeHistory.length === 0) {
      toast("Nothing to undo");
      return;
    }
    const last = swipeHistory[swipeHistory.length - 1];
    setSwipeHistory((h) => h.slice(0, -1));
    setProfiles((prev) => [...prev, last]);
    toast("Undo! Brought back " + last.name);
    if (user) {
      await supabase
        .from("swipes")
        .delete()
        .eq("swiper_id", user.id)
        .eq("swiped_profile_id", last.id);
      await supabase
        .from("likes")
        .delete()
        .eq("from_user_id", user.id)
        .eq("to_user_id", last.id);
      await supabase
        .from("passes")
        .delete()
        .eq("from_user_id", user.id)
        .eq("to_user_id", last.id);
    }
  }, [swipeHistory, user]);

  const handleApplyFilters = (newFilters: DiscoveryFilters) => {
    setFilters(newFilters);
    setShowFilters(false);
    setPage(0);
    loadProfiles(newFilters, 0);
  };

  const handleRefresh = () => {
    setPage(0);
    loadProfiles(filters, 0);
  };

  const visibleProfiles = profiles.slice(-3);
  const isLoading = loadState === "loading";
  const isEmpty = loadState === "empty" && profiles.length === 0;
  const isError = loadState === "error";

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Header */}
      <header className="flex items-center justify-between px-5 pt-12 pb-4 bg-white shadow-sm">
        <div>
          <h1 className="text-2xl font-black bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
            spark
          </h1>
          <p className="text-xs text-gray-400 font-medium flex items-center gap-1">
            <Globe size={11} className="text-purple-400" />
            {DISCOVERY_MODE_LABELS[filters.discoveryMode]} ·{" "}
            {isLoading
              ? "loading..."
              : isError
              ? "error"
              : `${profiles.length} profiles`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {swipeHistory.length > 0 && (
            <button
              onClick={handleUndo}
              className="w-10 h-10 bg-yellow-50 border border-yellow-200 rounded-full flex items-center justify-center hover:bg-yellow-100 transition-colors"
              aria-label="Undo last swipe"
            >
              <RefreshCw size={16} className="text-yellow-600" />
            </button>
          )}
          <NotificationBell onGoToMessages={onGoToMessages} />
          <button
            onClick={() => setShowFilters(true)}
            className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            aria-label="Filters"
          >
            <Sliders size={18} className="text-gray-600" />
          </button>
          <button
            onClick={handleRefresh}
            className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
            aria-label="Refresh"
          >
            <RefreshCw size={18} className="text-gray-600" />
          </button>
        </div>
      </header>

      {/* Discovery mode chips */}
      <div className="flex gap-2 px-5 pt-3 pb-1 overflow-x-auto no-scrollbar">
        {(["nearby", "country", "africa", "worldwide"] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => {
              const newFilters = { ...filters, discoveryMode: mode };
              setFilters(newFilters);
              handleApplyFilters(newFilters);
            }}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filters.discoveryMode === mode
                ? "gradient-brand text-white shadow-sm"
                : "bg-white text-gray-500 border border-gray-200"
            }`}
          >
            {mode === "nearby"
              ? "📍 Nearby"
              : mode === "country"
              ? "🏠 My Country"
              : mode === "africa"
              ? "🌍 Africa"
              : "🌐 Worldwide"}
          </button>
        ))}
      </div>

      {/* Card area */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 py-2">
        {/* LOADING STATE */}
        {isLoading && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">Finding people for you...</p>
          </div>
        )}

        {/* ERROR STATE — show real error, not "no users" */}
        {isError && (
          <div className="flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-4">
              <AlertCircle size={32} className="text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Connection Error</h3>
            <p className="text-gray-500 text-sm mb-2 max-w-xs">
              Could not load profiles. Please check your connection and try again.
            </p>
            <p className="text-red-400 text-xs mb-6 max-w-xs font-mono">{loadError}</p>
            <button
              onClick={handleRefresh}
              className="gradient-brand text-white font-semibold px-6 py-3 rounded-2xl shadow-md hover:opacity-90 transition-opacity text-sm"
            >
              Retry
            </button>
          </div>
        )}

        {/* EMPTY STATE — only shown when query succeeded with 0 results */}
        {isEmpty && !isLoading && !isError && (
          <div className="flex flex-col items-center justify-center text-center p-8">
            <div className="w-24 h-24 gradient-brand rounded-full flex items-center justify-center mb-6 shadow-xl">
              <span className="text-4xl">🔥</span>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">You're all caught up!</h3>
            <p className="text-gray-500 text-sm mb-4">
              No profiles found in {DISCOVERY_MODE_LABELS[filters.discoveryMode]} mode with current filters.
            </p>
            <p className="text-gray-400 text-xs mb-6">
              Try Worldwide mode or adjust your filters to see more people.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() =>
                  handleApplyFilters({ ...DEFAULT_FILTERS, discoveryMode: "worldwide" })
                }
                className="gradient-brand text-white font-semibold px-6 py-3 rounded-2xl shadow-md hover:opacity-90 transition-opacity text-sm"
              >
                🌐 Worldwide
              </button>
              <button
                onClick={handleRefresh}
                className="bg-gray-100 text-gray-700 font-semibold px-5 py-3 rounded-2xl text-sm hover:bg-gray-200 transition-colors"
              >
                Refresh
              </button>
            </div>
          </div>
        )}

        {/* PROFILES — shown when we have profiles (success state) */}
        {!isLoading && !isError && profiles.length > 0 && (
          <div
            className="relative w-full max-w-sm"
            style={{ height: "460px" }}
          >
            {visibleProfiles.map((profile, i) => {
              const reverseIndex = visibleProfiles.length - 1 - i;
              return (
                <SwipeCard
                  key={profile.id}
                  profile={profile}
                  onSwipe={handleSwipe}
                  onTap={
                    i === visibleProfiles.length - 1
                      ? () => setDetailProfile(profile)
                      : undefined
                  }
                  isTop={i === visibleProfiles.length - 1}
                  stackIndex={reverseIndex}
                />
              );
            })}
            {loadingMore && (
              <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50">
                <div className="bg-white/90 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-2 shadow-md">
                  <div className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-gray-500">Loading more...</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Stats bar */}
        {!isEmpty && !isLoading && !isError && profiles.length > 0 && (
          <div className="flex items-center gap-6 mt-4">
            <div className="text-center">
              <p className="text-lg font-bold text-purple-600">{likedCount}</p>
              <p className="text-xs text-gray-400">Liked</p>
            </div>
            <div className="w-px h-8 bg-gray-200" />
            <div className="text-center">
              <p className="text-lg font-bold text-pink-500">{profiles.length}</p>
              <p className="text-xs text-gray-400">Remaining</p>
            </div>
            <div className="w-px h-8 bg-gray-200" />
            <div className="text-center">
              <p className="text-lg font-bold text-green-500">{swipeHistory.length}</p>
              <p className="text-xs text-gray-400">Seen</p>
            </div>
          </div>
        )}
      </div>

      {/* Match Modal */}
      {matchedProfile && (
        <MatchModal
          myPhoto={myPhoto}
          matchProfile={matchedProfile}
          onClose={() => setMatchedProfile(null)}
          onMessage={() => {
            setMatchedProfile(null);
            onGoToMessages();
          }}
        />
      )}

      {/* Filter Sheet */}
      {showFilters && (
        <FilterSheet
          filters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Profile Detail Bottom Sheet */}
      {detailProfile && (
        <ProfileDetailSheet
          profile={detailProfile}
          onClose={() => setDetailProfile(null)}
          onLike={() => {
            handleSwipe("right");
            setDetailProfile(null);
          }}
          onPass={() => {
            handleSwipe("left");
            setDetailProfile(null);
          }}
          onSuperLike={() => {
            handleSwipe("super");
            setDetailProfile(null);
          }}
        />
      )}
    </div>
  );
}
