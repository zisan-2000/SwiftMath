import { describe, expect, it, vi } from "vitest";

import { findStudentDailyMission } from "./student-daily-mission";

const findFirst = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: { practiceSession: { findFirst } } }));

describe("Daily practice mission", () => {
  it("looks only for a saved Standard result owned by the student in the Dhaka day", async () => {
    const now = new Date("2026-12-09T18:05:00Z");
    findFirst.mockResolvedValueOnce({ id: "owned-result", leveledUp: false });
    await expect(findStudentDailyMission("student-a", "institute-a", now))
      .resolves.toEqual({ id: "owned-result", leveledUp: false });

    expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
      where: {
        studentId: "student-a",
        instituteId: "institute-a",
        mode: "STANDARD",
        status: "COMPLETED",
        submittedAt: { gte: new Date("2026-12-09T18:00:00Z"), lte: now },
      },
      select: { id: true, leveledUp: true },
    }));
  });
});
