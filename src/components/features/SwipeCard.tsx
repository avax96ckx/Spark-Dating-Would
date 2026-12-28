
import { useState, useRef, useCallback, useEffect } from "react";
import { Heart, X, Star, MessageCircle, ChevronLeft, ChevronRight, BadgeCheck } from "lucide-react";
import type { Profile } from "@/types";
import { COUNTRIES } from "@/constants/countries";

interface SwipeCardProps {
  profile: Profile;
  onSwipe: (direction: "left" | "right" | "super") => void;
  onTap?: () => void;
  onQuickMessage?: () => void;
  isTop: boolean;
  stackIndex: number;
}

export default function SwipeCard({ profile, onSwipe, onTap, onQuickMessage, isTop, stackIndex }: SwipeCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [swipeAnim, setSwipeAnim] = useState<"left" | "right" | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const dragStartX = useRef(0);
  const dragStartY = useRef(0);
  const dragStartTime = useRef(0);
  const isDragRef = useRef(false);
  const swipeLockRef = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleSwipe = useCallback((dir: "left" | "right" | "super") => {
    if (!isTop || swipeLockRef.current) return;
    swipeLockRef.current = true;
    if (dir !== "super") setSwipeAnim(dir);
    setTimeout(() => {
      onSwipe(dir);
      setSwipeAnim(null);
      setDragX(0);
      setDragY(0);
      swipeLockRef.current = false;
    }, 280);
  }, [isTop, onSwipe]);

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
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !isTop) return;
    const dx = e.clientX - dragStartX.current;
    const dy = e.clientY - dragStartY.current;
    if (Math.abs(dx) > 8) isDragRef.current = true;
    setDragX(dx);
    setDragY(dy * 0.1);
  };

  const onPointerCancel = () => {
    if (!isTop) return;
    setDragging(false);
    setDragX(0);
    setDragY(0);
    isDragRef.current = false;
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragging || !isTop) return;
    setDragging(false);
    const wasDrag = isDragRef.current;
    const dt = Math.max(1, Date.now() - dragStartTime.current);
    const velocity = dragX / dt;
    const THRESHOLD = 90;
    const VEL_THRESHOLD = 0.45;

    if (dragX > THRESHOLD || velocity > VEL_THRESHOLD) {
      handleSwipe("right");
    } else if (dragX < -THRESHOLD || velocity < -VEL_THRESHOLD) {
      handleSwipe("left");
    } else {
      setDragX(0);
      setDragY(0);
    }

    if (!wasDrag) {
      const rect = cardRef.current?.getBoundingClientRect();
      if (rect) {
        const relX = e.clientX - rect.left;
        const w = rect.width;
        // Photo navigation on edges
        if (relX < w * 0.22 && photoIndex > 0) {
          setPhotoIndex(i => i - 1);
        } else if (relX > w * 0.78 && photoIndex < profile.photos.length - 1) {
          setPhotoIndex(i => i + 1);
        } else {
          // Center tap → open profile detail
          onTap?.();
        }
      }
    }
  };

  useEffect(() => {
    if (!swipeAnim) { setDragX(0); setDragY(0); }
  }, [swipeAnim]);

  const scaleDown = 1 - stackIndex * 0.04;
  const translateY = stackIndex * 10;
  const rotation = dragging ? dragX * 0.065 : 0;
  const likeProgress = Math.min(1, Math.max(0, (dragX - 40) / 80));
  const nopeProgress = Math.min(1, Math.max(0, (-dragX - 40) / 80));
  const glowColor = likeProgress > 0
    ? `rgba(34,197,94,${likeProgress * 0.5})`
    : nopeProgress > 0
    ? `rgba(239,68,68,${nopeProgress * 0.5})`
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
          : !isTop
          ? `scale(${scaleDown}) translateY(${translateY}px)`
          : undefined,
        zIndex: 10 - stackIndex,
        transition: dragging || swipeAnim ? undefined : "transform 0.3s cubic-bezier(0.34,1.4,0.64,1)",
        touchAction: "none",
        boxShadow: dragging && (likeProgress > 0 || nopeProgress > 0)
          ? `0 0 35px ${glowColor}, 0 6px 28px rgba(0,0,0,0.15)`
          : "0 6px 28px rgba(0,0,0,0.12)",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {/* Photo */}
      {photos.length > 0 ? (
        <img src={photos[photoIndex]} alt={profile.name} className="w-full h-full object-cover" draggable={false} />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-purple-200 to-pink-200 flex items-center justify-center">
          <span className="text-6xl opacity-40">👤</span>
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

      {/* Desktop photo nav */}
      {photos.length > 1 && isTop && (
        <>
          <div className="hidden md:flex absolute left-0 top-0 w-1/5 h-full items-center justify-start pl-2 z-10 opacity-0 hover:opacity-100 transition-opacity pointer-events-auto" onClick={e => { e.stopPropagation(); setPhotoIndex(i => Math.max(0, i - 1)); }}>
            <ChevronLeft className="text-white drop-shadow-lg" size={26} />
          </div>
          <div className="hidden md:flex absolute right-0 top-0 w-1/5 h-full items-center justify-end pr-2 z-10 opacity-0 hover:opacity-100 transition-opacity pointer-events-auto" onClick={e => { e.stopPropagation(); setPhotoIndex(i => Math.min(photos.length - 1, i + 1)); }}>
            <ChevronRight className="text-white drop-shadow-lg" size={26} />
          </div>
        </>
      )}

      {/* LIKE / NOPE overlays */}
      {likeProgress > 0.05 && (
        <div className="absolute inset-0 flex items-start justify-start p-5 z-30 pointer-events-none" style={{ opacity: likeProgress }}>
          <div className="border-4 border-green-400 rounded-xl px-4 py-2 rotate-[-15deg] shadow-lg">
            <span className="text-green-400 font-black text-2xl tracking-widest">LIKE</span>
          </div>
        </div>
      )}
      {nopeProgress > 0.05 && (
        <div className="absolute inset-0 flex items-start justify-end p-5 z-30 pointer-events-none" style={{ opacity: nopeProgress }}>
          <div className="border-4 border-red-400 rounded-xl px-4 py-2 rotate-[15deg] shadow-lg">
            <span className="text-red-400 font-black text-2xl tracking-widest">NOPE</span>
          </div>
        </div>
      )}

      {/* Gradient overlay */}
      <div className="gradient-card-overlay absolute inset-0 z-20 pointer-events-none" />

      {/* Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4 z-30 pointer-events-none">
        <div className="mb-2">
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-white text-xl font-bold drop-shadow">{profile.name}, {profile.age}</h2>
            {profile.verified && <BadgeCheck size={18} className="text-blue-400 flex-shrink-0" />}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {profile.isOnline ? (
              <><span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" /><span className="text-green-300 text-xs font-medium">Online</span></>
            ) : (
              <span className="text-white/60 text-xs">{profile.lastSeen}</span>
            )}
            {(profile.city || profile.country) && (
              <span className="text-white/80 text-xs">
                {[profile.city, profile.country && (() => { const c = COUNTRIES.find(x => x.code === profile.country); return c?.name; })()].filter(Boolean).join(", ")}
              </span>
            )}
            {profile.compatibilityScore !== undefined && profile.compatibilityScore > 0 && (
              <span className="glass text-white/85 text-xs px-2 py-0.5 rounded-full">⚡ {profile.compatibilityScore}%</span>
            )}
          </div>
        </div>

        {profile.bio && (
          <p className="text-white/75 text-xs leading-relaxed line-clamp-2 mb-2 drop-shadow">{profile.bio}</p>
        )}

        {(profile.occupation || profile.relationshipGoal) && (
          <div className="flex flex-wrap gap-1 mb-2">
            {profile.occupation && <span className="glass text-white/90 text-[11px] px-2.5 py-1 rounded-full">{profile.occupation}</span>}
            {profile.relationshipGoal && <span className="glass text-white/90 text-[11px] px-2.5 py-1 rounded-full">{profile.relationshipGoal}</span>}
          </div>
        )}
        <div className="flex flex-wrap gap-1 mb-3">
          {profile.tags.slice(0, 4).map(tag => (
            <span key={tag} className="glass text-white/90 text-xs px-2.5 py-1 rounded-full">{tag}</span>
          ))}
        </div>

        {/* Action buttons — pointer-events-auto so they work independently of card tap */}
        {isTop && (
          <div className="flex items-center justify-center gap-3 pointer-events-auto">
            {/* Pass (X) */}
            <button
              onClick={e => { e.stopPropagation(); handleSwipe("left"); }}
              className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-transform"
              aria-label="Pass"
            >
              <X size={24} className="text-red-400" strokeWidth={2.5} />
            </button>

            {/* Message */}
            <button
              onClick={e => { e.stopPropagation(); onQuickMessage?.(); }}
              className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-transform"
              aria-label="Quick message"
            >
              <MessageCircle size={20} className="text-blue-400" strokeWidth={2} />
            </button>

            {/* Super Like (Star) */}
            <button
              onClick={e => { e.stopPropagation(); handleSwipe("super"); }}
              className="w-12 h-12 gradient-brand rounded-full flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-transform"
              aria-label="Super Like"
            >
              <Star size={19} className="text-white fill-white" strokeWidth={0} />
            </button>

            {/* Like (Heart) */}
            <button
              onClick={e => { e.stopPropagation(); handleSwipe("right"); }}
              className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-transform"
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
