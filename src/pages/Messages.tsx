import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, Heart, ArrowLeft, Send, MoreVertical, Phone, Video,
  BadgeCheck, Trash2, Reply, Check, CheckCheck, Image as ImageIcon,
  Languages, ChevronDown, X, ShieldAlert, UserX
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserMatches } from "@/lib/discovery";
import type { Match, Message } from "@/types";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";
import CallDialog from "@/components/features/CallDialog";

function ProfileAvatar({ photos, name, className }: { photos?: string[]; name: string; className: string }) {
  const [failed, setFailed] = useState(false);
  const src = photos?.[0];
  if (src && !failed) {
    return <img src={src} alt={name} className={className} loading="lazy" onError={() => setFailed(true)} />;
  }
  return <div aria-label={name} className={`${className} bg-gradient-to-br from-violet-500 to-pink-500 text-white flex items-center justify-center font-bold`}>
    {name.trim().slice(0, 1).toUpperCase() || "S"}
  </div>;
}
function formatTime(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  if (diff < 60000) return "Just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

interface TranslatedMessage { id: string; text: string; }

interface MessagesProps {
  onChatOpen?: (open: boolean) => void;
}

export default function Messages({ onChatOpen }: MessagesProps) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [translatedMessages, setTranslatedMessages] = useState<TranslatedMessage[]>([]);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [isTyping, setIsTyping] = useState(false);
  const [typingDebounce, setTypingDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [globalPremiumEnabled, setGlobalPremiumEnabled] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [callMode, setCallMode] = useState<"audio" | "video" | null>(null);
  const clearCallMode = useCallback(() => setCallMode(null), []);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingPollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load global premium setting
  useEffect(() => {
    supabase.from("app_settings").select("value").eq("key", "global_premium_enabled").maybeSingle().then(({ data }) => {
      if (data) setGlobalPremiumEnabled(data.value === true || data.value === "true");
    });
    if (user) {
      supabase.from("user_profiles").select("premium").eq("id", user.id).maybeSingle().then(({ data }) => {
        setIsPremium(data?.premium || false);
      });
    }
  }, [user]);

  const imageFree = !globalPremiumEnabled || isPremium;

  const loadMatches = useCallback(async () => {
    if (!user) return;
    const result = await fetchUserMatches(user.id);
    setMatches(result);
    setLoadingMatches(false);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void loadMatches();
    const interval = setInterval(() => { void loadMatches(); }, 30000);
    const matchChannel = supabase.channel(`matches:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `user1_id=eq.${user.id}` }, () => { void loadMatches(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "matches", filter: `user2_id=eq.${user.id}` }, () => { void loadMatches(); })
      .subscribe();
    return () => {
      clearInterval(interval);
      void supabase.removeChannel(matchChannel);
    };
  }, [loadMatches, user]);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_profiles").select("preferred_language").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.preferred_language) setPreferredLanguage(data.preferred_language);
    });
  }, [user]);

  const totalUnread = matches.reduce((acc, m) => acc + m.unread, 0);
  const filtered = matches.filter(m => m.profile.name.toLowerCase().includes(search.toLowerCase()));

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle keyboard on mobile — scroll input into view
  useEffect(() => {
    if (!activeMatch) return;
    const handleResize = () => {
      if (inputRef.current) {
        inputRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    };
    window.visualViewport?.addEventListener("resize", handleResize);
    return () => window.visualViewport?.removeEventListener("resize", handleResize);
  }, [activeMatch]);

  const pollMessages = useCallback(async (matchId: string) => {
    if (!user) return;
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("match_id", matchId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true });

    if (!error && data) {
      const mapped: Message[] = data.map((m: Record<string, unknown>) => ({
        id: m.id as string,
        senderId: m.sender_id === user.id ? "me" : m.sender_id as string,
        text: (m.text as string) || "",
        timestamp: formatTime(m.created_at as string),
        read: m.read as boolean,
        created_at: m.created_at as string,
        messageType: (m.message_type as string) || "text",
        attachmentUrl: m.attachment_url as string | undefined,
        replyTo: m.reply_to as string | undefined,
        editedAt: m.edited_at as string | undefined,
        status: (m.status as string) || "sent",
      }));
      setMessages(mapped);

      const unreadIds = data
        .filter((m: Record<string, unknown>) => m.sender_id !== user.id && !m.read)
        .map((m: Record<string, unknown>) => m.id);
      if (unreadIds.length > 0) {
        await supabase.from("messages").update({ read: true, read_at: new Date().toISOString() }).in("id", unreadIds);
      }
    }
  }, [user]);

  const pollTyping = useCallback(async (matchId: string, otherUserId: string) => {
    const { data } = await supabase
      .from("typing_status")
      .select("updated_at")
      .eq("match_id", matchId)
      .eq("user_id", otherUserId)
      .maybeSingle();
    if (data?.updated_at) {
      setIsTyping(Date.now() - new Date(data.updated_at).getTime() < 4000);
    } else {
      setIsTyping(false);
    }
  }, []);

  useEffect(() => {
    if (!activeMatch || !user) {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (typingPollingRef.current) clearInterval(typingPollingRef.current);
      return;
    }
    pollMessages(activeMatch.id);
    pollingRef.current = setInterval(() => pollMessages(activeMatch.id), 15000);
    const otherId = activeMatch.profile.id;
    pollTyping(activeMatch.id, otherId);
    typingPollingRef.current = setInterval(() => pollTyping(activeMatch.id, otherId), 5000);
    const messageChannel = supabase.channel(`chat:${activeMatch.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `match_id=eq.${activeMatch.id}` }, () => { void pollMessages(activeMatch.id); })
      .on("postgres_changes", { event: "*", schema: "public", table: "typing_status", filter: `match_id=eq.${activeMatch.id}` }, () => { void pollTyping(activeMatch.id, otherId); })
      .subscribe();
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (typingPollingRef.current) clearInterval(typingPollingRef.current);
      void supabase.removeChannel(messageChannel);
    };
  }, [activeMatch, user, pollMessages, pollTyping]);

  const updateTypingStatus = useCallback(async (matchId: string) => {
    if (!user) return;
    await supabase.from("typing_status").upsert(
      { match_id: matchId, user_id: user.id, updated_at: new Date().toISOString() },
      { onConflict: "match_id,user_id" }
    );
  }, [user]);

  const handleInputChange = (value: string) => {
    setNewMessage(value);
    if (!activeMatch) return;
    if (typingDebounce) clearTimeout(typingDebounce);
    updateTypingStatus(activeMatch.id);
    setTypingDebounce(setTimeout(() => {}, 1500));
  };

  const sendMessage = async (text?: string, type = "text", attachmentUrl?: string) => {
    const msgText = (text || newMessage).trim();
    if (!msgText && !attachmentUrl) return;
    if (!activeMatch || !user) return;

    setNewMessage("");
    setReplyTo(null);

    const tempId = `temp_${Date.now()}`;
    const optimistic: Message = {
      id: tempId, senderId: "me",
      text: msgText || "📷 Image",
      timestamp: "Just now", read: false, status: "sending",
      replyTo: replyTo?.id,
      messageType: type,
      attachmentUrl,
    };
    setMessages(prev => [...prev, optimistic]);
    setSending(true);

    const { data, error } = await supabase.from("messages").insert({
      match_id: activeMatch.id,
      sender_id: user.id,
      text: msgText || "📷 Image",
      read: false,
      reply_to: replyTo?.id || null,
      message_type: type,
      attachment_url: attachmentUrl || null,
      status: "sent",
    }).select().single();

    if (error) {
      toast.error("Failed to send message");
      setMessages(prev => prev.filter(m => m.id !== tempId));
    } else {
      setMessages(prev => prev.map(m => m.id === tempId ? { ...m, id: data.id, status: "sent", created_at: data.created_at } : m));
    }
    setSending(false);
  };

  const handleImageUpload = async (file: File) => {
    if (!user || !activeMatch) return;

    if (!imageFree) {
      toast("📷 Image sharing requires Premium", { description: "Upgrade to send and receive images" });
      return;
    }

    setUploadingImage(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${user.id}/messages/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("profile-photos").upload(fileName, file, { contentType: file.type, upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("profile-photos").getPublicUrl(fileName);
      await sendMessage("", "image", urlData.publicUrl);
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleTranslate = async (msg: Message) => {
    const existing = translatedMessages.find(t => t.id === msg.id);
    if (existing) {
      setTranslatedMessages(prev => prev.filter(t => t.id !== msg.id));
      return;
    }
    setTranslatingId(msg.id);
    const { data, error } = await supabase.functions.invoke("translate-message", {
      body: { text: msg.text, targetLanguage: preferredLanguage },
    });
    if (error) {
      let errMsg = error.message;
      if (error instanceof FunctionsHttpError) {
        try { errMsg = await error.context?.text(); } catch {}
      }
      toast.error(`Translation failed: ${errMsg}`);
    } else if (data?.translated) {
      setTranslatedMessages(prev => [...prev, { id: msg.id, text: data.translated }]);
    }
    setTranslatingId(null);
  };

  const handleDeleteMessage = async (msgId: string) => {
    setMessages(prev => prev.filter(m => m.id !== msgId));
    await supabase.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", msgId).eq("sender_id", user?.id);
  };

  const handleBlockUser = async () => {
    if (!activeMatch || !user) return;
    if (!confirm(`Block ${activeMatch.profile.name}? They won't be able to contact you.`)) return;
    await supabase.from("blocks").upsert({ blocker_id: user.id, blocked_id: activeMatch.profile.id }, { onConflict: "blocker_id,blocked_id" });
    await supabase.from("matches").update({ status: "unmatched", unmatched_at: new Date().toISOString(), unmatched_by: user.id }).eq("id", activeMatch.id);
    setMatches(prev => prev.filter(m => m.id !== activeMatch.id));
    setActiveMatch(null);
    setShowMenu(false);
    toast.success("User blocked");
  };

  const handleUnmatch = async () => {
    if (!activeMatch || !user) return;
    if (!confirm(`Unmatch with ${activeMatch.profile.name}?`)) return;
    await supabase.from("matches").update({ status: "unmatched", unmatched_at: new Date().toISOString(), unmatched_by: user.id }).eq("id", activeMatch.id);
    setMatches(prev => prev.filter(m => m.id !== activeMatch.id));
    setActiveMatch(null);
    setShowMenu(false);
    toast("Unmatched");
  };

  const handleDeleteChat = async () => {
    if (!activeMatch || !user) return;
    if (!confirm("Delete all messages in this chat? This only removes them for you.")) return;
    await supabase.from("messages").update({ deleted_at: new Date().toISOString() }).eq("match_id", activeMatch.id).eq("sender_id", user.id);
    setMessages([]);
    setShowMenu(false);
    toast("Chat cleared");
  };

  const msgById = (id: string | undefined) => id ? messages.find(m => m.id === id) : undefined;
  const getTranslation = (id: string) => translatedMessages.find(t => t.id === id)?.text;

  useEffect(() => {
    onChatOpen?.(!!activeMatch);
  }, [activeMatch, onChatOpen]);

  if (activeMatch) {
    return (
      <div
        className="flex flex-col bg-white"
        style={{ height: "100%", maxHeight: "100svh" }}
      >
        <CallDialog
          matchId={activeMatch.id}
          userId={user?.id || ""}
          peerId={activeMatch.profile.id}
          peerName={activeMatch.profile.name}
          initialMode={callMode}
          onInitialModeHandled={clearCallMode}
          onClose={clearCallMode}
        />
        {/* Chat header */}
        <header className="flex items-center gap-3 px-3 pt-12 pb-3 bg-white border-b border-gray-100 shadow-sm flex-shrink-0">
          <button onClick={() => { setActiveMatch(null); loadMatches(); setShowMenu(false); }} className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0">
            <ArrowLeft size={20} className="text-gray-700" />
          </button>
          <ProfileAvatar photos={activeMatch.profile.photos} name={activeMatch.profile.name} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <h3 className="font-semibold text-gray-900 truncate text-sm">{activeMatch.profile.name}</h3>
              {activeMatch.profile.verified && <BadgeCheck size={13} className="text-blue-500 flex-shrink-0" />}
            </div>
            {isTyping ? (
              <p className="text-xs text-purple-500 flex items-center gap-1">
                <span className="flex gap-0.5">
                  {[0,150,300].map(d => <span key={d} className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                </span>
                typing...
              </p>
            ) : activeMatch.profile.isOnline ? (
              <p className="text-xs text-green-500">Online</p>
            ) : (
              <p className="text-xs text-gray-400">{activeMatch.profile.lastSeen || "Offline"}</p>
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button onClick={() => setCallMode("audio")} className="p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="Start voice call">
              <Phone size={18} className="text-purple-600" />
            </button>
            <button onClick={() => setCallMode("video")} className="p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="Start video call">
              <Video size={18} className="text-purple-600" />
            </button>
            <div className="relative">
              <button onClick={() => setShowMenu(v => !v)} className="p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="More options">
                <MoreVertical size={18} className="text-gray-500" />
              </button>
              {showMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
                  <div className="absolute right-0 top-10 z-50 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden w-44">
                    <button onClick={handleDeleteChat} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left">
                      <Trash2 size={15} className="text-gray-400" /> Clear chat
                    </button>
                    <button onClick={handleUnmatch} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-orange-600 hover:bg-orange-50 transition-colors text-left">
                      <UserX size={15} /> Unmatch
                    </button>
                    <button onClick={handleBlockUser} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition-colors text-left border-t border-gray-50">
                      <ShieldAlert size={15} /> Block user
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Match banner */}
        <div className="gradient-brand-soft px-4 py-2 flex items-center gap-2 flex-shrink-0">
          <Heart size={12} className="text-pink-500 fill-pink-500 flex-shrink-0" />
          <p className="text-xs text-purple-700 font-medium truncate">
            Matched with <span className="font-bold">{activeMatch.profile.name}</span>!
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 no-scrollbar" style={{ overscrollBehavior: "contain" }}>
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-sm text-gray-400">Say hello to {activeMatch.profile.name}!</p>
            </div>
          )}
          {messages.map(msg => {
            const isMe = msg.senderId === "me";
            const replied = msgById(msg.replyTo);
            const translation = getTranslation(msg.id);
            const isTranslating = translatingId === msg.id;
            const isImage = msg.messageType === "image" && msg.attachmentUrl;

            return (
              <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"} items-end gap-1.5 group`}>
                {!isMe && <ProfileAvatar photos={activeMatch.profile.photos} name={activeMatch.profile.name} className="w-6 h-6 rounded-full object-cover flex-shrink-0 text-[10px]" />}
                <div className={`max-w-[75%] flex flex-col gap-0.5 ${isMe ? "items-end" : "items-start"}`}>
                  {replied && (
                    <div className={`text-[11px] px-3 py-1 rounded-xl border-l-2 border-purple-400 bg-purple-50 text-gray-500 truncate max-w-full ${isMe ? "self-end" : "self-start"}`}>
                      {replied.text}
                    </div>
                  )}
                  <div className={`px-3 py-2 rounded-2xl text-sm ${isMe ? "gradient-brand text-white rounded-br-sm" : "bg-gray-100 text-gray-800 rounded-bl-sm"}`}>
                    {isImage ? (
                      <img
                        src={msg.attachmentUrl}
                        alt="Image"
                        className="max-w-[200px] rounded-xl cursor-pointer"
                        onClick={() => setFullscreenImage(msg.attachmentUrl!)}
                      />
                    ) : (
                      msg.text
                    )}
                  </div>
                  {translation && (
                    <div className={`text-[11px] px-3 py-1 rounded-xl border border-blue-100 bg-blue-50 text-blue-700 max-w-full ${isMe ? "self-end" : "self-start"}`}>
                      <span className="text-[9px] font-bold uppercase tracking-wide text-blue-400 block mb-0.5">Translated</span>
                      {translation}
                    </div>
                  )}
                  <div className={`flex items-center gap-1 ${isMe ? "flex-row-reverse" : ""}`}>
                    <span className="text-[10px] text-gray-400 px-1">{msg.timestamp}</span>
                    {isMe && (msg.status === "sending" ? <span className="text-[10px] text-gray-300">...</span> : msg.read ? <CheckCheck size={11} className="text-purple-400" /> : <Check size={11} className="text-gray-400" />)}
                  </div>
                </div>
                {/* Action buttons (show on hover) */}
                <div className={`hidden group-hover:flex items-center gap-0.5 ${isMe ? "order-first" : ""}`}>
                  <button onClick={() => setReplyTo(msg)} className="p-1 hover:bg-gray-100 rounded-full" aria-label="Reply"><Reply size={12} className="text-gray-400" /></button>
                  <button onClick={() => handleTranslate(msg)} disabled={isTranslating} className="p-1 hover:bg-blue-50 rounded-full" aria-label="Translate">
                    {isTranslating ? <div className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" /> : <Languages size={12} className={translation ? "text-blue-500" : "text-gray-400"} />}
                  </button>
                  {isMe && <button onClick={() => handleDeleteMessage(msg.id)} className="p-1 hover:bg-red-50 rounded-full"><Trash2 size={12} className="text-red-400" /></button>}
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex justify-start items-end gap-1.5">
              <ProfileAvatar photos={activeMatch.profile.photos} name={activeMatch.profile.name} className="w-6 h-6 rounded-full object-cover text-[10px]" />
              <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
                {[0,150,300].map(d => <span key={d} className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Reply preview */}
        {replyTo && (
          <div className="mx-3 mb-1 flex items-center justify-between bg-purple-50 rounded-xl px-3 py-2 border-l-2 border-purple-400 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Reply size={13} className="text-purple-400 flex-shrink-0" />
              <span className="text-xs text-gray-500 truncate">{replyTo.text}</span>
            </div>
            <button onClick={() => setReplyTo(null)} className="p-1 ml-2 flex-shrink-0"><X size={12} className="text-gray-400" /></button>
          </div>
        )}

        {/* Input area — stays above keyboard on mobile */}
        <div className="flex-shrink-0 px-3 py-2 bg-white border-t border-gray-100" style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom, 10px))" }}>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => { if (e.target.files?.[0]) handleImageUpload(e.target.files[0]); }} />
          <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-3 py-2">
            <button
              onClick={() => {
                if (!imageFree) {
                  toast("📷 Image sharing requires Premium");
                  return;
                }
                fileInputRef.current?.click();
              }}
              disabled={uploadingImage}
              className="text-gray-400 hover:text-purple-500 transition-colors flex-shrink-0"
              aria-label="Attach image"
            >
              {uploadingImage ? <div className="w-4 h-4 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin" /> : <ImageIcon size={17} />}
            </button>
            <input
              ref={inputRef}
              type="text"
              value={newMessage}
              onChange={e => handleInputChange(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
              onFocus={() => setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 300)}
              placeholder={`Message ${activeMatch.profile.name}...`}
              className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none min-w-0"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!newMessage.trim() || sending}
              className="w-8 h-8 gradient-brand rounded-full flex items-center justify-center disabled:opacity-40 hover:opacity-90 flex-shrink-0"
              aria-label="Send"
            >
              <Send size={14} className="text-white" />
            </button>
          </div>
        </div>

        {/* Fullscreen image viewer */}
        {fullscreenImage && (
          <div className="fixed inset-0 z-50 bg-black flex items-center justify-center" onClick={() => setFullscreenImage(null)}>
            <button className="absolute top-12 right-4 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center" onClick={() => setFullscreenImage(null)}>
              <X size={20} className="text-white" />
            </button>
            <img src={fullscreenImage} alt="Full size" className="max-w-full max-h-full object-contain" onClick={e => e.stopPropagation()} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <header className="px-5 pt-12 pb-4 bg-white border-b border-gray-100 flex-shrink-0">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-black text-gray-900">Messages</h1>
            {totalUnread > 0 && <p className="text-xs text-purple-600 font-medium">{totalUnread} unread</p>}
          </div>
        </div>
        <div className="flex items-center gap-3 bg-gray-100 rounded-2xl px-4 py-3">
          <Search size={16} className="text-gray-400 flex-shrink-0" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search matches..." className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none" />
        </div>
      </header>

      {loadingMatches ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
            <p className="text-gray-400 text-sm">Loading matches...</p>
          </div>
        </div>
      ) : matches.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-16 text-center px-8">
          <Heart size={48} className="text-pink-200 mb-4" />
          <h3 className="text-lg font-bold text-gray-700 mb-2">No matches yet</h3>
          <p className="text-gray-400 text-sm">Keep swiping to find your match! When two people like each other, you'll appear here.</p>
        </div>
      ) : (
        <>
          <div className="px-5 py-3 flex-shrink-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Recent Matches</p>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {matches.slice(0, 12).map((match, idx) => (
                <button key={match.id} onClick={() => setActiveMatch(match)} className="flex flex-col items-center gap-1.5 flex-shrink-0">
                  <div className="relative">
                    <div className={`p-0.5 rounded-full ${match.unread > 0 ? "gradient-brand" : "bg-gray-200"}`}>
                      <ProfileAvatar photos={match.profile.photos} name={match.profile.name} className="w-13 h-13 rounded-full object-cover border-2 border-white" />
                    </div>
                    {match.profile.isOnline && <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-400 border-2 border-white rounded-full" />}
                  </div>
                  <span className="text-[11px] text-gray-600 font-medium max-w-[56px] truncate">{match.profile.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-gray-100 mx-5 flex-shrink-0" />

          <div className="flex-1 overflow-y-auto no-scrollbar pb-4">
            {filtered.map((match, idx) => (
              <button key={match.id} onClick={() => setActiveMatch(match)} className="w-full flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors text-left">
                <div className="relative flex-shrink-0">
                  <ProfileAvatar photos={match.profile.photos} name={match.profile.name} className="w-13 h-13 rounded-full object-cover" />
                  {match.profile.isOnline && <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-green-400 border-2 border-white rounded-full" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-gray-900 text-sm">{match.profile.name}</span>
                      {match.profile.verified && <BadgeCheck size={12} className="text-blue-500" />}
                    </div>
                    <span className="text-[11px] text-gray-400">{match.lastMessageTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className={`text-xs truncate max-w-[200px] ${match.unread > 0 ? "text-gray-900 font-medium" : "text-gray-400"}`}>
                      {match.lastMessage || "Say hello! 👋"}
                    </p>
                    {match.unread > 0 && (
                      <span className="gradient-brand text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1 ml-2">
                        {match.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
