import { Heart, MessageCircle, X } from "lucide-react";
import type { Profile } from "@/types";

interface MatchModalProps {
  myPhoto: string;
  matchProfile: Profile;
  onClose: () => void;
  onMessage: () => void;
}

export default function MatchModal({ myPhoto, matchProfile, onClose, onMessage }: MatchModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm animate-pop-in">
        {/* Gradient background card */}
        <div className="gradient-brand rounded-3xl p-8 text-center shadow-2xl">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={24} />
          </button>

          {/* Hearts decoration */}
          <div className="flex justify-center mb-4">
            <Heart size={40} className="text-white fill-white animate-float" />
          </div>

          <h2 className="text-white text-3xl font-black mb-1">It's a Match!</h2>
          <p className="text-white/80 text-sm mb-8">
            You and <span className="font-semibold text-white">{matchProfile.name}</span> liked each other
          </p>

          {/* Photos */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <div className="relative">
              {myPhoto ? <img src={myPhoto} alt="You" className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-xl" /> : <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl bg-white/20 flex items-center justify-center text-4xl">👤</div>}
              <span className="absolute -bottom-1 -right-1 bg-green-400 rounded-full p-1 border-2 border-white">
                <Heart size={12} className="text-white fill-white" />
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <Heart size={20} className="text-white fill-white" />
              </div>
            </div>

            <div className="relative">
              {matchProfile.photos[0] ? <img src={matchProfile.photos[0]} alt={matchProfile.name} className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-xl" /> : <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl bg-white/20 flex items-center justify-center text-4xl">👤</div>}
              <span className="absolute -bottom-1 -right-1 bg-green-400 rounded-full p-1 border-2 border-white">
                <Heart size={12} className="text-white fill-white" />
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              onClick={onMessage}
              className="w-full bg-white text-purple-700 font-bold py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 transition-colors shadow-md"
            >
              <MessageCircle size={20} />
              Send a Message
            </button>
            <button
              onClick={onClose}
              className="w-full glass text-white font-semibold py-3 rounded-2xl hover:bg-white/20 transition-colors"
            >
              Keep Swiping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
