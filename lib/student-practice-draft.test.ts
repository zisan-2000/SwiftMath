// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPracticeDrafts,
  practiceDraftKey,
  readPracticeDraft,
  savePracticeDraft,
} from "./student-practice-draft";

beforeEach(() => sessionStorage.clear());

describe("practice draft isolation", () => {
  const key = practiceDraftKey("school", "student", "session");
  it("restores signed answers for the same account and question list", () => {
    savePracticeDraft(sessionStorage, key, {
      q1: "-25",
      old: "19",
      q2: "Infinity",
    });
    expect(readPracticeDraft(sessionStorage, key, ["q1", "q2"])).toEqual({
      q1: "-25",
    });
    for (const unrelated of [
      practiceDraftKey("school", "another-student", "session"),
      practiceDraftKey("school", "student", "another-session"),
      practiceDraftKey("another-school", "student", "session"),
    ])
      expect(readPracticeDraft(sessionStorage, unrelated, ["q1"])).toEqual({});
  });
  it("purges expired or malformed values and clears drafts at logout", () => {
    sessionStorage.setItem(
      key,
      JSON.stringify({ updatedAt: 1, answers: { q1: "9" } }),
    );
    expect(readPracticeDraft(sessionStorage, key, ["q1"], 86_400_002)).toEqual(
      {},
    );
    expect(sessionStorage.getItem(key)).toBeNull();
    sessionStorage.setItem(key, "<invalid>");
    expect(readPracticeDraft(sessionStorage, key, ["q1"])).toEqual({});
    savePracticeDraft(sessionStorage, key, { q1: "9" });
    sessionStorage.setItem("unrelated", "keep");
    clearPracticeDrafts(sessionStorage);
    expect(sessionStorage.getItem(key)).toBeNull();
    expect(sessionStorage.getItem("unrelated")).toBe("keep");
  });
});
