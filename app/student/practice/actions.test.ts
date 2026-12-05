import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "@/lib/permissions";
import { getPracticeSubmissionStatusAction } from "./actions";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  can: vi.fn(),
  findSession: vi.fn(),
  submit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/server/permissions", () => ({ can: mocks.can }));
vi.mock("@/server/practice", () => ({ submitPracticeSession: mocks.submit }));
vi.mock("@/lib/prisma", () => ({ prisma: { practiceSession: { findFirst: mocks.findSession } } }));

describe("practice submission receipt", () => {
  const student = { id: "student", instituteId: "institute", role: "STUDENT" };

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireUser.mockResolvedValue(student);
  });

  it("checks only the saved status within the signed-in student's institute", async () => {
    mocks.can.mockResolvedValue(true);
    mocks.findSession.mockResolvedValue({ status: "COMPLETED" });

    await expect(getPracticeSubmissionStatusAction("session")).resolves.toBe("COMPLETED");
    expect(mocks.can).toHaveBeenCalledExactlyOnceWith(student, PERMISSIONS.STUDENT_PRACTICE_SUBMIT);
    expect(mocks.findSession).toHaveBeenCalledExactlyOnceWith({
      where: { id: "session", studentId: student.id, instituteId: student.instituteId },
      select: { status: true },
    });
    expect(mocks.submit).not.toHaveBeenCalled();
  });

  it("returns no receipt and does not query an attempt without submit permission", async () => {
    mocks.can.mockResolvedValue(false);

    await expect(getPracticeSubmissionStatusAction("session")).resolves.toBeNull();
    expect(mocks.findSession).not.toHaveBeenCalled();
  });
});
