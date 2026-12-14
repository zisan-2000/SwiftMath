import { describe, it, expect } from "vitest";
import {
  FLASH_MIN_DELIVERY_GAP_MS,
  calculateFlashAnswer,
  parseFlashSequence,
  validateFlashSet,
  flashFrame,
  flashNumberGapMs,
  flashSequenceReleaseAt,
  flashWindows,
  meetsFlashProgression,
  qualifiesFlash,
  validateFlashRule,
  missedFlashNumber,
} from "./flash-anzan";
export const set = {
  name: "Daily Flash Practice",
  numberIntervalMs: 1600,
  answerDurationMs: 10000,
  questionGapMs: 5000,
  answerMode: "END" as const,
  soundEnabled: true,
  questions: [{ terms: [4, -2, 7, -1] }, { terms: [5, -3, 7, -2] }],
};
it("floors only graded inter-round gaps and bounds release to the final delivery second", () => {
  const exercise = {
    ...set,
    questionGapMs: 0,
    questions: [set.questions[0], { ...set.questions[1], questionGapMs: 1700 }, { terms: [5, -5] }],
  };
  const windows = flashWindows(exercise, FLASH_MIN_DELIVERY_GAP_MS);
  expect(windows.map((window) => window.questionGapMs)).toEqual([1000, 1700, 0]);
  expect(flashSequenceReleaseAt(windows, 1)).toBe(windows[0].answerEnd);
  expect(flashSequenceReleaseAt(windows, 2)).toBe(windows[1].answerEnd + 700);
  expect(flashWindows(exercise)[0].questionGapMs).toBe(0);
  expect(flashWindows({ ...exercise, questions: [exercise.questions[0]] }, FLASH_MIN_DELIVERY_GAP_MS)[0].questionGapMs).toBe(0);
});
const rule = {
  minAccuracy: 80,
  requiredPasses: 2,
  consecutive: true,
  minQuestions: 2,
  maxIntervalMs: 2000,
  requiresApproval: false,
};
describe("Flash Anzan arithmetic, timing and independent eligibility", () => {
  it.each([[200, 70], [500, 75], [1000, 110], [10000, 110]])(
    "keeps %i ms slots intact while blanking for %i ms",
    (interval, gap) => {
      const repeated = { ...set, numberIntervalMs: interval, questions: [{ terms: [5, 1, 1, -4] }] };
      const windows = flashWindows(repeated);
      const start = windows[0].start;
      expect(flashNumberGapMs(interval)).toBe(gap);
      expect(flashFrame(repeated, start + interval - gap - 1)).toMatchObject({ numberIndex: 0, blank: false });
      expect(flashFrame(repeated, start + interval - gap)).toMatchObject({ numberIndex: 0, blank: true });
      expect(flashFrame(repeated, start + interval)).toMatchObject({ numberIndex: 1, blank: false });
      expect(flashFrame(repeated, start + interval * 2 - 1)).toMatchObject({ numberIndex: 1, blank: true });
      expect(flashFrame(repeated, start + interval * 2)).toMatchObject({ numberIndex: 2, blank: false });
      expect(flashFrame(repeated, start + interval * 4 - 1)).toMatchObject({ numberIndex: 3, blank: false });
      expect(flashFrame(repeated, start + interval * 4).phase).toBe("ANSWER_PHASE");
      expect(missedFlashNumber(windows, start - 1, start + interval - gap)).toBe(true);
      expect(missedFlashNumber(windows, start, start + interval - gap)).toBe(false);
    },
  );
  it("detects a missed number without confusing normal phase boundaries", () => {
    const windows = flashWindows(set);
    expect(missedFlashNumber(windows, 0, 3000)).toBe(false);
    expect(missedFlashNumber(windows, 3000, 4600)).toBe(false);
    expect(missedFlashNumber(windows, 3000, 7800)).toBe(true);
    expect(missedFlashNumber(windows, 7800, 9400)).toBe(false);
    expect(missedFlashNumber(windows, 0, 19400)).toBe(true);
    expect(missedFlashNumber(windows, 19400, 24400)).toBe(false);
  });
  it.each([
    [[4, -2, 7, -1], 8],
    [[5, -3, 7, -2], 7],
    [[-4, 2], -2],
    [[4, -4], 0],
    [[999999, 999999], 1999998],
  ])("calculates %j", (terms, answer) =>
    expect(calculateFlashAnswer(terms)).toBe(answer),
  );
  it.each([
    [1],
    [1, NaN],
    [1, Infinity],
    [1, 1.5],
    [1, 1000000],
    Array(51).fill(1),
  ])("rejects invalid sequence %j", (...terms) =>
    expect(() => calculateFlashAnswer(terms)).toThrow(),
  );
  it("parses signed numbers without eval", () => {
    expect(parseFlashSequence("+4, -2 +7 -1")).toEqual([4, -2, 7, -1]);
    expect(() => parseFlashSequence("4; alert(1)")).toThrow();
  });
  it("keeps 1.6s display, 10s answer and 5s gap independent", () => {
    expect(flashWindows(set)[0]).toMatchObject({
      start: 3000,
      answerStart: 9400,
      answerEnd: 19400,
      end: 24400,
    });
    expect(flashWindows(set)[1].start).toBe(24400);
  });
  it("plays every number exactly once in order", () => {
    expect(
      [3000, 4600, 6200, 7800].map((t) => flashFrame(set, t).numberIndex),
    ).toEqual([0, 1, 2, 3]);
  });
  it("has exact phase boundaries", () => {
    expect(
      [0, 3000, 9400, 19400, 24400, 45800].map((t) => flashFrame(set, t).phase),
    ).toEqual([
      "COUNTDOWN",
      "SHOW_NUMBER",
      "ANSWER_PHASE",
      "QUESTION_GAP",
      "SHOW_NUMBER",
      "COMPLETED",
    ]);
  });
  it("supports independent question overrides", () => {
    const q = {
      ...set,
      questions: [
        {
          terms: [1, -1],
          numberIntervalMs: 500,
          answerDurationMs: 2000,
          questionGapMs: 0,
        },
      ],
    };
    expect(flashWindows(q)[0]).toMatchObject({
      answerStart: 4000,
      answerEnd: 6000,
      end: 6000,
    });
  });
  it("reserves a visible reveal window for answer-after-each presentation", () => {
    expect(() =>
      validateFlashSet({ ...set, answerMode: "EACH", questionGapMs: 0 }),
    ).toThrow(/0.5 seconds/);
    expect(
      validateFlashSet({ ...set, answerMode: "EACH", questionGapMs: 500 })
        .questionGapMs,
    ).toBe(500);
  });
  it.each([0, -1, NaN, Infinity, 1.5, 10001])(
    "rejects invalid interval %s",
    (v) =>
      expect(() => validateFlashSet({ ...set, numberIntervalMs: v })).toThrow(),
  );
  it("validates question overrides and duration bounds", () => {
    expect(() =>
      validateFlashSet({
        ...set,
        questions: [{ terms: [1, 2], answerDurationMs: 0 }],
      }),
    ).toThrow();
    expect(() => validateFlashSet({ ...set, questionGapMs: -1 })).toThrow();
  });
  it("validates required fields and safe total duration", () => {
    expect(() => validateFlashSet({ ...set, name: " " })).toThrow();
    expect(() => validateFlashSet({ ...set, questions: [] })).toThrow();
    expect(() =>
      validateFlashSet({
        ...set,
        numberIntervalMs: 10000,
        questions: Array(50).fill({ terms: Array(50).fill(1) }),
      }),
    ).toThrow();
  });
  it("interruptions never qualify", () => {
    expect(qualifiesFlash(set, rule, 100, "INTERRUPTED")).toBe(false);
    expect(qualifiesFlash(set, rule, 80, "COMPLETED")).toBe(true);
  });
  it("checks speed, accuracy and question count", () => {
    expect(qualifiesFlash(set, rule, 79, "COMPLETED")).toBe(false);
    expect(
      qualifiesFlash(
        { ...set, numberIntervalMs: 2500 },
        rule,
        100,
        "COMPLETED",
      ),
    ).toBe(false);
    expect(
      qualifiesFlash(
        { ...set, questions: [set.questions[0]] },
        rule,
        100,
        "COMPLETED",
      ),
    ).toBe(false);
  });
  it("requires consecutive qualifying results when configured", () => {
    expect(meetsFlashProgression([true, false, true], rule)).toBe(false);
    expect(meetsFlashProgression([true, true, false], rule)).toBe(true);
    expect(
      meetsFlashProgression([true, false, true], {
        ...rule,
        consecutive: false,
      }),
    ).toBe(true);
  });
  it("rejects impossible progression rules", () => {
    expect(() => validateFlashRule({ ...rule, minAccuracy: 101 })).toThrow();
    expect(() => validateFlashRule({ ...rule, requiredPasses: 0 })).toThrow();
  });
});
