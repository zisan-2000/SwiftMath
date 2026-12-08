"use client";

import { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(listener: () => void) {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

export function StudentConnectionStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className={online ? "sr-only" : "sv-connection"}>
      {!online && <><WifiOff size={16} aria-hidden="true" /> You’re offline. Reconnect to load new information.</>}
    </div>
  );
}
