import { useState, useRef, useCallback, useEffect } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight } from "lucide-react";
import type { Profile } from "@/types";
import { COUNTRIES } from "@/constants/countries";

interface SwipeCardProps {
  profile: Profile;
  onSwipe: (direction: "left" | "right" | "super") => void;
  onTap?: () => void;
  isTop: boolean;
  stackIndex: number;
}

type SwipeDirection = "left" | "right" | "super";

export default function SwipeCard({ profile, onSwipe, onTap, isTop, stackIndex }: SwipeCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setPhotoIndex(0);
    setPhotoFailed(false);
  }, [profile.id, profile.photos]);
  const [swipeAnim, setSwipeAnim] = useState<SwipeDirection | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const start = useRef({ x: 0, y: 0, time: 0 });
  const moved = useRef(false);
  const locked = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const commitSwipe = useCallback((direction: SwipeDirection) => {
    if (!isTop || locked.current) return;
    locked.current = true;
    setDragging(false);
    setSwipeAnim(direction);
    window.setTimeout(() => {
      onSwipe(direction);
      setSwipeAnim(null);
      setDragX(0);
      setDragY(0);
      locked.current = false;
    }, 300);
  }, [isTop, onSwipe]);

  useEffect(() => {
    if (!isTop) return;
    const handler = (event: Event) => {
      const direction = (event as CustomEvent<SwipeDirection>).detail;
      if (direction === "left" || direction === "right" || direction === "super") commitSwipe(direction);
    };
    window.addEventListener("spark:swipe", handler);
    return () => window.removeEventListener("spark:swipe", handler);
  }, [isTop, commitSwipe]);

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isTop || locked.current) return;
    start.current = { x: event.clientX, y: event.clientY, time: Date.now() };
    moved.current = false;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !isTop || locked.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (Math.abs(dx) > 7 || Math.abs(dy) > 7) moved.current = true;
    setDragX(dx);
    setDragY(dy);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !isTop) return;
    setDragging(false);
    const dx = dragX;
    const dy = dragY;
    const elapsed = Math.max(1, Date.now() - start.current.time);
    const vx = dx / elapsed;
    const vy = dy / elapsed;
    if (dy < -105 || vy < -0.55) commitSwipe("super");
    else if (dx > 105 || vx > 0.55) commitSwipe("right");
    else if (dx < -105 || vx < -0.55) commitSwipe("left");
    else if (!moved.current) {
      const bounds = cardRef.current?.getBoundingClientRect();
      if (bounds) {
        const x = event.clientX - bounds.left;
        if (x < bounds.width * 0.28) setPhotoIndex(i => Math.max(0, i - 1));
        else if (x > bounds.width * 0.72) setPhotoIndex(i => Math.min(profile.photos.length - 1, i + 1));
        else onTap?.();
      }
      setDragX(0);
      setDragY(0);
    } else {
      setDragX(0);
      setDragY(0);
    }
  };

  const onPointerCancel = () => {
    setDragging(false);
    setDragX(0);
    setDragY(0);
    moved.current = false;
  };

  const photos = Array.isArray(profile.photos)
    ? profile.photos.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : [];
  const photo = photos[photoIndex] || "";
  const likeProgress = Math.min(1, Math.max(0, (dragX - 35) / 105));
  const nopeProgress = Math.min(1, Math.max(0, (-dragX - 35) / 105));
  const superProgress = Math.min(1, Math.max(0, (-dragY - 35) / 105));
  const scale = 1 - stackIndex * 0.035;
  const country = COUNTRIES.find(item => item.code === profile.country);
  const transform = swipeAnim === "left"
    ? "translate(-125vw, 3vh) rotate(-28deg)"
    : swipeAnim === "right"
    ? "translate(125vw, 3vh) rotate(28deg)"
    : swipeAnim === "super"
    ? "translateY(-125vh) scale(.86) rotate(3deg)"
    : isTop
    ? `translate(${dragX}px, ${dragY}px) rotate(${dragX * 0.055}deg)`
    : `translateY(${stackIndex * 10}px) scale(${scale})`;

  return (
    <div
      ref={cardRef}
      className={`absolute inset-0 rounded-3xl overflow-hidden select-none bg-slate-200 ${isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
      style={{
        transform,
        zIndex: 10 - stackIndex,
        transition: dragging ? "none" : "transform 300ms cubic-bezier(.2,.8,.2,1)",
        touchAction: "none",
        boxShadow: dragging ? "0 18px 48px rgba(20,20,40,.22)" : "0 8px 30px rgba(20,20,40,.14)",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {photo !== "" && !photoFailed ? (
        <img
          src={photo}
          alt={profile.name || "Member photo"}
          draggable={false}
          loading={isTop ? "eager" : "lazy"}
          decoding="async"
          onError={() => {
            setPhotoIndex(currentIndex => {
              if (currentIndex + 1 < photos.length) return currentIndex + 1;
              setPhotoFailed(true);
              return currentIndex;
            });
          }}
          className="block w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-100 to-violet-100 text-6xl" aria-label="No profile photo">
          👤
        </div>
      )}

      {photos.length > 1 && (
        <div className="absolute top-3 left-3 right-3 z-30 flex gap-1.5 pointer-events-none">
          {photos.map((_, index) => (
            <div key={index} className="h-1 flex-1 rounded-full bg-white/35 overflow-hidden">
              <div className={`h-full rounded-full transition-all ${index <= photoIndex ? "bg-white" : "bg-transparent"}`} />
            </div>
          ))}
        </div>
      )}

      {photos.length > 1 && isTop && (
        <>


          <div className="absolute top-1/2 left-2 z-30 -translate-y-1/2 pointer-events-none opacity-60"><ChevronLeft className="text-white drop-shadow" size={20} /></div>
          <div className="absolute top-1/2 right-2 z-30 -translate-y-1/2 pointer-events-none opacity-60"><ChevronRight className="text-white drop-shadow" size={20} /></div>
        </>
      )}

      {likeProgress > .04 && <div className="absolute top-16 left-5 z-40 pointer-events-none" style={{ opacity: likeProgress }}><span className="border-4 border-emerald-400 text-emerald-300 rounded-xl px-3 py-1 text-3xl font-black tracking-widest -rotate-12 inline-block">LIKE</span></div>}
      {nopeProgress > .04 && <div className="absolute top-16 right-5 z-40 pointer-events-none" style={{ opacity: nopeProgress }}><span className="border-4 border-red-400 text-red-300 rounded-xl px-3 py-1 text-3xl font-black tracking-widest rotate-12 inline-block">NOPE</span></div>}
      {superProgress > .04 && <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none" style={{ opacity: superProgress }}><span className="border-4 border-sky-300 text-sky-100 bg-sky-500/20 rounded-xl px-4 py-2 text-2xl font-black tracking-wider shadow-[0_0_35px_rgba(56,189,248,.9)]">★ SUPER SPARK</span></div>}

      <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 z-20 p-5 pointer-events-none">
        <div className="flex items-center gap-2 mb-1">
          <h2 className="text-white text-2xl font-extrabold drop-shadow">{profile.name}, {profile.age}</h2>
          {profile.verified && <BadgeCheck size={19} className="text-sky-300 flex-shrink-0" />}
        </div>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {profile.isOnline ? <span className="inline-flex items-center gap-1.5 text-emerald-300 text-xs font-semibold"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />Online now</span> : <span className="text-white/65 text-xs">{profile.lastSeen || "Active recently"}</span>}
          {(profile.city || country) && <span className="text-white/80 text-xs">{[profile.city, country?.name].filter(Boolean).join(", ")}</span>}
        </div>
        {profile.bio && <p className="text-white/85 text-sm leading-snug line-clamp-2 mb-2">{profile.bio}</p>}
        <div className="flex flex-wrap gap-1.5 mb-2">
          {profile.occupation && <span className="rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[11px] text-white">{profile.occupation}</span>}
          {profile.relationshipGoal && <span className="rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[11px] text-white">{profile.relationshipGoal}</span>}
          {profile.tags.slice(0, 4).map(tag => <span key={tag} className="rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[11px] text-white">{tag}</span>)}
        </div>
      </div>
    </div>
  );
}
