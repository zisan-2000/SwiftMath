import { describe, expect, it } from "vitest";
import { studentRankingPage } from "./student-ranking-view";

describe("student ranking presentation pages", () => {
  const standings = Array.from({ length: 43 }, (_, index) => ({ rank: index + 1 }));

  it("slices official rows without recalculating position and locates the student's page", () => {
    expect(studentRankingPage(standings, "2", 42)).toEqual({
      page: 2, pageCount: 3, visible: standings.slice(20, 40), start: 20, ownPage: 3,
    });
  });

  it("defaults malformed or missing pages, clamps large numbers, and handles empty standings", () => {
    for (const page of ["-1", "0", "2.5", "1e1", "invalid", undefined]) {
      expect(studentRankingPage(standings, page, -1).page).toBe(1);
    }
    expect(studentRankingPage(standings, "9".repeat(400), -1).page).toBe(3);
    expect(studentRankingPage([], "4", -1)).toEqual({
      page: 1, pageCount: 1, visible: [], start: 0, ownPage: null,
    });
  });
});
