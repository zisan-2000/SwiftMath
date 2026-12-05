import type { RuntimeCaching } from "serwist";
import { NetworkOnly } from "serwist";

/**
 * Keep authenticated student responses, API, and private playback off the
 * shared device cache. Matches documents and RSC URLs.
 */
export function secureRuntimeCaching(
  baseCache: RuntimeCaching[],
): RuntimeCaching[] {
  return [
    {
      matcher: ({ url: { pathname }, sameOrigin }) =>
        sameOrigin &&
        (pathname.startsWith("/api/") ||
          pathname.startsWith("/_next/data/") ||
          /^\/(student|account)(?:\/|$)/.test(pathname) ||
          /^\/(teacher|admin)\/flash-anzan(?:\/|$)/.test(pathname)),
      handler: new NetworkOnly(),
    },
    ...baseCache,
  ];
}
