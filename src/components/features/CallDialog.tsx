import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Mic, MicOff, PhoneOff, PhoneCall, Video } from "lucide-react";
import { supabase } from "@/lib/supabase";

type CallType = "audio" | "video";
type CallStatus = "idle" | "incoming" | "requesting" | "ringing" | "connecting" | "active" | "error";

interface CallSignal {
  callId: string;
  from: string;
  fromName?: string;
  to?: string;
  type?: CallType;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

interface CallDialogProps {
  matchId: string;
  userId: string;
  peerName: string;
  peerId: string;
  initialMode: CallType | null;
  onInitialModeHandled: () => void;
  onClose: () => void;
  initialIncoming?: { callId: string; from: string; fromName?: string; type?: CallType } | null;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }],
};

export default function CallDialog({ matchId, userId, peerName, peerId, initialMode, initialIncoming, onInitialModeHandled, onClose }: CallDialogProps) {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [callType, setCallType] = useState<CallType>("audio");
  const [callerName, setCallerName] = useState(peerName);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [channelReady, setChannelReady] = useState(false);
  const [offerReady, setOfferReady] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const callIdRef = useRef<string | null>(null);
  const remoteOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ringTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusRef = useRef<CallStatus>("idle");
  const isCallerRef = useRef(false);

  const setCallStatus = (next: CallStatus) => {
    statusRef.current = next;
    setStatus(next);
  };

  const sendSignal = useCallback(async (event: string, payload: CallSignal) => {
    const channel = channelRef.current;
    if (!channel) throw new Error("Call connection is not ready. Try again.");
    const result = await channel.send({ type: "broadcast", event, payload });
    if (result !== "ok") throw new Error("Could not send call signal. Check your connection.");
  }, []);

  const stopMedia = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (ringTimeoutRef.current) clearTimeout(ringTimeoutRef.current);
    timerRef.current = null;
    ringTimeoutRef.current = null;
    peerRef.current?.close();
    peerRef.current = null;
    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    remoteStreamRef.current?.getTracks().forEach(track => track.stop());
    remoteStreamRef.current = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    pendingIceRef.current = [];
    remoteOfferRef.current = null;
    setElapsed(0);
    setMuted(false);
    setCameraOff(false);
  }, []);

  const finishCall = useCallback((notifyPeer = false) => {
    const callId = callIdRef.current;
    if (notifyPeer && callId) {
      void sendSignal("call_end", { callId, from: userId }).catch(() => {});
    }
    callIdRef.current = null;
    stopMedia();
    setCallStatus("idle");
    onClose();
  }, [onClose, sendSignal, stopMedia, userId]);

  const flushIce = useCallback(async () => {
    const pc = peerRef.current;
    if (!pc?.remoteDescription) return;
    const queued = pendingIceRef.current.splice(0);
    for (const candidate of queued) {
      try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch { /* stale candidate */ }
    }
  }, []);

  const createPeer = useCallback((stream: MediaStream) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerRef.current = pc;
    stream.getTracks().forEach(track => pc.addTrack(track, stream));
    pc.ontrack = event => {
      const incoming = event.streams[0] || new MediaStream([event.track]);
      if (incoming) {
        remoteStreamRef.current = incoming;
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = incoming;
        if (remoteAudioRef.current) remoteAudioRef.current.srcObject = incoming;
      }
    };
    pc.onicecandidate = event => {
      if (event.candidate && callIdRef.current) {
        void sendSignal("call_ice", {
          callId: callIdRef.current,
          from: userId,
          candidate: event.candidate.toJSON(),
        }).catch(() => {});
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        setCallStatus("active");
        if (!timerRef.current) {
          timerRef.current = setInterval(() => setElapsed(value => value + 1), 1000);
        }
      } else if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
        setErrorText("Call connection was interrupted.");
        setCallStatus("error");
      }
    };
    return pc;
  }, [sendSignal, userId]);

  const acquireMedia = useCallback(async (type: CallType) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("This browser does not support calls. Open Spark using HTTPS in a modern browser.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: type === "video" ? { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } : false,
    });
    localStreamRef.current = stream;
    if (localVideoRef.current) localVideoRef.current.srcObject = stream;
    return stream;
  }, []);

  const acceptOffer = useCallback(async (offer: RTCSessionDescriptionInit, type: CallType) => {
    const stream = await acquireMedia(type);
    const pc = createPeer(stream);
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    await flushIce();
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await sendSignal("call_answer", {
      callId: callIdRef.current!,
      from: userId,
      answer: pc.localDescription?.toJSON(),
    });
    setCallStatus("connecting");
  }, [acquireMedia, createPeer, flushIce, sendSignal, userId]);

  useEffect(() => {
    const channel = supabase.channel(`call:${matchId}`, { config: { private: true } });
    channelRef.current = channel;
    channel
      .on("broadcast", { event: "call_invite" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.to !== userId || signal.from === userId || statusRef.current !== "idle") return;
        callIdRef.current = signal.callId;
        setCallerName(signal.fromName || peerName);
        setCallType(signal.type || "audio");
        setOfferReady(false);
        setCallStatus("incoming");
      })
      .on("broadcast", { event: "call_ready" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (!isCallerRef.current || signal.from === userId || signal.callId !== callIdRef.current || !peerRef.current) return;
        void (async () => {
          try {
            const offer = await peerRef.current!.createOffer();
            await peerRef.current!.setLocalDescription(offer);
            await sendSignal("call_offer", {
              callId: signal.callId,
              from: userId,
              fromName: peerName,
              type: callType,
              offer: peerRef.current!.localDescription?.toJSON(),
            });
          } catch (error) {
            setErrorText(error instanceof Error ? error.message : "Could not start call negotiation.");
            setCallStatus("error");
            stopMedia();
          }
        })();
      })
      .on("broadcast", { event: "call_offer" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.from === userId || signal.callId !== callIdRef.current || !signal.offer || !peerRef.current) return;
        void (async () => {
          try {
            await peerRef.current!.setRemoteDescription(new RTCSessionDescription(signal.offer!));
            await flushIce();
            const answer = await peerRef.current!.createAnswer();
            await peerRef.current!.setLocalDescription(answer);
            await sendSignal("call_answer", {
              callId: signal.callId,
              from: userId,
              answer: peerRef.current!.localDescription?.toJSON(),
            });
            setCallStatus("connecting");
          } catch (error) {
            setErrorText(error instanceof Error ? error.message : "Could not answer call.");
            setCallStatus("error");
            stopMedia();
          }
        })();
      })
      .on("broadcast", { event: "call_answer" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.from === userId || signal.callId !== callIdRef.current || !signal.answer || !peerRef.current) return;
        void peerRef.current.setRemoteDescription(new RTCSessionDescription(signal.answer))
          .then(flushIce)
          .then(() => setCallStatus("connecting"))
          .catch(() => { setErrorText("Could not establish the call."); setCallStatus("error"); });
      })
      .on("broadcast", { event: "call_ice" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.from === userId || signal.callId !== callIdRef.current || !signal.candidate) return;
        if (peerRef.current?.remoteDescription) {
          void peerRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate)).catch(() => {});
        } else {
          pendingIceRef.current.push(signal.candidate);
        }
      })
      .on("broadcast", { event: "call_reject" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.from !== userId && signal.callId === callIdRef.current) {
          setErrorText("The other person declined the call.");
          setCallStatus("error");
          stopMedia();
        }
      })
      .on("broadcast", { event: "call_end" }, ({ payload }) => {
        const signal = payload as CallSignal;
        if (signal.from !== userId && signal.callId === callIdRef.current) {
          setErrorText("The call has ended.");
          setCallStatus("error");
          stopMedia();
        }
      })
      .subscribe((state) => setChannelReady(state === "SUBSCRIBED"));

    return () => {
      stopMedia();
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [matchId, userId, peerName, callType, sendSignal, flushIce, stopMedia]);

  useEffect(() => {
    if (initialMode && channelReady && statusRef.current === "idle") {
      onInitialModeHandled();
      void (async () => {
        try {
          setCallType(initialMode);
          setCallStatus("requesting");
          const stream = await acquireMedia(initialMode);
          const pc = createPeer(stream);
          const callId = crypto.randomUUID();
          callIdRef.current = callId;
          isCallerRef.current = true;
          const inbox = supabase.channel(`call-inbox:${peerId}`, { config: { private: true } });
          await new Promise<void>((resolve, reject) => {
            inbox.subscribe((state, error) => {
              if (state === "SUBSCRIBED") resolve();
              if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") reject(error || new Error("Could not reach your match."));
            });
          });
          const inviteResult = await inbox.send({
            type: "broadcast",
            event: "call_invite",
            payload: { callId, matchId, from: userId, to: peerId, fromName: peerName, type: initialMode },
          });
          await supabase.removeChannel(inbox);
          if (inviteResult !== "ok") throw new Error("Could not notify your match about the call.");
          setCallStatus("ringing");
          ringTimeoutRef.current = setTimeout(() => {
            if (statusRef.current === "ringing") {
              setErrorText("No answer. You can try calling again.");
              setCallStatus("error");
              stopMedia();
            }
          }, 45000);
        } catch (error) {
          setErrorText(error instanceof Error ? error.message : "Could not start call.");
          setCallStatus("error");
          stopMedia();
        }
      })();
    }
  }, [initialMode, channelReady, acquireMedia, createPeer, userId, peerId, peerName, onInitialModeHandled, stopMedia, matchId]);

  useEffect(() => {
    if (!initialIncoming || statusRef.current !== "idle") return;
    callIdRef.current = initialIncoming.callId;
    isCallerRef.current = false;
    setCallerName(initialIncoming.fromName || peerName);
    setCallType(initialIncoming.type || "audio");
    setCallStatus("incoming");
  }, [initialIncoming, peerName]);

  const acceptCall = async () => {
    if (!callIdRef.current) return;
    try {
      setCallStatus("requesting");
      const stream = await acquireMedia(callType);
      createPeer(stream);
      await sendSignal("call_ready", { callId: callIdRef.current, from: userId });
      setCallStatus("connecting");
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : "Could not accept call.");
      setCallStatus("error");
      stopMedia();
    }
  };

  const declineCall = async () => {
    if (callIdRef.current) {
      await sendSignal("call_reject", { callId: callIdRef.current, from: userId }).catch(() => {});
    }
    callIdRef.current = null;
    stopMedia();
    setCallStatus("idle");
    onClose();
  };

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !track.enabled; setMuted(!track.enabled); }
  };
  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = !track.enabled; setCameraOff(!track.enabled); }
  };

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) localVideoRef.current.srcObject = localStreamRef.current;
    if (remoteVideoRef.current && remoteStreamRef.current) remoteVideoRef.current.srcObject = remoteStreamRef.current;
    if (remoteAudioRef.current && remoteStreamRef.current) remoteAudioRef.current.srcObject = remoteStreamRef.current;
  }, [status]);

  if (status === "idle") return null;
  const clock = `${Math.floor(elapsed / 60).toString().padStart(2, "0")}:${(elapsed % 60).toString().padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6">
      <audio ref={remoteAudioRef} autoPlay />
      <div className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] bg-slate-900 border border-white/10 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-900/40 via-slate-900 to-pink-900/30 pointer-events-none" />
        <div className="relative min-h-[70vh] flex flex-col items-center justify-between p-5 sm:p-8 text-white">
          <div className="w-full flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-white/50">Spark {callType} call</p>
              <h2 className="text-xl font-bold mt-1">{status === "incoming" ? `${callerName} is calling` : peerName}</h2>
            </div>
            <span className="text-xs rounded-full bg-white/10 px-3 py-1.5">
              {status === "active" ? clock : status === "ringing" ? "Calling…" : status === "incoming" ? "Incoming" : status === "error" ? "Call ended" : "Connecting…"}
            </span>
          </div>

          {callType === "video" && status !== "incoming" ? (
            <div className="relative w-full flex-1 min-h-[300px] my-5">
              <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full rounded-3xl bg-black object-cover" />
              <video ref={localVideoRef} autoPlay playsInline muted className="absolute right-3 bottom-3 w-28 sm:w-40 aspect-[3/4] rounded-2xl border-2 border-white/30 bg-black object-cover shadow-xl" />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center text-5xl font-black shadow-[0_0_80px_rgba(168,85,247,.25)]">
                {peerName.slice(0, 1).toUpperCase()}
              </div>
              <p className="mt-5 text-white/60 text-sm">{status === "incoming" ? "Want to talk?" : "Keep this window open while calling."}</p>
            </div>
          )}

          {status === "error" && <p role="alert" className="text-sm text-rose-300 text-center mb-3">{errorText}</p>}
          <div className="flex items-center justify-center gap-4">
            {status === "incoming" ? (
              <>
                <button onClick={() => void declineCall()} className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center" aria-label="Decline call"><PhoneOff /></button>
                <button onClick={() => void acceptCall()} className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-400 flex items-center justify-center" aria-label="Accept call"><PhoneCall /></button>
              </>
            ) : status === "error" ? (
              <button onClick={() => finishCall(false)} className="px-6 py-3 rounded-full bg-white/15 hover:bg-white/20 text-sm font-semibold">Close</button>
            ) : (
              <>
                <button onClick={toggleMic} className={`w-12 h-12 rounded-full flex items-center justify-center ${muted ? "bg-rose-600" : "bg-white/15 hover:bg-white/25"}`} aria-label={muted ? "Unmute microphone" : "Mute microphone"}>{muted ? <MicOff /> : <Mic />}</button>
                {callType === "video" && <button onClick={toggleCamera} className={`w-12 h-12 rounded-full flex items-center justify-center ${cameraOff ? "bg-rose-600" : "bg-white/15 hover:bg-white/25"}`} aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}>{cameraOff ? <CameraOff /> : <Camera />}</button>}
                <button onClick={() => finishCall(true)} className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-500 flex items-center justify-center" aria-label="End call"><PhoneOff /></button>
              </>
            )}
          </div>
          <p className="text-[11px] text-white/35 mt-5 text-center">Calls are peer-to-peer. Use a secure HTTPS connection and allow microphone/camera access.</p>
        </div>
      </div>
    </div>
  );
}
