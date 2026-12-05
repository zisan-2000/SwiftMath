import { expect, it, vi } from "vitest";
import { formatDhakaDateTime, formatDhakaRecentTime } from "./dhaka-date-time";
import { buildExamOpenNotification } from "./notifications";

it("uses the Bangladesh day boundary for the same deadline across server timezones", () => {
  const beforeMidnight = new Date("2026-12-04T17:59:00Z");
  const midnight = new Date("2026-12-04T18:00:00Z");
  try {
    vi.stubEnv("TZ", "Pacific/Honolulu");
    expect(formatDhakaDateTime(beforeMidnight)).toMatch(/Dec 4.*11:59/i);
    const nextDay = formatDhakaDateTime(midnight);
    expect(nextDay).toMatch(/Dec 5.*12:00/i);
    vi.stubEnv("TZ", "Pacific/Auckland");
    expect(formatDhakaDateTime(midnight)).toBe(nextDay);
    expect(
      buildExamOpenNotification({
        examTitle: "Exam",
        levelName: "Level",
        closesAt: midnight,
      }).body,
    ).toContain(nextDay);
  } finally {
    vi.unstubAllEnvs();
  }
});

it("uses relative times for recent notifications and keeps the Dhaka date for older updates", () => {
  const date = new Date("2026-12-04T18:00:00Z");
  const time = date.getTime();
  expect(formatDhakaRecentTime(date, time)).toBe("Just now");
  expect(formatDhakaRecentTime(date, time + 2 * 60_000)).toBe("2 minutes ago");
  expect(formatDhakaRecentTime(date, time + 3 * 60 * 60_000)).toBe("3 hours ago");
  expect(formatDhakaRecentTime(date, time + 24 * 60 * 60_000)).toBe(formatDhakaDateTime(date));
  expect(formatDhakaRecentTime(date, time - 1)).toBe(formatDhakaDateTime(date));
});
