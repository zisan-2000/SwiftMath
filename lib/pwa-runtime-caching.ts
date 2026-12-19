import type { RuntimeCaching } from "serwist";
import { NetworkOnly } from "serwist";

function isStaffWorkspacePage(pathname: string) {
  return /^\/(teacher|admin)(?:\/|$)/.test(pathname);
}

/**
 * Keep the session-aware manifest, private pages, and API responses out of
 * the shared device cache.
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
          /^\/(student|account|guardian)(?:\/|$)/.test(pathname) ||
          isStaffWorkspacePage(pathname)),
      handler: new NetworkOnly(),
    },
    ...baseCache,
  ];
}

export async function purgeCachedStaffPages(storage: CacheStorage, origin: string) {
  const names = await storage.keys();
  await Promise.all(names.map(async (name) => {
    const cache = await storage.open(name);
    const requests = await cache.keys();
    await Promise.all(requests.map(async (request) => {
      const url = new URL(request.url);
      if (url.origin === origin && isStaffWorkspacePage(url.pathname)) {
        await cache.delete(request);
      }
    }));
  }));
}
