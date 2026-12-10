"use client";

import { useEffect, type ReactNode } from "react";
import { SerwistProvider } from "@serwist/turbopack/react";

import { SERVICE_WORKER_PATH, shouldRegisterServiceWorker } from "@/lib/pwa";
import { PwaInstallProvider } from "@/components/pwa/pwa-install-provider";

/**
 * Registers the Serwist service worker in production (or dev when
 * NEXT_PUBLIC_ENABLE_PWA_DEV=1). Disables proactive navigation caching
 * so user-specific routes are not prefetched into Cache Storage.
 */
export function PwaShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    function reloadOnReconnect() {
      // A full reload discards a homework photo or review draft held in memory.
      if (!document.querySelector("form[data-homework-upload-pending], form[data-teacher-review-pending]")) {
        window.location.reload();
      }
    }
    window.addEventListener("online", reloadOnReconnect);
    return () => window.removeEventListener("online", reloadOnReconnect);
  }, []);

  return (
    <PwaInstallProvider>
      <SerwistProvider
        swUrl={SERVICE_WORKER_PATH}
        disable={!shouldRegisterServiceWorker()}
        cacheOnNavigation={false}
        reloadOnOnline={false}
      >
        {children}
      </SerwistProvider>
    </PwaInstallProvider>
  );
}
