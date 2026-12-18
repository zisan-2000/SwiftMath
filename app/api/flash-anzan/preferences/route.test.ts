import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "./route";
import { FlashError } from "@/lib/flash-anzan";

const api = vi.hoisted(() => ({ session: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/session", () => ({ getCurrentUser: api.session }));
vi.mock("@/server/flash-anzan", () => ({ saveFlashPreference: api.save }));
const student = { id: "owner", instituteId: "school" };
const preference = { muted: false, volume: 55 };
function request(origin = "https://school.test") {
  return new Request("http://localhost:3000/api/flash-anzan/preferences", {
    method: "PUT", headers: { origin }, body: JSON.stringify(preference),
  });
}

describe("personal Flash audio endpoint", () => {
  beforeEach(() => {
    vi.stubEnv("BETTER_AUTH_URL", "https://school.test");
    api.session.mockResolvedValue(student);
  });
  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
  });
  it("accepts the configured public origin through a reverse proxy", async () => {
    expect((await PUT(request())).status).toBe(204);
    expect(api.save).toHaveBeenCalledWith(student, preference);
  });
  it("rejects forged origins and expired sessions before writing", async () => {
    expect((await PUT(request("https://foreign.test"))).status).toBe(403);
    api.session.mockResolvedValue(null);
    expect((await PUT(request())).status).toBe(401);
    expect(api.save).not.toHaveBeenCalled();
  });
  it("returns an error for unauthorized or invalid preferences", async () => {
    api.save.mockRejectedValue(new FlashError("Denied"));
    expect((await PUT(request())).status).toBe(400);
  });
});
