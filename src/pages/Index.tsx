import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import BottomNav from "@/components/layout/BottomNav";
import Discover from "./Discover";
import Encounters from "./Encounters";
import Messages from "./Messages";
import Nearby from "./Nearby";
import Profile from "./Profile";
import PushPermissionPrompt from "@/components/features/PushPermissionPrompt";
import CallDialog from "@/components/features/CallDialog";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import type { ActiveTab } from "@/types";

type CallType = "audio" | "video";
interface CallRequest {
  matchId: string;
  peerId: string;
  peerName: string;
  type: CallType;
  incoming?: { callId: string; from: string; fromName?: string; type?: CallType };
}

export default function Index() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ActiveTab>("discover");
  const [totalUnread, setTotalUnread] = useState(0);
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [callRequest, setCallRequest] = useState<CallRequest | null>(null);
  const clearCall = useCallback(() => setCallRequest(null), []);
  const noop = useCallback(() => {}, []);

  useEffect(() => {
    if (!user) return;
    const inbox = supabase.channel(`call-inbox:${user.id}`, { config: { private: true } })
      .on("broadcast", { event: "call_invite" }, ({ payload }) => {
        const invite = payload as { callId: string; matchId: string; from: string; to: string; fromName?: string; type?: CallType };
        if (invite.to !== user.id || invite.from === user.id || !invite.matchId || !invite.callId) return;
        setCallRequest(current => current || {
          matchId: invite.matchId, peerId: invite.from, peerName: invite.fromName || "Your match",
          type: invite.type || "audio",
          incoming: { callId: invite.callId, from: invite.from, fromName: invite.fromName, type: invite.type },
        });
      }).subscribe();
    const handleStartCall = (event: Event) => {
      const detail = (event as CustomEvent<CallRequest>).detail;
      if (!detail?.matchId || !detail.peerId || !["audio", "video"].includes(detail.type)) return;
      setCallRequest(current => current || detail);
    };
    window.addEventListener("spark:start-call", handleStartCall);
    return () => { window.removeEventListener("spark:start-call", handleStartCall); void supabase.removeChannel(inbox); };
  }, [user]);

  useEffect(() => {
    if (!user || onboardingChecked) return;
    supabase.from("user_profiles").select("onboarding_completed").eq("id", user.id).maybeSingle().then(({ data }) => {
      setOnboardingChecked(true);
      if (data && !data.onboarding_completed) navigate("/onboarding", { replace: true });
    });
  }, [user, onboardingChecked, navigate]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadUnread = async () => {
      const { data: matches } = await supabase.from("matches").select("id")
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`).eq("status", "active");
      const ids = (matches || []).map((m: { id: string }) => m.id);
      if (ids.length) {
        const { count } = await supabase.from("messages").select("id", { count: "exact", head: true })
          .neq("sender_id", user.id).eq("read", false).in("match_id", ids);
        if (active) setTotalUnread(count || 0);
      } else if (active) setTotalUnread(0);
      await supabase.from("user_profiles").update({ last_active_at: new Date().toISOString() }).eq("id", user.id);
    };
    void loadUnread();
    const interval = setInterval(loadUnread, 15000);
    return () => { active = false; clearInterval(interval); };
  }, [user]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (activeTab !== "discover") return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "left" }));
      else if (e.key === "ArrowRight") window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "right" }));
      else if (e.key === "ArrowUp") window.dispatchEvent(new CustomEvent("spark:swipe", { detail: "super" }));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeTab]);

  const [chatOpen, setChatOpen] = useState(false);
  const hideNav = activeTab === "messages" && chatOpen;

  return (
    <div className="spark-app-shell flex h-[100dvh] w-full overflow-hidden bg-[#f7f7fa] text-slate-900 relative">
      <BottomNav active={activeTab} onChange={(tab) => { setActiveTab(tab); if (tab !== "messages") setChatOpen(false); }}
        unreadCount={totalUnread} hidden={hideNav} />
      <main className={`spark-app-main flex-1 min-w-0 overflow-hidden ${hideNav ? "pb-0" : "pb-16 lg:pb-0"}`}>
        <div className="spark-app-content h-full w-full min-w-0 overflow-hidden">
          {activeTab === "discover" && <Discover onGoToMessages={() => setActiveTab("messages")} />}
          {activeTab === "encounters" && <Encounters />}
          {activeTab === "messages" && <Messages onChatOpen={setChatOpen} />}
          {activeTab === "nearby" && <Nearby />}
          {activeTab === "profile" && <Profile />}
        </div>
      </main>
      {callRequest && user && (
        <CallDialog key={`${callRequest.matchId}:${callRequest.incoming?.callId || "outgoing"}`}
          matchId={callRequest.matchId} userId={user.id} peerId={callRequest.peerId} peerName={callRequest.peerName}
          initialMode={callRequest.incoming ? null : callRequest.type} initialIncoming={callRequest.incoming || null}
          onInitialModeHandled={noop} onClose={clearCall} />
      )}
      <PushPermissionPrompt />
    </div>
  );
}
