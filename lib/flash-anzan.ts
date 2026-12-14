/** Flash-only domain values. Never imports the practice/exam engine. */
export type FlashTiming = {
  numberIntervalMs: number;
  answerDurationMs: number;
  questionGapMs: number;
};
export type FlashQuestion = { terms: number[] } & Partial<FlashTiming>;
export type FlashSetInput = FlashTiming & {
  name: string;
  answerMode: "EACH" | "END";
  soundEnabled: boolean;
  questions: FlashQuestion[];
};
export type FlashSnapshot = FlashSetInput & { revision: number };
export type FlashRule = {
  minAccuracy: number;
  requiredPasses: number;
  consecutive: boolean;
  minQuestions: number;
  maxIntervalMs: number;
  requiresApproval: boolean;
};
export class FlashError extends Error {}
export const COUNTDOWN_MS = 3000;
export const FLASH_MIN_DELIVERY_GAP_MS = 1000;

export function integer(
  value: unknown,
  min: number,
  max: number,
  label: string,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    throw new FlashError(
      `${label}: enter a whole number between ${min} and ${max}.`,
    );
  return value;
}
export function calculateFlashAnswer(terms: unknown): number {
  if (!Array.isArray(terms) || terms.length < 2 || terms.length > 50)
    throw new FlashError("Use 2–50 numbers per question.");
  return terms.reduce(
    (sum: number, term: unknown) =>
      sum + integer(term, -999999, 999999, "Number"),
    0,
  );
}
export function parseFlashSequence(text: string): number[] {
  const tokens = text.trim().split(/[\s,]+/);
  if (tokens.some((token) => !/^[+-]?\d+$/.test(token)))
    throw new FlashError(
      "Separate signed whole numbers with spaces or commas, e.g. +4 -2 +7 -1.",
    );
  const terms = tokens.map(Number);
  calculateFlashAnswer(terms);
  return terms;
}
export function timingFor(
  set: FlashTiming,
  question: Partial<FlashTiming>,
): FlashTiming {
  return {
    numberIntervalMs: integer(
      question.numberIntervalMs ?? set.numberIntervalMs,
      200,
      10000,
      "Number interval (ms)",
    ),
    answerDurationMs: integer(
      question.answerDurationMs ?? set.answerDurationMs,
      1000,
      120000,
      "Answer duration (ms)",
    ),
    questionGapMs: integer(
      question.questionGapMs ?? set.questionGapMs,
      0,
      30000,
      "Question gap (ms)",
    ),
  };
}
export function validateFlashSet(value: unknown): FlashSetInput {
  if (!value || typeof value !== "object")
    throw new FlashError("Invalid question set.");
  const v = value as FlashSetInput;
  if (
    typeof v.name !== "string" ||
    !v.name.trim() ||
    v.name.trim().length > 100
  )
    throw new FlashError("Set name must contain 1–100 characters.");
  if (
    !["EACH", "END"].includes(v.answerMode) ||
    typeof v.soundEnabled !== "boolean"
  )
    throw new FlashError("Choose a valid answer mode and sound setting.");
  const timing = timingFor(v, {});
  if (
    !Array.isArray(v.questions) ||
    !v.questions.length ||
    v.questions.length > 50
  )
    throw new FlashError("A set needs 1–50 questions.");
  const questions = v.questions.map((q) => {
    if (!q || typeof q !== "object") throw new FlashError("Invalid question.");
    calculateFlashAnswer(q.terms);
    timingFor(timing, q);
    return {
      terms: [...q.terms],
      ...(q.numberIntervalMs == null
        ? {}
        : { numberIntervalMs: q.numberIntervalMs }),
      ...(q.answerDurationMs == null
        ? {}
        : { answerDurationMs: q.answerDurationMs }),
      ...(q.questionGapMs == null ? {} : { questionGapMs: q.questionGapMs }),
    };
  });
  const result = {
    ...timing,
    name: v.name.trim(),
    answerMode: v.answerMode,
    soundEnabled: v.soundEnabled,
    questions,
  };
  if (
    result.answerMode === "EACH" &&
    result.questions.some((q) => timingFor(result, q).questionGapMs < 500)
  )
    throw new FlashError(
      "Answer-after-each mode needs a question gap of at least 0.5 seconds to show each answer.",
    );
  if (flashWindows(result).at(-1)!.end > 3600000)
    throw new FlashError("A set must finish within one hour.");
  return result;
}
export function validateFlashRule(v: FlashRule): FlashRule {
  if (
    !v ||
    typeof v.consecutive !== "boolean" ||
    typeof v.requiresApproval !== "boolean"
  )
    throw new FlashError("Invalid progression rule.");
  return {
    minAccuracy: integer(v.minAccuracy, 1, 100, "Minimum accuracy"),
    requiredPasses: integer(v.requiredPasses, 1, 20, "Successful attempts"),
    consecutive: v.consecutive,
    minQuestions: integer(v.minQuestions, 1, 50, "Minimum questions"),
    maxIntervalMs: integer(v.maxIntervalMs, 200, 10000, "Maximum interval"),
    requiresApproval: v.requiresApproval,
  };
}
export function flashWindows(set: FlashSetInput, minimumDeliveryGapMs = 0) {
  let cursor = COUNTDOWN_MS;
  return set.questions.map((q, position) => {
    const timing = timingFor(set, q);
    if (position < set.questions.length - 1) {
      timing.questionGapMs = Math.max(timing.questionGapMs, minimumDeliveryGapMs);
    }
    const start = cursor;
    const answerStart = start + q.terms.length * timing.numberIntervalMs;
    const answerEnd = answerStart + timing.answerDurationMs;
    cursor = answerEnd + timing.questionGapMs;
    return { position, start, answerStart, answerEnd, end: cursor, ...timing };
  });
}

