import { describe, expect, it, vi } from "vitest";
import { NetworkFirst, NetworkOnly } from "serwist";

import { purgeCachedStaffPages, secureRuntimeCaching } from "@/lib/pwa-runtime-caching";

describe("secureRuntimeCaching", () => {
  it("requests the current same-origin manifest even when a generic cache rule matches it", () => {
    const [rule] = secureRuntimeCaching([{ matcher: /.*/, handler: new NetworkFirst() }]);
    const matcher = rule!.matcher as (ctx: { url: URL; sameOrigin: boolean }) => boolean;

    expect(matcher({ url: new URL("https://example.com/manifest.webmanifest"), sameOrigin: true })).toBe(true);
    expect(matcher({ url: new URL("https://example.com/manifest.webmanifest?v=2"), sameOrigin: true })).toBe(true);
    expect(matcher({ url: new URL("https://unrelated.test/manifest.webmanifest"), sameOrigin: false })).toBe(false);
    expect(rule!.handler).toBeInstanceOf(NetworkOnly);
  });

  it("never caches Flash Anzan pages, results or RSC prefetches across roles", () => {
    const rule = secureRuntimeCaching([])[0]!;
    const matcher = rule.matcher as (ctx: {
      url: URL;
      sameOrigin: boolean;
    }) => boolean;
    for (const path of [
      "/guardian?_rsc=next",
      "/student/smart-coach",
      "/student/flash-anzan",
      "/student/flash-anzan/attempt?_rsc=next",
      "/teacher/flash-anzan",
      "/teacher/flash-anzan/sets/test/play",
      "/admin/flash-anzan/sets/test?_rsc=prefetch",
    ])
      expect(
        matcher({
          url: new URL(path, "https://example.com"),
          sameOrigin: true,
        }),
      ).toBe(true);
    expect(
      matcher({
        url: new URL("https://example.com/student/practice"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(
      matcher({
        url: new URL("https://example.com/teacher-tools"),
        sameOrigin: true,
      }),
    ).toBe(false);
    expect(
      matcher({
        url: new URL("https://unrelated.test/student/flash-anzan"),
        sameOrigin: false,
      }),
    ).toBe(false);
    expect(rule.handler).toBeInstanceOf(NetworkOnly);
  });
  it("prepends network-only rules for API and RSC data routes", () => {
    const rules = secureRuntimeCaching([
      {
        matcher: /.*/,
        handler: new NetworkOnly(),
      },
    ]);

    expect(rules).toHaveLength(2);
    expect(rules[0]?.matcher).toBeTypeOf("function");

    const apiMatcher = rules[0]!.matcher as (ctx: {
      url: URL;
      sameOrigin: boolean;
    }) => boolean;

    expect(
      apiMatcher({
        url: new URL("https://example.com/api/auth/session"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(
      apiMatcher({
        url: new URL("https://example.com/_next/data/build/student.json"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(
      apiMatcher({
        url: new URL("https://example.com/student"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(
      apiMatcher({
        url: new URL("https://example.com/account?_rsc=1"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(rules[0]?.handler).toBeInstanceOf(NetworkOnly);
    expect(
      apiMatcher({
        url: new URL("https://example.com/student/homework?_rsc=new"),
        sameOrigin: true,
      }),
    ).toBe(true);
    expect(
      apiMatcher({
        url: new URL("https://unrelated.test/student/homework"),
        sameOrigin: false,
      }),
    ).toBe(false);
  });

  it("keeps Teacher and Institute Admin pages out of runtime caches", () => {
    const [rule] = secureRuntimeCaching([{ matcher: /.*/, handler: new NetworkFirst() }]);
    const matcher = rule!.matcher as (ctx: { url: URL; sameOrigin: boolean }) => boolean;
    for (const path of ["/teacher", "/teacher/students?_rsc=next", "/teacher/groups/group/homework/review", "/teacher/reports", "/admin", "/admin/students?_rsc=next", "/admin/reports"]) {
      expect(matcher({ url: new URL(path, "https://example.com"), sameOrigin: true })).toBe(true);
    }
    expect(matcher({ url: new URL("https://unrelated.test/teacher"), sameOrigin: false })).toBe(false);
    expect(rule!.handler).toBeInstanceOf(NetworkOnly);
  });

  it("purges only same-origin Teacher and Institute Admin page entries", async () => {
    const dashboard = new Request("https://example.com/teacher");
    const review = new Request("https://example.com/teacher/groups/group/homework/review?_rsc=next", { headers: { RSC: "1" } });
    const publicPage = new Request("https://example.com/login");
    const admin = new Request("https://example.com/admin/reports?_rsc=next");
    const otherOrigin = new Request("https://unrelated.test/teacher");
    const html = { keys: async () => [dashboard, publicPage], delete: vi.fn() };
    const rsc = { keys: async () => [review, admin, otherOrigin], delete: vi.fn() };
    const storage = { keys: async () => ["others", "pages-rsc"], open: async (name: string) => name === "others" ? html : rsc };
    await purgeCachedStaffPages(storage as unknown as CacheStorage, "https://example.com");
    expect(html.delete.mock.calls).toEqual([[dashboard]]);
    expect(rsc.delete.mock.calls).toEqual([[review], [admin]]);
  });
});
