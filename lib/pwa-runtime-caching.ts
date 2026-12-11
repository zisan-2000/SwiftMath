import type { RuntimeCaching } from "serwist";
import { NetworkOnly } from "serwist";

function isTeacherPage(pathname: string) {
  return pathname === "/teacher" || pathname.startsWith("/teacher/");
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
          /^\/(student|account)(?:\/|$)/.test(pathname) ||
          isTeacherPage(pathname) ||
          /^\/admin\/flash-anzan(?:\/|$)/.test(pathname)),
      handler: new NetworkOnly(),
    },
    ...baseCache,
  ];
}

export async function purgeCachedTeacherPages(storage: CacheStorage, origin: string) {
  const names = await storage.keys();
  await Promise.all(names.map(async (name) => {
    const cache = await storage.open(name);
    const requests = await cache.keys();
    await Promise.all(requests.map(async (request) => {
      const url = new URL(request.url);
      if (url.origin === origin && isTeacherPage(url.pathname)) {
        await cache.delete(request);
      }
    }));
  }));
}
