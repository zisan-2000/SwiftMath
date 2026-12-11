import { describe, expect, it } from "vitest";

import {
  formatAuditActionLabel,
  parseAuditActionFilter,
  parseAuditDateRange,
  parseTeacherActivityGroupFilter,
  recentAuditDates,
  teacherActivityHref,
  truncateAuditPrompt,
} from "@/lib/audit-log";
import { AuditAction } from "@/lib/generated/prisma/enums";

describe("truncateAuditPrompt", () => {
  it("leaves short prompts unchanged", () => {
    expect(truncateAuditPrompt("3 + 4")).toBe("3 + 4");
  });

  it("truncates long prompts", () => {
    const long = "1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 + 11 + 12";
    expect(truncateAuditPrompt(long, 20)).toMatch(/…$/);
    expect(truncateAuditPrompt(long, 20).length).toBeLessThanOrEqual(20);
  });
});

describe("formatAuditActionLabel", () => {
  it("returns readable labels", () => {
    expect(formatAuditActionLabel(AuditAction.GROUP_TEACHERS_UPDATED)).toBe("Group teachers updated");
    expect(formatAuditActionLabel(AuditAction.GROUP_QUESTION_DISABLED)).toBe(
      "Disabled (group)",
    );
    expect(formatAuditActionLabel(AuditAction.CURRICULUM_VERSION_BUMPED)).toBe(
      "Curriculum bump",
    );
    expect(
      formatAuditActionLabel(AuditAction.CLASS_PERFORMANCE_RECORDED),
    ).toBe("Class performance recorded");
  });
});

describe("parseAuditActionFilter", () => {
  it("accepts known actions", () => {
    expect(parseAuditActionFilter("QUESTION_PUBLISHED")).toBe(
      AuditAction.QUESTION_PUBLISHED,
    );
  });

  it("rejects unknown values", () => {
    expect(parseAuditActionFilter(undefined)).toBeNull();
    expect(parseAuditActionFilter("NOT_REAL")).toBeNull();
  });
});

describe("activity ranges", () => {
  it("includes both Dhaka calendar dates using an exclusive upper bound", () => {
    expect(parseAuditDateRange("2026-12-01", "2026-12-03")).toEqual({
      gte: new Date("2026-11-30T18:00:00Z"),
      lt: new Date("2026-12-03T18:00:00Z"),
    });
  });

  it("accepts open-ended ranges and rejects invalid or reversed dates", () => {
    expect(parseAuditDateRange(undefined, "2026-12-03")?.lt?.toISOString()).toBe("2026-12-03T18:00:00.000Z");
    expect(parseAuditDateRange("2026-02-30")).toBeNull();
    expect(parseAuditDateRange("2026-12-03", "2026-12-01")).toBeNull();
  });

  it("uses the new Dhaka day at UTC 18:00 for a preset", () => {
    expect(recentAuditDates(7, new Date("2026-12-10T18:00:00Z"))).toEqual({
      from: "2026-12-05",
      to: "2026-12-11",
    });
  });
});

describe("teacherActivityHref", () => {
  it("builds group and page query params", () => {
    expect(teacherActivityHref({ groupId: "grp-1", page: 2 })).toBe(
      "/teacher/activity?group=grp-1&page=2",
    );
    expect(teacherActivityHref()).toBe("/teacher/activity");
  });
});

describe("parseTeacherActivityGroupFilter", () => {
  it("returns a trimmed group id or null", () => {
    expect(parseTeacherActivityGroupFilter("grp-1")).toBe("grp-1");
    expect(parseTeacherActivityGroupFilter(undefined)).toBeNull();
    expect(parseTeacherActivityGroupFilter("  ")).toBeNull();
  });
});
