import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUser, findActive, can, review } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  findActive: vi.fn(),
  can: vi.fn(),
  review: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/session", () => ({ getCurrentUser }));
vi.mock("@/lib/prisma", () => ({ prisma: { user: { findFirst: findActive } } }));
vi.mock("@/server/permissions", () => ({ can }));
vi.mock("@/server/homework", () => ({
  HomeworkError: class HomeworkError extends Error {},
  reviewHomeworkSubmission: review,
}));

import { HomeworkError } from "@/server/homework";
import { POST } from "./route";

const teacherId = "teacher-one";
const instituteId = "institute-one";
const teacher = { id: teacherId, instituteId, role: "TEACHER" };
const expectedUpdatedAt = "2026-12-11T12:00:00.000Z";
const form = {
  teacherId, instituteId, expectedUpdatedAt, submissionId: "submission-one",
  status: "APPROVED", score: "9.25", comment: "Clear place values.",
};

function request(fields = form, origin = "https://classroom.test") {
  return new Request("https://classroom.test/api/teacher/homework/review", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("BETTER_AUTH_URL", "https://classroom.test");
  getCurrentUser.mockResolvedValue(teacher);
  can.mockResolvedValue(true);
  findActive.mockResolvedValue({ id: teacherId });
  review.mockResolvedValue({ updatedAt: new Date(expectedUpdatedAt) });
});

describe("draft-safe teacher review transport", () => {
  it("returns session expiration without navigation or a write", async () => {
    getCurrentUser.mockResolvedValue(null);
    const response = await POST(request());
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toMatchObject({ signInRequired: true });
    expect(review).not.toHaveBeenCalled();
  });

  it("refuses a draft opened by a different teacher or institute", async () => {
    const otherTeacher = await POST(request({ ...form, teacherId: "teacher-two" }));
    const otherInstitute = await POST(request({ ...form, instituteId: "institute-two" }));
    expect(otherTeacher.status).toBe(403);
    expect(otherInstitute.status).toBe(403);
    expect(review).not.toHaveBeenCalled();
  });

  it("rejects denied permissions and cross-origin requests", async () => {
    expect((await POST(request(form, "https://untrusted.test"))).status).toBe(403);
    expect(getCurrentUser).not.toHaveBeenCalled();
    can.mockResolvedValue(false);
    expect((await POST(request())).status).toBe(403);
    expect(review).not.toHaveBeenCalled();
  });

  it("uses the signed-in teacher and the draft revision on an explicit retry", async () => {
    expect((await POST(request())).status).toBe(200);
    expect(review).toHaveBeenCalledWith(teacher, {
      submissionId: form.submissionId, expectedUpdatedAt,
      status: "APPROVED", score: 9.25, comment: form.comment,
    });
  });

  it("reports a stale review without pretending that the write succeeded", async () => {
    review.mockRejectedValue(new HomeworkError("Another teacher changed this homework."));
    const response = await POST(request());
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Another teacher changed this homework." });
  });
});
