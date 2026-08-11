import { useState, useEffect } from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";

export default function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showReconnect, setShowReconnect] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnect(true);
      setTimeout(() => setShowReconnect(false), 3000);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline && !showReconnect) return null;

  return (
    <div className={`fixed top-0 left-0 right-0 z-[200] flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold transition-all duration-300 ${
      isOnline
        ? "bg-green-500 text-white"
        : "bg-gray-800 text-white"
    }`}>
      {isOnline ? (
        <>
          <Wifi size={15} />
          Back online!
        </>
      ) : (
        <>
          <WifiOff size={15} />
          You're offline — check your connection
          <button
            onClick={() => window.location.reload()}
            className="ml-2 p-1 hover:bg-white/20 rounded transition-colors"
          >
            <RefreshCw size={13} />
          </button>
        </>
      )}
    </div>
  );
}
