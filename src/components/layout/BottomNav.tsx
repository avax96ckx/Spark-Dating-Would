import { Flame, Zap, MessageCircle, MapPin, User } from "lucide-react";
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
  { id: "nearby", icon: MapPin, label: "Nearby" },
  { id: "profile", icon: User, label: "Profile" },
];

export default function BottomNav({ active, onChange, unreadCount, hidden }: BottomNavProps) {
  if (hidden) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/95 border-t border-rose-100 shadow-[0_-8px_30px_rgba(20,20,30,0.06)] z-50 safe-bottom backdrop-blur-xl">
      <div className="max-w-lg mx-auto flex items-center justify-around px-1 py-1">
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = active === id;
          const showBadge = id === "messages" && unreadCount > 0;

          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="relative flex flex-col items-center gap-0.5 px-2 py-1.5 min-w-[44px] min-h-[44px] justify-center transition-all duration-200"
              aria-label={label}
            >
              <div className={`relative transition-all duration-200 ${isActive ? "scale-105" : ""}`}>
                {isActive ? (
                  <div className="p-1.5 gradient-brand rounded-xl shadow-md shadow-rose-500/20">
                    <Icon size={16} className="text-white" strokeWidth={2.5} />
                  </div>
                ) : (
                  <Icon size={18} className="text-gray-400" strokeWidth={1.8} />
                )}
                {showBadge && (
                  <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </div>
              <span className={`text-[9px] font-medium transition-colors leading-none ${isActive ? "text-[#f04468]" : "text-gray-400"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
