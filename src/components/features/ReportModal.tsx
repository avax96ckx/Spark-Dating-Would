import { useState, useEffect } from "react";
import { Flag, X, Shield, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const REPORT_REASONS = [
  "Fake Profile",
  "Scam / Romance Fraud",
  "Harassment",
  "Spam",
  "Inappropriate Content",
  "Underage Concern",
  "Impersonation",
  "Other",
];

interface ReportModalProps {
  targetUserId: string;
  targetName: string;
  onClose: () => void;
}

export default function ReportModal({ targetUserId, targetName, onClose }: ReportModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submit = async () => {
    if (!reason || !user) return;
    setSubmitting(true);
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      reported_id: targetUserId,
      reason,
      details,
      status: "pending",
    });
    if (!error) {
      setSubmitted(true);
    } else {
      toast.error("Failed to submit report");
    }
    setSubmitting(false);
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <div className="relative w-full max-w-lg bg-white rounded-t-3xl p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield size={28} className="text-green-500" />
          </div>
          <h2 className="text-lg font-black text-gray-900 mb-2">Report Submitted</h2>
          <p className="text-sm text-gray-500 mb-6">Our team will review this report within 24 hours. Thank you for keeping Spark safe.</p>
          <button onClick={onClose} className="w-full gradient-brand text-white font-bold py-3.5 rounded-2xl">Done</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white rounded-t-3xl shadow-2xl overflow-hidden">
        <div className="flex justify-center pt-3"><div className="w-10 h-1 bg-gray-200 rounded-full" /></div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" />
            <h2 className="text-base font-black text-gray-900">Report {targetName}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full"><X size={18} className="text-gray-500" /></button>
        </div>

        <div className="px-5 py-4 space-y-4 pb-8">
          <p className="text-sm text-gray-500">What's the issue? We take all reports seriously.</p>

          <div className="space-y-2">
            {REPORT_REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setReason(r)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 text-sm font-medium transition-all text-left ${
                  reason === r ? "border-red-400 bg-red-50 text-red-700" : "border-gray-100 text-gray-700 hover:border-gray-200"
                }`}
              >
                <span>{r}</span>
                {reason === r && <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center"><div className="w-2 h-2 bg-white rounded-full" /></div>}
              </button>
            ))}
          </div>

          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Additional details (optional)..."
            rows={3}
            className="w-full px-4 py-3 bg-gray-50 rounded-2xl text-sm text-gray-700 placeholder-gray-400 outline-none border-2 border-transparent focus:border-red-300 resize-none"
          />

          <button
            onClick={submit}
            disabled={!reason || submitting}
            className="w-full py-4 bg-red-500 text-white font-bold rounded-2xl disabled:opacity-50 hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
          >
            <Flag size={16} />
            {submitting ? "Submitting..." : "Submit Report"}
          </button>
        </div>
      </div>
    </div>
  );
}
