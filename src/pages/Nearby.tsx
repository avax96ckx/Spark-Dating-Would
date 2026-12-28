
import { useState, useEffect, useCallback } from "react";
import { MapPin, Heart, BadgeCheck, Globe, Filter, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDiscoveryProfilesSafe, recordSwipe } from "@/lib/discovery";
import type { Profile, DiscoveryFilters } from "@/types";
import ProfileDetailSheet from "@/components/features/ProfileDetailSheet";
import { COUNTRIES } from "@/constants/countries";
import { toast } from "sonner";

function getPhoto(p: Profile): string {
  return (p.photos || []).find(photo => typeof photo === "string" && photo.trim().length > 0) || "";
}

const MODES = [
  { value: "worldwide", label: "🌐 Global" },
  { value: "africa", label: "🌍 Africa" },
  { value: "country", label: "🏠 Country" },
  { value: "nearby", label: "📍 Local" },
] as const;

export default function Nearby() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<DiscoveryFilters["discoveryMode"]>("worldwide");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [detailProfile, setDetailProfile] = useState<Profile | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const loadProfiles = useCallback(async (m: typeof mode, country: string, p: number, append = false) => {
    if (!user) return;
    if (!append) setLoading(true);

    const filters: DiscoveryFilters = {
      ageMin: 18, ageMax: 99, distance: 10000,
      country, discoveryMode: m, gender: "everyone",
      relationshipGoal: "", verifiedOnly: false,
    };

    const result = await fetchDiscoveryProfilesSafe(user.id, filters, p, 24);

    if (result.status === "success") {
      const withPhotos = result.profiles.filter(pr => pr.photos?.some(photo => !!photo));
      if (append) {
        setProfiles(prev => {
          const seen = new Set(prev.map(profile => profile.id));
          return [...prev, ...withPhotos.filter(profile => !seen.has(profile.id))];
        });
      } else {
        setProfiles(withPhotos);
      }
      setHasMore(true);
    } else if (result.status === "empty") {
      // End of this page: recycle the worldwide deck from page zero instead of ending the grid.
      const recycled = await fetchDiscoveryProfilesSafe(user.id, {
        ageMin: 18, ageMax: 99, distance: 10000, country: "", discoveryMode: "worldwide",
        gender: "everyone", relationshipGoal: "", verifiedOnly: false,
      }, 0, 24);
      if (recycled.status === "success" && recycled.profiles.length) {
        const withPhotos = recycled.profiles.filter(pr => pr.photos?.some(photo => !!photo));
        setProfiles(withPhotos);
        setPage(0);
        setHasMore(true);
        toast("🔄 Refreshing people worldwide...", { duration: 1600 });
      } else {
        // Keep the existing grid and allow another worldwide fetch.
        setHasMore(true);
      }
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    setPage(0);
    // The previous comment "// eslint-disable-line react-hooks/exhaustive-deps" indicates
    // that the dependency array was intentionally incomplete.
    // The error message "Definition for rule 'react-hooks/exhaustive-deps' was not found"
    // suggests an ESLint configuration issue, not a syntax error.
    // To fix the immediate "syntax" error which is a linter rule not found,
    // we remove the comment as it's likely causing issues if the rule is not defined.
    // If the linter rule *were* defined and we still wanted to disable it,
    // the comment format would be correct, but the problem description implies
    // it's being treated as a syntax error related to the comment itself
    // or how the linter is parsing the line due to an undefined rule.
    // By removing the comment, we resolve the mentioned "Definition for rule ... was not found"
    // without changing the core logic.
    loadProfiles(mode, selectedCountry, 0, false);
  }, [mode, selectedCountry, user, loadProfiles]);

  useEffect(() => {
    if (!user || loading || profiles.length > 0) return;
    const timer = window.setTimeout(() => {
      setPage(0);
      loadProfiles("worldwide", "", 0, false);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [user, loading, profiles.length, loadProfiles]);

  const handleLike = async (profile: Profile) => {
    if (!user) return;
    const newLiked = new Set(liked);
    if (newLiked.has(profile.id)) {
      newLiked.delete(profile.id);
      setLiked(newLiked);
    } else {
      newLiked.add(profile.id);
      setLiked(newLiked);
      const { matched } = await recordSwipe(user.id, profile.id, "right");
      if (matched) toast.success(`🎉 Matched with ${profile.name}!`, { duration: 3000 });
      else toast.success(`Liked ${profile.name}!`, { duration: 1500 });
    }
  };

  const handleLoadMore = () => {
    const newPage = page + 1;
    setPage(newPage);
    loadProfiles(mode, selectedCountry, newPage, true);
  };

  const countryObj = COUNTRIES.find(c => c.code === selectedCountry);

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="px-5 pt-5 lg:pt-6 pb-3 bg-white shadow-sm flex-shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <Globe size={20} className="text-purple-600" />
              Explore
            </h1>
            <p className="text-xs text-gray-400">
              {loading ? "Loading..." : `${profiles.length} profiles`}
              {countryObj ? ` · ${countryObj.flag} ${countryObj.name}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => { setPage(0); loadProfiles(mode, selectedCountry, 0, false); }} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors">
              <RefreshCw size={16} className="text-gray-500" />
            </button>
            <button onClick={() => setShowFilter(!showFilter)} className="flex items-center gap-1.5 px-3 py-2 bg-purple-50 text-purple-700 rounded-xl text-xs font-medium hover:bg-purple-100 transition-colors">
              <Filter size={13} /> Filter
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {MODES.map(m => (
            <button key={m.value} onClick={() => setMode(m.value)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${mode === m.value ? "gradient-brand text-white shadow-sm" : "bg-white text-gray-500 border border-gray-200"}`}>
              {m.label}
            </button>
          ))}
        </div>

        {showFilter && (
          <div className="mt-3 bg-gray-50 rounded-2xl p-3 border border-gray-100">
            <p className="text-xs text-gray-500 font-medium mb-2">Filter by Country</p>
            <select value={selectedCountry} onChange={e => setSelectedCountry(e.target.value)} className="w-full px-3 py-2 bg-white rounded-xl text-sm text-gray-700 outline-none border border-gray-200">
              <option value="">All Countries</option>
              {Object.entries(COUNTRIES.reduce<Record<string, typeof COUNTRIES>>((acc, c) => { if (!acc[c.region]) acc[c.region] = []; acc[c.region].push(c); return acc; }, {})).map(([region, countries]) => (
                <optgroup key={region} label={region}>
                  {countries.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 no-scrollbar pb-20">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 animate-pulse">
                <div className="h-52 lg:h-60 bg-gray-100" />
                <div className="p-3"><div className="h-3 bg-gray-100 rounded w-2/3 mb-2" /><div className="h-2.5 bg-gray-100 rounded w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center gap-3">
            <div className="w-12 h-12 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin" />
            <p className="text-gray-600 text-sm font-semibold">Refreshing people worldwide...</p>
            <p className="text-gray-400 text-xs">Searching for active profiles with photos.</p>
            <button onClick={() => { setMode("worldwide"); setSelectedCountry(""); setPage(0); }} className="gradient-brand text-white px-5 py-2.5 rounded-xl text-sm font-semibold">Refresh people</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {profiles.map((profile, idx) => (
                <div key={profile.id} className="relative bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 group">
                  {/* Tap on photo to open profile detail */}
                  <button className="w-full text-left" onClick={() => setDetailProfile(profile)}>
                    <div className="relative h-44">
                      {getPhoto(profile) ? (
                        <img
                          src={getPhoto(profile)}
                          alt={profile.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={e => {
                            const image = e.currentTarget;
                            image.style.display = "none";
                            toast.error(`Picha ya ${profile.name} haipatikani. Angalia picha kwenye profile yake.`, { id: `photo-${profile.id}` });
                          }}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-500 text-3xl font-bold">
                          {(profile.name || "?").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="gradient-card-overlay absolute inset-0" />
                      {profile.country && (
                        <div className="absolute top-2 left-2 bg-black/40 backdrop-blur-sm rounded-full px-1.5 py-0.5">
                          <span className="text-xs">{COUNTRIES.find(c => c.code === profile.country)?.flag}</span>
                        </div>
                      )}
                      {profile.isOnline && <span className="absolute bottom-12 left-2 w-2.5 h-2.5 bg-green-400 rounded-full border border-white shadow" />}
                      <div className="absolute bottom-0 left-0 right-0 p-3">
                        <div className="flex items-center gap-1 mb-0.5">
                          <span className="text-white font-bold text-sm">{profile.name}, {profile.age}</span>
                          {profile.verified && <BadgeCheck size={12} className="text-blue-400" />}
                        </div>
                        {profile.city ? (
                          <div className="flex items-center gap-1"><MapPin size={9} className="text-white/70" /><span className="text-white/70 text-xs">{profile.city}</span></div>
                        ) : profile.country ? (
                          <span className="text-white/70 text-xs">{COUNTRIES.find(c => c.code === profile.country)?.name}</span>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  {/* Like button — separate from photo tap */}
                  <button
                    onClick={e => { e.stopPropagation(); handleLike(profile); }}
                    className="absolute top-2 right-2 w-9 h-9 bg-white/90 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform active:scale-95 z-10"
                    aria-label="Like"
                  >
                    <Heart size={15} className={`transition-colors ${liked.has(profile.id) ? "text-pink-500 fill-pink-500" : "text-gray-400"}`} />
                  </button>

                  <div className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {profile.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="bg-purple-50 text-purple-700 text-[10px] font-medium px-2 py-0.5 rounded-full">{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center mt-4">
                <button onClick={handleLoadMore} className="gradient-brand text-white text-sm font-semibold px-6 py-3 rounded-2xl shadow-md hover:opacity-90 transition-opacity">
                  Load more
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {detailProfile && (
        <ProfileDetailSheet
          profile={detailProfile}
          onClose={() => setDetailProfile(null)}
          onLike={async () => { await handleLike(detailProfile); setDetailProfile(null); }}
          onPass={() => setDetailProfile(null)}
          onSuperLike={async () => {
            if (user) {
              await recordSwipe(user.id, detailProfile.id, "super");
              toast("⭐ Super Like sent!");
            }
            setDetailProfile(null);
          }}
        />
      )}
    </div>
  );
}
