import { describe, expect, it } from "vitest";
import { NetworkFirst, NetworkOnly } from "serwist";

import { secureRuntimeCaching } from "@/lib/pwa-runtime-caching";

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
        url: new URL("https://example.com/teacher/flash-anzanity"),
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
});
