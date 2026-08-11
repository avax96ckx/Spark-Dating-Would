
import { useState, useRef, useCallback, useEffect } from "react";
import { Heart, X, Star, ChevronLeft, ChevronRight, BadgeCheck } from "lucide-react";
import type { Profile } from "@/types";
import { COUNTRIES } from "@/constants/countries";

interface SwipeCardProps {
  profile: Profile;
  onSwipe: (direction: "left" | "right" | "super") => void;
  onTap?: () => void;
  isTop: boolean;
  stackIndex: number;
}

export default function SwipeCard({ profile, onSwipe, onTap, isTop, stackIndex }: SwipeCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [swipeAnim, setSwipeAnim] = useState<"left" | "right" | null>(null);

  // Drag state
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const dragStartTime = useRef(0);
  const lastDragX = useRef(0);
  const lastDragTime = useRef(0);
  const isDragRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleSwipe = useCallback((dir: "left" | "right" | "super") => {
    if (!isTop) return;
    if (dir !== "super") setSwipeAnim(dir);
    setTimeout(() => {
      onSwipe(dir);
      setSwipeAnim(null);
      setDragX(0);
      setDragY(0);
    }, 320);
  }, [isTop, onSwipe]);

  // Listen to keyboard swipe events
  useEffect(() => {
    if (!isTop) return;
    const handler = (e: Event) => {
      const dir = (e as CustomEvent<string>).detail as "left" | "right" | "super";
      handleSwipe(dir);
    };
    window.addEventListener("spark:swipe", handler);
    return () => window.removeEventListener("spark:swipe", handler);
  }, [isTop, handleSwipe]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!isTop) return;
    isDragRef.current = false;
    dragStartX.current = e.clientX;
    dragStartY.current = e.clientY;
    dragStartTime.current = Date.now();
    lastDragX.current = e.clientX;
    lastDragTime.current = Date.now();
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !isTop) return;
    const dx = e.clientX - dragStartX.current;
    const dy = e.clientY - dragStartY.current;
    if (Math.abs(dx) > 6) isDragRef.current = true;

    // Track velocity
    lastDragX.current = e.clientX;
    lastDragTime.current = Date.now();

    setDragX(dx);
    setDragY(dy * 0.12);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging || !isTop) return;
    setDragging(false);

    const wasDrag = isDragRef.current;

    // Velocity-based fling detection
    const dt = Date.now() - dragStartTime.current;
    const velocity = dragX / dt; // px/ms

    const THRESHOLD = 90;
    const VELOCITY_THRESHOLD = 0.4; // px/ms

    if (dragX > THRESHOLD || velocity > VELOCITY_THRESHOLD) {
      handleSwipe("right");
    } else if (dragX < -THRESHOLD || velocity < -VELOCITY_THRESHOLD) {
      handleSwipe("left");
    } else {
      // Snap back
      setDragX(0);
      setDragY(0);
    }

    if (!wasDrag) {
      // It was a tap — check if it's a photo nav or open detail
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) {
        const relX = e.clientX - rect.left;
        const w = rect.width;
        if (relX < w * 0.25) {
          setPhotoIndex((i) => (i - 1 + profile.photos.length) % profile.photos.length);
        } else if (relX > w * 0.75) {
          setPhotoIndex((i) => (i + 1) % profile.photos.length);
        } else {
          // Center tap → open profile detail
          onTap?.();
        }
      }
    }
  };

  useEffect(() => {
    if (!swipeAnim) {
      setDragX(0);
      setDragY(0);
    }
  }, [swipeAnim]);

  const scaleDown = 1 - stackIndex * 0.04;
  const translateY = stackIndex * 12;
  const rotation = dragging ? dragX * 0.07 : 0;

  // Glow colors based on drag direction
  const likeProgress = Math.min(1, Math.max(0, (dragX - 40) / 80));
  const nopeProgress = Math.min(1, Math.max(0, (-dragX - 40) / 80));
  const glowColor = likeProgress > 0
    ? `rgba(34,197,94,${likeProgress * 0.6})`
    : nopeProgress > 0
    ? `rgba(239,68,68,${nopeProgress * 0.6})`
    : "transparent";

  const photos = profile.photos.length > 0 ? profile.photos : [];

  return (
    <div
      ref={cardRef}
      className={`absolute inset-0 rounded-3xl overflow-hidden select-none
        ${swipeAnim === "left" ? "animate-swipe-left" : ""}
        ${swipeAnim === "right" ? "animate-swipe-right" : ""}
        ${!isTop ? "pointer-events-none" : "cursor-pointer"}
      `}
      style={{
        transform: isTop && !swipeAnim
          ? `translateX(${dragX}px) translateY(${dragY}px) rotate(${rotation}deg)`
          : isTop ? undefined
          : `scale(${scaleDown}) translateY(${translateY}px)`,
        zIndex: 10 - stackIndex,
        transition: dragging || swipeAnim ? undefined : "transform 0.35s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s ease",
        touchAction: "none",
        boxShadow: dragging && (likeProgress > 0 || nopeProgress > 0)
          ? `0 0 40px ${glowColor}, 0 8px 32px rgba(0,0,0,0.18)`
          : "0 8px 32px rgba(0,0,0,0.15)",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* Photo */}
      {photos.length > 0 ? (
        <img src={photos[photoIndex]} alt={profile.name} className="w-full h-full object-cover" draggable={false} />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-purple-200 to-pink-200 flex items-center justify-center">
          <span className="text-6xl opacity-50">👤</span>
        </div>
      )}

      {/* Photo dots */}
      {photos.length > 1 && (
        <div className="absolute top-3 left-0 right-0 flex justify-center gap-1 z-20 pointer-events-none">
          {photos.map((_, i) => (
            <div key={i} className={`h-1 rounded-full transition-all ${i === photoIndex ? "bg-white w-6" : "bg-white/50 w-3"}`} />
          ))}
        </div>
      )}

      {/* Photo nav hints (desktop) */}
      {photos.length > 1 && isTop && (
        <>
          <div className="hidden md:flex absolute left-0 top-0 w-1/4 h-full items-center justify-start pl-2 z-10 opacity-0 hover:opacity-100 transition-opacity">
            <ChevronLeft className="text-white drop-shadow-lg" size={28} />
          </div>
          <div className="hidden md:flex absolute right-0 top-0 w-1/4 h-full items-center justify-end pr-2 z-10 opacity-0 hover:opacity-100 transition-opacity">
            <ChevronRight className="text-white drop-shadow-lg" size={28} />
          </div>
        </>
      )}

      {/* LIKE / NOPE overlays */}
      {likeProgress > 0.05 && (
        <div
          className="absolute inset-0 flex items-start justify-start p-6 z-30 pointer-events-none"
          style={{ opacity: likeProgress }}
        >
          <div className="border-4 border-green-400 rounded-xl px-5 py-2 rotate-[-15deg] shadow-lg">
            <span className="text-green-400 font-black text-3xl tracking-widest">LIKE</span>
          </div>
        </div>
      )}
      {nopeProgress > 0.05 && (
        <div
          className="absolute inset-0 flex items-start justify-end p-6 z-30 pointer-events-none"
          style={{ opacity: nopeProgress }}
        >
          <div className="border-4 border-red-400 rounded-xl px-5 py-2 rotate-[15deg] shadow-lg">
            <span className="text-red-400 font-black text-3xl tracking-widest">NOPE</span>
          </div>
        </div>
      )}

      {/* Gradient overlay */}
      <div className="gradient-card-overlay absolute inset-0 z-20 pointer-events-none" />

      {/* Info */}
      <div className="absolute bottom-0 left-0 right-0 p-5 z-30 pointer-events-none">
        <div className="mb-2">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-white text-2xl font-bold drop-shadow">{profile.name}, {profile.age}</h2>
            {profile.verified && <BadgeCheck size={20} className="text-blue-400 flex-shrink-0" />}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {profile.isOnline ? (
              <><span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /><span className="text-green-300 text-sm font-medium">Online</span></>
            ) : (
              <span className="text-white/70 text-sm">{profile.lastSeen}</span>
            )}
            {profile.country && (() => { const c = COUNTRIES.find((x) => x.code === profile.country); return c ? <span className="text-white/80 text-sm">{c.flag} {c.name}</span> : null; })()}
            {profile.compatibilityScore !== undefined && profile.compatibilityScore > 0 && (
              <span className="glass text-white/90 text-xs px-2 py-0.5 rounded-full">⚡ {profile.compatibilityScore}% match</span>
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="text-white/80 text-sm leading-relaxed line-clamp-2 mb-3 drop-shadow">{profile.bio}</p>
        )}

        {profile.commonInterests && profile.commonInterests.length > 0 && (
          <p className="text-white/70 text-xs mb-2">❤️ {profile.commonInterests.length} interests in common</p>
        )}

        <div className="flex flex-wrap gap-1.5 mb-4">
          {profile.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="glass text-white/90 text-xs px-3 py-1 rounded-full font-medium">{tag}</span>
          ))}
        </div>

        {/* Action buttons */}
        {isTop && (
          <div className="flex items-center justify-center gap-4 pointer-events-auto">
            <button
              onClick={(e) => { e.stopPropagation(); handleSwipe("left"); }}
              className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform active:scale-95"
              aria-label="Pass"
            >
              <X size={24} className="text-red-400" strokeWidth={2.5} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleSwipe("super"); }}
              className="w-12 h-12 gradient-brand rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform active:scale-95"
              aria-label="Super Like"
            >
              <Star size={20} className="text-white" strokeWidth={2.5} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleSwipe("right"); }}
              className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform active:scale-95"
              aria-label="Like"
            >
              <Heart size={24} className="text-pink-500" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
