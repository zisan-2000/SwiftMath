import { describe, expect, it } from "vitest";
import { getTeacherSection } from "./teacher-v7-navigation";

describe("Teacher V7 navigation context", () => {
  it.each([
    ["/teacher", "home"],
    ["/teacher/students", "classes"],
    ["/teacher/groups/red/students/one", "classes"],
    ["/teacher/groups/red/performance", "classes"],
    ["/teacher/groups/red/homework/december", "tasks"],
    ["/teacher/groups/red/exams", "tasks"],
    ["/teacher/homework/history", "tasks"],
    ["/teacher/groups/red/analytics", "insights"],
    ["/teacher/groups/red/performance/ranking", "insights"],
    ["/teacher/reports", "insights"],
    ["/teacher/flash-anzan/sets/one/play", "more"],
    ["/teacher/notifications", "more"],
    ["/teacher/activity", "more"],
    ["/admin/homework", null],
    ["/student/homework", null],
  ])("maps %s to %s", (route, section) => expect(getTeacherSection(route)).toBe(section));
});
