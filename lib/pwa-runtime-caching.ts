import type { RuntimeCaching } from "serwist";
import { NetworkOnly } from "serwist";

/**
 * Keep the session-aware manifest, authenticated student responses, API, and
 * private playback off the shared device cache.
 */
export function secureRuntimeCaching(
  baseCache: RuntimeCaching[],
): RuntimeCaching[] {
  return [
    {
      matcher: ({ url: { pathname }, sameOrigin }) =>
        sameOrigin &&
        (pathname === "/manifest.webmanifest" ||
          pathname.startsWith("/api/") ||
          pathname.startsWith("/_next/data/") ||
          /^\/(student|account)(?:\/|$)/.test(pathname) ||
          /^\/(teacher|admin)\/flash-anzan(?:\/|$)/.test(pathname)),
      handler: new NetworkOnly(),
    },
    ...baseCache,
  ];
}
