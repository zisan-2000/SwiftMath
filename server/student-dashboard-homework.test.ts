import { beforeEach, describe, expect, it, vi } from "vitest";
import { getStudentDashboardHomework } from "./student-dashboard-homework";
import type { HomeworkSubmissionStatus } from "@/lib/generated/prisma/enums";

const findMany = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: { homeworkExpectation: { findMany } } }));

describe("student dashboard homework preview", () => {
  const now = new Date("2026-12-05T10:00:00Z");
  function row(id: string, due: string, opens: string, submission?: HomeworkSubmissionStatus) {
    return {
      id,
      occurrence: { dueAt: new Date(due), opensAt: new Date(opens), schedule: { title: id } },
      submissions: submission ? [{ status: submission }] : [],
    };
  }

  beforeEach(() => findMany.mockReset());

  it("excludes cancelled and archived homework in both limited, tenant-scoped reads", async () => {
    findMany.mockResolvedValue([]);
    await expect(getStudentDashboardHomework("student", "institute", now)).resolves.toEqual([]);
    expect(findMany).toHaveBeenCalledTimes(2);
    for (const [query] of findMany.mock.calls) {
      expect(query.where).toMatchObject({
        studentId: "student",
        instituteId: "institute",
        occurrence: { cancelledAt: null, schedule: { status: { not: "ARCHIVED" } } },
      });
      expect(query.take).toBeLessThanOrEqual(8);
      expect(query.select.submissions).toMatchObject({ take: 1, orderBy: { attemptNumber: "desc" } });
    }
  });

  it("shows actual task statuses and distinguishes a future opening from a deadline", async () => {
    findMany
      .mockResolvedValueOnce([
        row("future", "2026-12-07T12:00:00Z", "2026-12-06T06:00:00Z"),
        row("due", "2026-12-05T18:00:00Z", "2026-12-05T05:00:00Z"),
      ])
      .mockResolvedValueOnce([
        row("pending", "2026-12-04T18:00:00Z", "2026-12-04T05:00:00Z", "SUBMITTED"),
        row("reviewed", "2026-12-03T18:00:00Z", "2026-12-03T05:00:00Z", "APPROVED"),
      ]);

    const result = await getStudentDashboardHomework("student", "institute", now);
    expect(result.map((item) => [item.id, item.status])).toEqual([
      ["due", "Due soon"], ["future", "Upcoming"], ["pending", "Awaiting feedback"], ["reviewed", "Reviewed"],
    ]);
    expect(result[0].timing).toMatchObject({ label: "Due", iso: "2026-12-05T18:00:00.000Z" });
    expect(result[1].timing).toMatchObject({ label: "Opens", iso: "2026-12-06T06:00:00.000Z" });
    expect(result[2].timing).toBeNull();
  });

  it("labels a Dhaka same-day deadline and displays feedback only from a teacher-reviewed submission", async () => {
    findMany
      .mockResolvedValueOnce([row("today", "2026-12-05T17:59:00Z", "2026-12-05T05:00:00Z")])
      .mockResolvedValueOnce([
        {
          ...row("approved", "2026-12-04T18:00:00Z", "2026-12-04T05:00:00Z"),
          submissions: [{ status: "APPROVED", teacherComment: "Clear work." }],
        },
        {
          ...row("pending", "2026-12-03T18:00:00Z", "2026-12-03T05:00:00Z"),
          submissions: [{ status: "SUBMITTED", teacherComment: "Draft note" }],
        },
      ]);

    const [due, reviewed, pending] = await getStudentDashboardHomework("student", "institute", now);
    expect(due).toMatchObject({ status: "Due today", tone: "warning" });
    expect(reviewed.feedback).toBe("Clear work.");
    expect(pending.feedback).toBeUndefined();
  });
});
