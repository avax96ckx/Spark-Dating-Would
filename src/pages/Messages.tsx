import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, Heart, ArrowLeft, Send, MoreVertical, Phone,
  BadgeCheck, Trash2, Reply, Check, CheckCheck, Image as ImageIcon,
  Languages, ChevronDown
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserMatches } from "@/lib/discovery";
import type { Match, Message } from "@/types";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { toast } from "sonner";

const PLACEHOLDER_PHOTOS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
];

function getPhoto(photos: string[] | undefined, index: number): string {
  return photos?.[0] || PLACEHOLDER_PHOTOS[index % PLACEHOLDER_PHOTOS.length];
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

interface TranslatedMessage {
  id: string;
  text: string;
}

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
  const [isTyping, setIsTyping] = useState(false); // other user typing
  const [typingDebounce, setTypingDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingPollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load matches
  const loadMatches = useCallback(async () => {
    if (!user) return;
    const result = await fetchUserMatches(user.id);
    setMatches(result);
    setLoadingMatches(false);
  }, [user]);

  useEffect(() => {
    loadMatches();
    const interval = setInterval(loadMatches, 10000);
    return () => clearInterval(interval);
  }, [loadMatches]);

  // Load preferred language
  useEffect(() => {
    if (!user) return;
    supabase.from("user_profiles").select("preferred_language").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data?.preferred_language) setPreferredLanguage(data.preferred_language);
    });
  }, [user]);

  const totalUnread = matches.reduce((acc, m) => acc + m.unread, 0);
  const filtered = matches.filter((m) =>
    m.profile.name.toLowerCase().includes(search.toLowerCase())
  );

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Poll messages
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
        replyTo: m.reply_to as string | undefined,
        editedAt: m.edited_at as string | undefined,
        status: (m.status as string) || "sent",
      }));
      setMessages(mapped);

      // Mark as read
      const unreadIds = data
        .filter((m: Record<string, unknown>) => m.sender_id !== user.id && !m.read)
        .map((m: Record<string, unknown>) => m.id);
      if (unreadIds.length > 0) {
        await supabase
          .from("messages")
          .update({ read: true, read_at: new Date().toISOString() })
          .in("id", unreadIds);
      }
    }
  }, [user]);

  // Poll typing status of other user
  const pollTyping = useCallback(async (matchId: string, otherUserId: string) => {
    const { data } = await supabase
      .from("typing_status")
      .select("updated_at")
      .eq("match_id", matchId)
      .eq("user_id", otherUserId)
      .maybeSingle();

    if (data?.updated_at) {
      const diff = Date.now() - new Date(data.updated_at).getTime();
      setIsTyping(diff < 4000); // consider typing if updated within 4 seconds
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
    pollingRef.current = setInterval(() => pollMessages(activeMatch.id), 3000);

    // Get other user ID
    const otherUserId = activeMatch.profile.id;
    pollTyping(activeMatch.id, otherUserId);
    typingPollingRef.current = setInterval(() => pollTyping(activeMatch.id, otherUserId), 2000);

    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
      if (typingPollingRef.current) clearInterval(typingPollingRef.current);
    };
  }, [activeMatch, user, pollMessages, pollTyping]);

  // Send typing indicator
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
    // Debounce typing indicator update
    if (typingDebounce) clearTimeout(typingDebounce);
    updateTypingStatus(activeMatch.id);
    setTypingDebounce(setTimeout(() => {}, 1500));
  };

  const sendMessage = async (text?: string) => {
    const msgText = (text || newMessage).trim();
    if (!msgText || !activeMatch || !user) return;

    setNewMessage("");
    setReplyTo(null);

    const tempId = `temp_${Date.now()}`;
    const optimistic: Message = {
      id: tempId, senderId: "me",
      text: msgText, timestamp: "Just now",
      read: false, status: "sending",
      replyTo: replyTo?.id,
    };
    setMessages((prev) => [...prev, optimistic]);
    setSending(true);

    const { data, error } = await supabase.from("messages").insert({
      match_id: activeMatch.id,
      sender_id: user.id,
      text: msgText,
      read: false,
      reply_to: replyTo?.id || null,
      message_type: "text",
      status: "sent",
    }).select().single();

    if (error) {
      toast.error("Failed to send message");
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } else {
      setMessages((prev) =>
        prev.map((m) => m.id === tempId ? {
          ...m, id: data.id, status: "sent", created_at: data.created_at,
        } : m)
      );
    }
    setSending(false);
  };

  const handleTranslate = async (msg: Message) => {
    const existing = translatedMessages.find((t) => t.id === msg.id);
    if (existing) {
      // Toggle off
      setTranslatedMessages((prev) => prev.filter((t) => t.id !== msg.id));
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
      setTranslatedMessages((prev) => [...prev, { id: msg.id, text: data.translated }]);
    }
    setTranslatingId(null);
  };

  const handleDeleteMessage = async (msgId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    await supabase
      .from("messages")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", msgId)
      .eq("sender_id", user?.id);
  };

  const handleUnmatch = async () => {
    if (!activeMatch || !user) return;
    const { error } = await supabase
      .from("matches")
      .update({ status: "unmatched", unmatched_at: new Date().toISOString(), unmatched_by: user.id })
      .eq("id", activeMatch.id);
    if (!error) {
      setMatches((prev) => prev.filter((m) => m.id !== activeMatch.id));
      setActiveMatch(null);
      toast("Unmatched");
    }
  };

  const msgById = (id: string | undefined) => id ? messages.find((m) => m.id === id) : undefined;
  const getTranslation = (id: string) => translatedMessages.find((t) => t.id === id)?.text;

  // Notify parent when chat opens/closes for full-screen mode
  useEffect(() => {
    onChatOpen?.(!!activeMatch);
  }, [activeMatch, onChatOpen]);

  if (activeMatch) {
    const matchPhoto = getPhoto(activeMatch.profile.photos, 0);
    return (
      <div className="flex flex-col h-full bg-white" style={{ height: '100%' }}>
        {/* Chat header — full screen, no extra padding for nav */}
        <header className="flex items-center gap-3 px-4 pt-12 pb-3 bg-white border-b border-gray-100 shadow-sm">
          <button onClick={() => { setActiveMatch(null); loadMatches(); }} className="p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="Back">
            <ArrowLeft size={22} className="text-gray-700" />
          </button>
          <img src={matchPhoto} alt={activeMatch.profile.name} className="w-10 h-10 rounded-full object-cover" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-gray-900 truncate">{activeMatch.profile.name}</h3>
              {activeMatch.profile.verified && <BadgeCheck size={15} className="text-blue-500 flex-shrink-0" />}
            </div>
            {isTyping ? (
              <p className="text-xs text-purple-500 font-medium flex items-center gap-1">
                <span className="flex gap-0.5">
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </span>
                typing...
              </p>
            ) : activeMatch.profile.isOnline ? (
              <p className="text-xs text-green-500 font-medium">Online now</p>
            ) : (
              <p className="text-xs text-gray-400">{activeMatch.profile.lastSeen || "Offline"}</p>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors" aria-label="Call">
              <Phone size={20} className="text-purple-600" />
            </button>
            <button
              onClick={() => {
                const yes = confirm("Unmatch with " + activeMatch.profile.name + "?");
                if (yes) handleUnmatch();
              }}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label="More"
            >
              <MoreVertical size={20} className="text-gray-500" />
            </button>
          </div>
        </header>

        {/* Match banner */}
        <div className="gradient-brand-soft px-4 py-2 flex items-center gap-2 border-b border-purple-100">
          <Heart size={14} className="text-pink-500 fill-pink-500 flex-shrink-0" />
          <p className="text-xs text-purple-700 font-medium">
            You matched with <span className="font-bold">{activeMatch.profile.name}</span>!
            {activeMatch.profile.country && ` · ${activeMatch.profile.country}`}
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="text-3xl mb-2">👋</div>
              <p className="text-sm text-gray-400">Say hello to {activeMatch.profile.name}!</p>
            </div>
          )}
          {messages.map((msg) => {
            const isMe = msg.senderId === "me";
            const replied = msgById(msg.replyTo);
            const translation = getTranslation(msg.id);
            const isTranslating = translatingId === msg.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"} items-end gap-2 group`}>
                {!isMe && (
                  <img src={matchPhoto} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                )}
                <div className={`max-w-[72%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-0.5`}>
                  {/* Reply reference */}
                  {replied && (
                    <div className={`text-[11px] px-3 py-1 rounded-xl border-l-2 border-purple-400 bg-purple-50 text-gray-500 max-w-full truncate ${isMe ? "self-end" : "self-start"}`}>
                      {replied.text}
                    </div>
                  )}
                  <div className={`px-4 py-2.5 rounded-2xl text-sm relative ${isMe
                    ? "gradient-brand text-white rounded-br-sm"
                    : "bg-gray-100 text-gray-800 rounded-bl-sm"
                  }`}>
                    {msg.text}
                    {msg.editedAt && (
                      <span className="text-[10px] opacity-60 ml-1">edited</span>
                    )}
                  </div>
                  {/* Translation */}
                  {translation && (
                    <div className={`text-[11px] px-3 py-1.5 rounded-xl border border-blue-100 bg-blue-50 text-blue-700 max-w-full ${isMe ? "self-end" : "self-start"}`}>
                      <span className="text-[9px] font-bold uppercase tracking-wide text-blue-400 block mb-0.5">Translated</span>
                      {translation}
                    </div>
                  )}
                  <div className={`flex items-center gap-1 ${isMe ? "flex-row-reverse" : ""}`}>
                    <span className="text-[10px] text-gray-400 px-1">{msg.timestamp}</span>
                    {isMe && (
                      <span className="text-[10px] text-gray-400">
                        {msg.status === "sending" ? "..." :
                         msg.read ? <CheckCheck size={12} className="text-purple-400" /> :
                         <Check size={12} className="text-gray-400" />}
                      </span>
                    )}
                  </div>
                </div>
                {/* Actions */}
                <div className={`hidden group-hover:flex items-center gap-0.5 flex-col ${isMe ? "order-first" : ""}`}>
                  <button
                    onClick={() => setReplyTo(msg)}
                    className="p-1.5 hover:bg-gray-100 rounded-full"
                    aria-label="Reply"
                  >
                    <Reply size={13} className="text-gray-400" />
                  </button>
                  <button
                    onClick={() => handleTranslate(msg)}
                    disabled={isTranslating}
                    className="p-1.5 hover:bg-blue-50 rounded-full"
                    aria-label="Translate"
                    title="Translate message"
                  >
                    {isTranslating ? (
                      <div className="w-3 h-3 border border-blue-400 border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Languages size={13} className={translation ? "text-blue-500" : "text-gray-400"} />
                    )}
                  </button>
                  {isMe && (
                    <button
                      onClick={() => handleDeleteMessage(msg.id)}
                      className="p-1.5 hover:bg-red-50 rounded-full"
                      aria-label="Delete"
                    >
                      <Trash2 size={13} className="text-red-400" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing indicator bubble */}
          {isTyping && (
            <div className="flex justify-start items-end gap-2">
              <img src={matchPhoto} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
              <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Reply preview */}
        {replyTo && (
          <div className="mx-4 mb-1 flex items-center justify-between bg-purple-50 rounded-xl px-3 py-2 border-l-2 border-purple-400">
            <div className="flex items-center gap-2 min-w-0">
              <Reply size={14} className="text-purple-400 flex-shrink-0" />
              <span className="text-xs text-gray-500 truncate">{replyTo.text}</span>
            </div>
            <button onClick={() => setReplyTo(null)} className="p-1 ml-2 flex-shrink-0">
              <ChevronDown size={14} className="text-gray-400" />
            </button>
          </div>
        )}

        {/* Input — no bottom padding since nav is hidden in full screen chat */}
        <div className="px-4 py-3 border-t border-gray-100 bg-white" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))' }}>
          <div className="flex items-center gap-2 bg-gray-100 rounded-2xl px-4 py-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={() => toast("Image sharing coming soon!")}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-gray-400 hover:text-purple-500 transition-colors"
              aria-label="Attach image"
            >
              <ImageIcon size={18} />
            </button>
            <input
              type="text"
              value={newMessage}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder={`Message ${activeMatch.profile.name}...`}
              className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!newMessage.trim() || sending}
              className="w-9 h-9 gradient-brand rounded-full flex items-center justify-center disabled:opacity-40 transition-opacity hover:opacity-90 flex-shrink-0"
              aria-label="Send"
            >
              <Send size={16} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      <header className="px-5 pt-12 pb-4 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900">Messages</h1>
            {totalUnread > 0 && (
              <p className="text-sm text-purple-600 font-medium">{totalUnread} unread</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 bg-gray-100 rounded-2xl px-4 py-3">
          <Search size={18} className="text-gray-400 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search matches..."
            className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
          />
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
          {/* New Matches row */}
          <div className="px-5 py-3">
            <p className="text-sm font-semibold text-gray-700 mb-3">New Matches</p>
            <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
              {matches.slice(0, 10).map((match, idx) => (
                <button
                  key={match.id}
                  onClick={() => setActiveMatch(match)}
                  className="flex flex-col items-center gap-1.5 flex-shrink-0"
                >
                  <div className="relative">
                    <div className={`p-0.5 rounded-full ${match.unread > 0 ? "gradient-brand" : "bg-gray-200"}`}>
                      <img
                        src={getPhoto(match.profile.photos, idx)}
                        alt={match.profile.name}
                        className="w-14 h-14 rounded-full object-cover border-2 border-white"
                      />
                    </div>
                    {match.profile.isOnline && (
                      <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full" />
                    )}
                  </div>
                  <span className="text-xs text-gray-600 font-medium max-w-[60px] truncate">{match.profile.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="h-px bg-gray-100 mx-5" />

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
            {filtered.map((match, idx) => (
              <button
                key={match.id}
                onClick={() => setActiveMatch(match)}
                className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors text-left"
              >
                <div className="relative flex-shrink-0">
                  <img src={getPhoto(match.profile.photos, idx)} alt={match.profile.name} className="w-14 h-14 rounded-full object-cover" />
                  {match.profile.isOnline && (
                    <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-green-400 border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-gray-900 text-sm">{match.profile.name}</span>
                      {match.profile.verified && <BadgeCheck size={13} className="text-blue-500" />}
                      {match.profile.country && <span className="text-xs text-gray-400">{match.profile.country}</span>}
                    </div>
                    <span className="text-xs text-gray-400">{match.lastMessageTime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate max-w-[200px] ${match.unread > 0 ? "text-gray-900 font-medium" : "text-gray-400"}`}>
                      {match.lastMessage || "Say hello! 👋"}
                    </p>
                    {match.unread > 0 && (
                      <span className="gradient-brand text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 ml-2">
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