type FlashWindow = ReturnType<typeof flashWindows>[number];

/** Blank the end of a slot that is followed by another number. */
export function flashNumberGapMs(interval: number) {
  // Leave room for frame rounding at both ends of the 60–120 ms display target.
  return Math.max(70, Math.min(110, Math.round(interval * 0.15)));
}
export type FlashSequence = { position: number; terms: number[]; playbackToken?: string };
export type FlashPlaybackReceipt = { position: number; token: string };
export type FlashSequenceResponse =
  | { status: "ready"; sequence: FlashSequence }
  | { status: "early"; retryAfterMs: number }
  | { status: "unavailable" };

/** Send later sequences only within the final second of the gap, after the answer deadline. */
export function flashSequenceReleaseAt(windows: FlashWindow[], position: number) {
  if (position === 0) return 0;
  return Math.max(windows[position - 1].answerEnd, windows[position].start - FLASH_MIN_DELIVERY_GAP_MS);
}

export type FlashPhase =
  | "COUNTDOWN"
  | "SHOW_NUMBER"
  | "ANSWER_PHASE"
  | "QUESTION_GAP"
  | "COMPLETED";
export function flashFrame(set: FlashSetInput, elapsed: number) {
  return flashWindowFrame(flashWindows(set), elapsed);
}
export function flashWindowFrame(
  windows: ReturnType<typeof flashWindows>,
  elapsed: number,
) {
  if (elapsed < COUNTDOWN_MS)
    return {
      phase: "COUNTDOWN" as FlashPhase,
      position: 0,
      numberIndex: -1,
      remaining: COUNTDOWN_MS - elapsed,
    };
  const w = windows.find((w) => elapsed < w.end);
  if (!w)
    return {
      phase: "COMPLETED" as FlashPhase,
      position: windows.length - 1,
      numberIndex: -1,
      remaining: 0,
    };
  if (elapsed < w.answerStart) {
    const offset = elapsed - w.start;
    const numberIndex = Math.floor(offset / w.numberIntervalMs);
    const hasNextNumber = w.start + (numberIndex + 1) * w.numberIntervalMs < w.answerStart;
    return {
      phase: "SHOW_NUMBER" as FlashPhase,
      position: w.position,
      numberIndex,
      blank: hasNextNumber && offset % w.numberIntervalMs >= w.numberIntervalMs - flashNumberGapMs(w.numberIntervalMs),
      remaining: w.answerStart - elapsed,
    };
  }
  if (elapsed < w.answerEnd)
    return {
      phase: "ANSWER_PHASE" as FlashPhase,
      position: w.position,
      numberIndex: -1,
      remaining: w.answerEnd - elapsed,
    };
  return {
    phase: "QUESTION_GAP" as FlashPhase,
    position: w.position,
    numberIndex: -1,
    remaining: w.end - elapsed,
  };
}

export const FLASH_READY_LEAD_MS = 800;

/** Presentation cue only. A short gap can share the end of the previous answer window. */
export function flashReadyCue(windows: FlashWindow[], phase: FlashPhase, position: number, elapsed: number) {
  if (phase === "SHOW_NUMBER" || phase === "COMPLETED") return null;
  const upcoming = windows[phase === "COUNTDOWN" ? 0 : position + 1];
  if (!upcoming) return null;
  const remainingMs = upcoming.start - elapsed;
  if (remainingMs <= 0 || (phase !== "COUNTDOWN" && remainingMs > FLASH_READY_LEAD_MS)) return null;
  return { question: upcoming.position + 1, remainingMs };
}

export function qualifiesFlash(
  set: FlashSetInput,
  rule: FlashRule,
  accuracy: number,
  status: string,
) {
  return (
    status === "COMPLETED" &&
    accuracy >= rule.minAccuracy &&
    set.questions.length >= rule.minQuestions &&
    set.questions.every(
      (q) => timingFor(set, q).numberIntervalMs <= rule.maxIntervalMs,
    )
  );
}
export function meetsFlashProgression(
  resultsNewestFirst: boolean[],
  rule: FlashRule,
) {
  return (
    (rule.consecutive
      ? resultsNewestFirst.slice(0, rule.requiredPasses)
      : resultsNewestFirst
    ).filter(Boolean).length >= rule.requiredPasses
  );
}

/** Detect display boundaries crossed without rendering the intervening number.
 * Catch-up must interrupt/pause, never silently skip or replay a sequence. */
export function missedFlashNumber(
  windows: ReturnType<typeof flashWindows>,
  previous: number,
  current: number,
) {
  let boundaries = 0;
  for (const w of windows) {
    const count = Math.round((w.answerStart - w.start) / w.numberIntervalMs);
    for (let index = 0; index < count; index++) {
      const at = w.start + index * w.numberIntervalMs;
      if (at > previous && at <= current) boundaries++;
    }
  }
  const frame = flashWindowFrame(windows, current);
  return (
    boundaries > 1 ||
    (boundaries === 1 &&
      (frame.phase !== "SHOW_NUMBER" || frame.blank))
  );
}
