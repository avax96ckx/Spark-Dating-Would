import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function PushPermissionPrompt() {
  const { permission, supported, requestPermission } = usePushNotifications();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("spark_push_dismissed") === "true");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!supported || permission !== "default" || dismissed) return;
    // Show after 30 seconds of usage — non-intrusive
    const timer = setTimeout(() => setVisible(true), 30000);
    return () => clearTimeout(timer);
  }, [supported, permission, dismissed]);

  const handleAllow = async () => {
    const granted = await requestPermission();
    setVisible(false);
    if (granted) {
      new Notification("Spark Dating 🔥", {
        body: "You'll be notified when you get a match or message!",
        icon: "/icons/icon-192x192.png",
      });
    }
  };

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    localStorage.setItem("spark_push_dismissed", "true");
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 max-w-sm mx-auto z-50 animate-pop-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-4 flex items-start gap-3">
        <div className="w-10 h-10 gradient-brand rounded-xl flex items-center justify-center flex-shrink-0">
          <Bell size={18} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-sm mb-0.5">Stay in the loop!</p>
          <p className="text-xs text-gray-500 leading-relaxed mb-3">
            Get notified when someone matches with you or sends you a message.
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleAllow}
              className="flex-1 gradient-brand text-white text-xs font-bold py-2 rounded-xl hover:opacity-90 transition-opacity"
            >
              Allow
            </button>
            <button
              onClick={handleDismiss}
              className="px-3 py-2 text-gray-400 text-xs font-medium hover:text-gray-600 transition-colors"
            >
              Not now
            </button>
          </div>
        </div>
        <button onClick={handleDismiss} className="p-1 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0">
          <X size={14} className="text-gray-400" />
        </button>
      </div>
    </div>
  );
}
