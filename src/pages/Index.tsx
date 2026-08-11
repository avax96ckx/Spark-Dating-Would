import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/layout/BottomNav";
import Discover from "./Discover";
import Encounters from "./Encounters";
import Messages from "./Messages";
import Nearby from "./Nearby";
import Profile from "./Profile";
import PushPermissionPrompt from "@/components/features/PushPermissionPrompt";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import type { ActiveTab } from "@/types";

export default function Index() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [totalUnread, setTotalUnread] = useState(0);
  const [onboardingChecked, setOnboardingChecked] = useState(false);

  // Check if onboarding is needed
  useEffect(() => {
    if (!user || onboardingChecked) return;
    supabase
      .from("user_profiles")
      .select("onboarding_completed")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setOnboardingChecked(true);
        if (data && !data.onboarding_completed) {
          navigate("/onboarding", { replace: true });
        }
      });
  }, [user, onboardingChecked, navigate]);

  // Poll unread counts
  useEffect(() => {
    if (!user) return;

    const loadUnread = async () => {
      const { data: matchData } = await supabase
        .from("matches")
        .select("id")
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .eq("status", "active");

      const matchIds = (matchData || []).map((m: { id: string }) => m.id);

      if (matchIds.length > 0) {
        const { count: msgCount } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .neq("sender_id", user.id)
          .eq("read", false)
          .in("match_id", matchIds);
        setTotalUnread(msgCount || 0);
      } else {
        setTotalUnread(0);
      }

      await supabase
        .from("user_profiles")
        .update({ last_active_at: new Date().toISOString() })
        .eq("id", user.id);
    };

    loadUnread();
    const interval = setInterval(loadUnread, 15000);
    return () => clearInterval(interval);
  }, [user]);

  // Desktop keyboard shortcuts for discover tab (← → ↑)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (activeTab !== "discover") return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") {
        window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "left" }));
      } else if (e.key === "ArrowRight") {
        window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "right" }));
      } else if (e.key === "ArrowUp") {
        window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "super" }));
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeTab]);

  // Messages tab is full screen — hide bottom nav when in chat view
  // We pass a callback so Messages can tell us when a chat is open
  const [chatOpen, setChatOpen] = useState(false);
  const hideNav = activeTab === "messages" && chatOpen;

  return (
    <div className="flex flex-col h-screen max-w-lg mx-auto bg-white overflow-hidden relative">
      {/* Desktop keyboard shortcuts hint */}
      <div className="hidden lg:block fixed top-2 left-1/2 -translate-x-1/2 z-50 bg-black/70 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-full pointer-events-none">
        ← Pass · → Like · ↑ Super Like
      </div>

      <main className={`flex-1 overflow-hidden ${hideNav ? "pb-0" : "pb-14"}`}>
        {activeTab === "discover" && (
          <Discover onGoToMessages={() => setActiveTab("messages")} />
        )}
        {activeTab === "encounters" && <Encounters />}
        {activeTab === "messages" && (
          <Messages onChatOpen={setChatOpen} />
        )}
        {activeTab === "nearby" && <Nearby />}
        {activeTab === "profile" && <Profile />}
      </main>

      <BottomNav
        active={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          if (tab !== "messages") setChatOpen(false);
        }}
        unreadCount={totalUnread}
        hidden={hideNav}
      />

      {/* Push notification permission prompt */}
      <PushPermissionPrompt />
    </div>
  );
}
