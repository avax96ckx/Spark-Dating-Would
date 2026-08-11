import { useState, useEffect, useCallback } from "react";
import { Bell, X, CheckCheck, Heart, Star, MessageCircle, BadgeCheck, Shield } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import type { Notification } from "@/types";

function formatTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

const NOTIF_ICONS: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  match: { icon: Heart, color: "text-pink-500", bg: "bg-pink-50" },
  like: { icon: Star, color: "text-yellow-500", bg: "bg-yellow-50" },
  message: { icon: MessageCircle, color: "text-purple-600", bg: "bg-purple-50" },
  verification: { icon: BadgeCheck, color: "text-blue-500", bg: "bg-blue-50" },
  system: { icon: Bell, color: "text-gray-500", bg: "bg-gray-50" },
  safety: { icon: Shield, color: "text-green-500", bg: "bg-green-50" },
};

interface NotificationPanelProps {
  onClose: () => void;
}

export default function NotificationPanel({ onClose }: NotificationPanelProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (data) {
      setNotifications(data.map((n: Record<string, unknown>) => ({
        id: n.id as string,
        type: n.type as string,
        title: n.title as string,
        body: n.body as string,
        data: n.data as Record<string, unknown>,
        read: n.read as boolean,
        created_at: n.created_at as string,
      })));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  const markAllRead = async () => {
    if (!user) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white shadow-2xl overflow-hidden mt-0" style={{ minHeight: "100vh" }}>
        {/* Header */}
        <header className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-black text-gray-900 flex items-center gap-2">
              <Bell size={20} className="text-purple-600" />
              Notifications
              {unreadCount > 0 && (
                <span className="gradient-brand text-white text-xs font-bold px-2 py-0.5 rounded-full">{unreadCount}</span>
              )}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-purple-600 font-semibold flex items-center gap-1 hover:text-purple-700"
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <X size={20} className="text-gray-500" />
            </button>
          </div>
        </header>

        {/* List */}
        <div className="overflow-y-auto no-scrollbar pb-24" style={{ maxHeight: "calc(100vh - 100px)" }}>
          {loading ? (
            <div className="flex flex-col gap-3 p-5">
              {[0,1,2,3].map((i) => (
                <div key={i} className="flex items-start gap-3 animate-pulse">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex-shrink-0" />
                  <div className="flex-1">
                    <div className="h-3.5 bg-gray-100 rounded w-3/4 mb-2" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center px-8">
              <Bell size={48} className="text-gray-200 mb-4" />
              <h3 className="text-lg font-bold text-gray-500 mb-2">No notifications yet</h3>
              <p className="text-gray-400 text-sm">When someone likes you or you get a match, you'll see it here.</p>
            </div>
          ) : (
            notifications.map((notif) => {
              const cfg = NOTIF_ICONS[notif.type] || NOTIF_ICONS.system;
              const Icon = cfg.icon;
              return (
                <button
                  key={notif.id}
                  onClick={() => markRead(notif.id)}
                  className={`w-full flex items-start gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${!notif.read ? "bg-purple-50/50" : ""}`}
                >
                  <div className={`w-10 h-10 ${cfg.bg} rounded-full flex items-center justify-center flex-shrink-0`}>
                    <Icon size={18} className={cfg.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-semibold text-gray-900 ${!notif.read ? "font-bold" : ""}`}>{notif.title}</p>
                      <span className="text-[10px] text-gray-400 flex-shrink-0 mt-0.5">{formatTime(notif.created_at)}</span>
                    </div>
                    {notif.body && <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{notif.body}</p>}
                  </div>
                  {!notif.read && (
                    <span className="w-2 h-2 gradient-brand rounded-full flex-shrink-0 mt-1.5" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
