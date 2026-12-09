
import { useState, useRef, useEffect } from "react";
import { X, Heart, Star, BadgeCheck, Globe, Languages, Target, Briefcase, ChevronLeft, ChevronRight, Flag, Ban } from "lucide-react";
import type { Profile } from "@/types";
import { COUNTRIES } from "@/constants/countries";
import ReportModal from "@/components/features/ReportModal";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface ProfileDetailSheetProps {
  profile: Profile;
  onClose: () => void;
  onLike: () => void;
  onPass: () => void;
  onSuperLike: () => void;
}

export default function ProfileDetailSheet({ profile, onClose, onLike, onPass, onSuperLike }: ProfileDetailSheetProps) {
  const { user } = useAuth();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [blocking, setBlocking] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const dragging = useRef(false);

  const countryObj = COUNTRIES.find((c) => c.code === profile.country);

  const handleBlock = async () => {
    if (!user) {
      toast.error("Please sign in again to block this profile.");
      return;
    }
    if (profile.id === user.id || blocking) return;
    const confirmed = window.confirm(`Block ${profile.name}? You will no longer see each other's profiles.`);
    if (!confirmed) return;

    setBlocking(true);
    const { error } = await supabase.from("blocks").upsert(
      { blocker_id: user.id, blocked_id: profile.id },
      { onConflict: "blocker_id,blocked_id" }
    );
    setBlocking(false);

    if (error) {
      toast.error("Could not block this profile. Please try again.");
      return;
    }

    toast.success(`${profile.name} has been blocked.`);
    onClose();
  };

  // Swipe down to dismiss
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const onTouchStart = (e: TouchEvent) => { startY.current = e.touches[0].clientY; dragging.current = true; };
    const onTouchMove = (e: TouchEvent) => {
      if (!dragging.current) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
    };
    const onTouchEnd = (e: TouchEvent) => {
      dragging.current = false;
      const dy = e.changedTouches[0].clientY - startY.current;
      if (dy > 100) { onClose(); } else { sheet.style.transform = ""; }
    };
    sheet.addEventListener("touchstart", onTouchStart, { passive: true });
    sheet.addEventListener("touchmove", onTouchMove, { passive: true });
    sheet.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      sheet.removeEventListener("touchstart", onTouchStart);
      sheet.removeEventListener("touchmove", onTouchMove);
      sheet.removeEventListener("touchend", onTouchEnd);
    };
  }, [onClose]);

  const photos = profile.photos.length > 0 ? profile.photos : [
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80"
  ];

  return (
    <div className="fixed inset-0 z-[100] flex flex-col" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Sheet */}
      <div
        ref={sheetRef}
        className="relative mt-auto bg-white rounded-t-3xl overflow-hidden flex flex-col"
        style={{ maxHeight: "92vh", transition: "transform 0.2s ease" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center"
        >
          <X size={18} className="text-white" />
        </button>

        {/* Photo gallery */}
        <div className="relative h-72 bg-gray-100 flex-shrink-0">
          <img
            src={photos[photoIndex]}
            alt={profile.name}
            className="w-full h-full object-cover"
          />
          {/* Photo nav dots */}
          {photos.length > 1 && (
            <div className="absolute top-3 left-0 right-0 flex justify-center gap-1 pointer-events-none">
              {photos.map((_, i) => (
                <div
                  key={i}
                  className={`h-1 rounded-full transition-all ${i === photoIndex ? "bg-white w-6" : "bg-white/50 w-3"}`}
                />
              ))}
            </div>
          )}
          {/* Prev/Next */}
          {photos.length > 1 && (
            <>
              <button
                onClick={() => setPhotoIndex((i) => (i - 1 + photos.length) % photos.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/30 rounded-full flex items-center justify-center"
              >
                <ChevronLeft size={20} className="text-white" />
              </button>
              <button
                onClick={() => setPhotoIndex((i) => (i + 1) % photos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-black/30 rounded-full flex items-center justify-center"
              >
                <ChevronRight size={20} className="text-white" />
              </button>
            </>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
          {/* Name overlay */}
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-2">
              <h2 className="text-white text-2xl font-black">{profile.name}, {profile.age}</h2>
              {profile.verified && <BadgeCheck size={20} className="text-blue-400" />}
            </div>
            <div className="flex items-center gap-2 mt-1">
              {profile.isOnline ? (
                <><span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /><span className="text-green-300 text-sm">Online now</span></>
              ) : (
                <span className="text-white/70 text-sm">{profile.lastSeen}</span>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4">
          {/* Country + Compatibility */}
          <div className="flex flex-wrap gap-2">
            {countryObj && (
              <span className="flex items-center gap-1.5 bg-purple-50 text-purple-700 text-sm font-medium px-3 py-1.5 rounded-full">
                <Globe size={13} />{countryObj.flag} {countryObj.name}
              </span>
            )}
            {profile.city && (
              <span className="bg-gray-50 text-gray-600 text-sm px-3 py-1.5 rounded-full">{profile.city}</span>
            )}
            {profile.compatibilityScore !== undefined && profile.compatibilityScore > 0 && (
              <span className="flex items-center gap-1 bg-pink-50 text-pink-700 text-sm font-bold px-3 py-1.5 rounded-full">
                ⚡ {profile.compatibilityScore}% match
              </span>
            )}
          </div>

          {/* Common interests */}
          {profile.commonInterests && profile.commonInterests.length > 0 && (
            <div className="bg-purple-50 rounded-2xl px-4 py-3 flex items-center gap-2">
              <Heart size={15} className="text-pink-500 flex-shrink-0" />
              <p className="text-sm text-purple-700 font-medium">
                <span className="font-black">{profile.commonInterests.length}</span> interests in common
                <span className="text-purple-500 font-normal"> — {profile.commonInterests.slice(0, 3).join(", ")}{profile.commonInterests.length > 3 ? ` +${profile.commonInterests.length - 3}` : ""}</span>
              </p>
            </div>
          )}

          {/* Bio */}
          {profile.bio && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">About</p>
              <p className="text-sm text-gray-700 leading-relaxed">{profile.bio}</p>
            </div>
          )}

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            {profile.relationshipGoal && (
              <div className="bg-pink-50 rounded-2xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Target size={13} className="text-pink-500" />
                  <span className="text-xs text-pink-400 font-semibold">Looking for</span>
                </div>
                <p className="text-sm text-gray-800 font-medium leading-tight">{profile.relationshipGoal}</p>
              </div>
            )}
            {profile.occupation && (
              <div className="bg-blue-50 rounded-2xl p-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Briefcase size={13} className="text-blue-400" />
                  <span className="text-xs text-blue-400 font-semibold">Occupation</span>
                </div>
                <p className="text-sm text-gray-800 font-medium leading-tight">{profile.occupation}</p>
              </div>
            )}
          </div>

          {/* Languages */}
          {profile.languages && profile.languages.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Languages size={14} className="text-blue-500" />
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Languages</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.languages.map((l) => (
                  <span key={l} className="bg-blue-50 text-blue-600 text-xs font-medium px-3 py-1.5 rounded-full">{l}</span>
                ))}
              </div>
            </div>
          )}

          {/* Interests */}
          {profile.interests && profile.interests.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Interests</p>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((tag) => (
                  <span key={tag} className="bg-gray-100 text-gray-700 text-xs font-medium px-3 py-1.5 rounded-full">{tag}</span>
                ))}
              </div>
            </div>
          )}

          {/* Safety actions */}
          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button
              onClick={() => setShowReport(true)}
              className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              <Flag size={13} /> Report
            </button>
            <button onClick={handleBlock} disabled={blocking} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50">
              <Ban size={13} /> {blocking ? "Blocking..." : "Block"}
            </button>
          </div>
        </div>

        {/* Action buttons */}
        <div className="px-5 py-4 pb-8 border-t border-gray-100 flex items-center justify-center gap-5">
          <button
            onClick={() => { onPass(); onClose(); }}
            className="w-14 h-14 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform active:scale-95"
          >
            <X size={24} className="text-red-400" strokeWidth={2.5} />
          </button>
          <button
            onClick={() => { onSuperLike(); onClose(); }}
            className="w-12 h-12 gradient-brand rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform active:scale-95"
          >
            <Star size={20} className="text-white" strokeWidth={2.5} />
          </button>
          <button
            onClick={() => { onLike(); onClose(); }}
            className="w-14 h-14 bg-white border-2 border-pink-200 rounded-full flex items-center justify-center shadow-md hover:scale-110 transition-transform active:scale-95"
          >
            <Heart size={24} className="text-pink-500 fill-pink-500" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {showReport && (
        <ReportModal
          reportedUserId={profile.id}
          reportedName={profile.name}
          onClose={() => setShowReport(false)}
        />
      )}
    </div>
  );
}
