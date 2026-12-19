import { afterEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { POST } from "./route";
import { forget, redeem } from "@/server/coach-pass";
vi.mock("@/server/coach-pass", () => ({ redeem: vi.fn(), forget: vi.fn() }));
const origin = "https://lab.example.test";
function submit(body: string, from = origin) {
  vi.stubEnv("BETTER_AUTH_URL", origin);
  return POST(
    new NextRequest(origin + "/guardian/session", {
      method: "POST",
      headers: {
        origin: from,
        cookie: "coach-pass=old",
        "content-type": "application/x-www-form-urlencoded",
      },
      body,
    }),
  );
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("rejects cross-site forms without consuming a code", async () => {
  expect(
    (await submit("code=token", "https://other.example.test")).status,
  ).toBe(403);
  expect(redeem).not.toHaveBeenCalled();
  expect(forget).not.toHaveBeenCalled();
});
it("redirects only after setting a private read-only passport cookie", async () => {
  vi.mocked(redeem).mockResolvedValueOnce("new");
  const r = await submit("code=demo");
  expect(r.status).toBe(303);
  expect(r.headers.get("location")).toBe("/guardian");
  expect(r.headers.get("cache-control")).toContain("no-store");
  if (!(r instanceof NextResponse)) throw Error("Expected a session redirect");
  expect(r.cookies.get("coach-pass")).toMatchObject({
    httpOnly: true,
    secure: true,
    path: "/guardian",
    sameSite: "strict",
    maxAge: 86400,
  });
  expect(forget).toHaveBeenCalledWith("old");
});
it("invalid codes cannot replace an active session and logout revokes it", async () => {
  vi.mocked(redeem).mockResolvedValueOnce(null);
  const r = await submit("code=expired");
  expect(r.headers.get("location")).toBe("/guardian?invalid=1");
  expect(r.headers.has("set-cookie")).toBe(false);
  const out = await submit("close=1");
  if (!(out instanceof NextResponse)) throw Error("Expected a logout redirect");
  expect(out.cookies.get("coach-pass")?.maxAge).toBe(0);
  expect(forget).toHaveBeenCalledWith("old");
});
