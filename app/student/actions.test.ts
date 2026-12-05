import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  startExamSession: vi.fn(),
  redirect: vi.fn((href: string): never => {
    throw new Error(`redirect:${href}`);
  }),
  revalidatePath: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/session", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/server/level-access", () => ({
  LevelAccessError: class LevelAccessError extends Error {},
}));
vi.mock("@/server/scheduled-exam", () => ({
  ScheduledExamError: class ScheduledExamError extends Error {},
  startExamSession: mocks.startExamSession,
}));

import { startExamAction } from "./actions";
import { ScheduledExamError } from "@/server/scheduled-exam";
import { LevelAccessError } from "@/server/level-access";
import { PERMISSIONS } from "@/lib/permissions";

const form = new FormData();
form.set("scheduledExamId", "exam-1");
const learner = { id: "student-1", instituteId: "institute-1" };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requirePermission.mockResolvedValue(learner);
});

describe("Start Exam navigation", () => {
  it("does not catch the successful Next.js redirect exception", async () => {
    mocks.startExamSession.mockResolvedValue("session-1");
    await expect(startExamAction(form)).rejects.toThrow(
      "redirect:/student/practice/session-1",
    );
    expect(mocks.requirePermission).toHaveBeenCalledWith(
      PERMISSIONS.STUDENT_EXAM_START,
    );
    expect(mocks.startExamSession).toHaveBeenCalledWith(learner, "exam-1");
    expect(mocks.redirect).toHaveBeenCalledTimes(1);
  });

  it.each([
    [new LevelAccessError("locked"), "locked"],
    [
      new ScheduledExamError("This exam is not open right now."),
      "This%20exam%20is%20not%20open%20right%20now.",
    ],
    [new Error("database info"), "start-failed"],
  ])("returns a safe dashboard error for %s", async (error, code) => {
    mocks.startExamSession.mockRejectedValue(error);
    await expect(startExamAction(form)).rejects.toThrow(
      `redirect:/student?examError=${code}`,
    );
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("does not start an exam when permission checks fail", async () => {
    mocks.requirePermission.mockRejectedValue(new Error("redirect:/403"));
    await expect(startExamAction(form)).rejects.toThrow("redirect:/403");
    expect(mocks.startExamSession).not.toHaveBeenCalled();
  });
});
