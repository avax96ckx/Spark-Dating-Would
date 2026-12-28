import { Flame, Zap, MessageCircle, MapPin, User, Sparkles } from "lucide-react";
import type { ActiveTab } from "@/types";

interface BottomNavProps {
  active: ActiveTab;
  onChange: (tab: ActiveTab) => void;
  unreadCount: number;
  hidden?: boolean;
}

const tabs: { id: ActiveTab; icon: React.ElementType; label: string }[] = [
  { id: "discover", icon: Flame, label: "Discover" },
  { id: "encounters", icon: Zap, label: "Encounters" },
  { id: "messages", icon: MessageCircle, label: "Messages" },
  { id: "nearby", icon: MapPin, label: "Explore" },
  { id: "profile", icon: User, label: "Profile" },
];

export default function BottomNav({ active, onChange, unreadCount, hidden }: BottomNavProps) {
  if (hidden) return null;
  return (
    <nav aria-label="Main navigation" className="spark-navigation fixed bottom-0 left-0 right-0 z-50 border-t border-rose-100/80 bg-white/95 backdrop-blur-2xl safe-bottom lg:static lg:h-full lg:w-[248px] lg:shrink-0 lg:border-t-0 lg:border-r lg:border-slate-200/80 lg:bg-white lg:px-4 lg:py-7 lg:safe-bottom-none">
      <div className="spark-navigation-inner mx-auto flex max-w-lg items-center justify-around px-1 py-1 lg:max-w-none lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-2 lg:px-0 lg:py-0">
        <div className="hidden lg:flex items-center gap-3 px-3 pb-8">
          <div className="gradient-brand flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-lg shadow-rose-500/20"><Sparkles size={22}/></div>
          <div><div className="text-xl font-black tracking-tight text-slate-900">spark<span className="text-rose-500">.</span></div><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Dating worldwide</div></div>
        </div>
        <div className="hidden lg:block px-3 pb-2 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400">Menu</div>
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = active === id;
          const showBadge = id === "messages" && unreadCount > 0;
          return (
            <button key={id} onClick={() => onChange(id)} aria-label={label} aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[48px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1.5 transition-all duration-200 lg:min-h-[54px] lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3 ${isActive ? "bg-rose-50 text-rose-600 lg:bg-gradient-to-r lg:from-rose-50 lg:to-orange-50 lg:text-rose-600" : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"}`}>
              <span className="relative flex h-7 w-7 items-center justify-center lg:h-6 lg:w-6"><Icon size={20} strokeWidth={isActive ? 2.5 : 1.9}/>{showBadge && <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unreadCount > 9 ? "9+" : unreadCount}</span>}</span>
              <span className="text-[9px] font-semibold leading-none lg:text-sm">{label}</span>
              {isActive && <span className="absolute right-3 hidden h-1.5 w-1.5 rounded-full bg-rose-500 lg:block"/>}
            </button>
          );
        })}
        <div className="mt-auto hidden rounded-2xl bg-gradient-to-br from-rose-50 to-orange-50 p-4 lg:block">
          <div className="mb-1 text-sm font-bold text-slate-800">Your next spark is out there.</div>
          <p className="text-xs leading-relaxed text-slate-500">Discover people, share a smile and start something real.</p>
        </div>
      </div>
    </nav>
  );
}
