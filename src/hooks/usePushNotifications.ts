import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export function usePushNotifications() {
  const { user } = useAuth();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const sw = "serviceWorker" in navigator;
    const push = "PushManager" in window;
    const notif = "Notification" in window;
    setSupported(sw && push && notif);
    if (notif) setPermission(Notification.permission);
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!supported || !user) return false;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result === "granted";
    } catch {
      return false;
    }
  }, [supported, user]);

  const showLocalNotification = useCallback((title: string, options?: NotificationOptions) => {
    if (permission !== "granted") return;
    try {
      new Notification(title, {
        icon: "/icons/icon-192x192.png",
        badge: "/icons/icon-72x72.png",
        ...options,
      });
    } catch {}
  }, [permission]);

  return { permission, supported, requestPermission, showLocalNotification };
}
