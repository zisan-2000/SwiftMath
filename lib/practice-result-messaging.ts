// Student-facing copy for practice results — pass, fail, and retry.

export interface PracticeResultContext {
  passed: boolean;
  expired: boolean;
  isReview: boolean;
  isChallenge: boolean;
  isExam: boolean;
  leveledUp: boolean;
  levelName: string;
}

export interface PracticeResultMessaging {
  /** Short headline under the score. */
  headline: string;
  /** Supporting sentence — includes same-level reassurance on fail. */
  body: string;
  /** Primary action label on the results card. */
  primaryActionLabel: string;
  /** Show the retry encouragement banner (failed timed attempt). */
  showRetryPrompt: boolean;
}

/** Copy for the finished practice results screen. */
export function getPracticeResultMessaging(
  ctx: PracticeResultContext,
): PracticeResultMessaging {
  if (ctx.isReview) {
    return {
      headline: "Review complete",
      body: "Review mode does not change your level. Use it to drill without a timer.",
      primaryActionLabel: "Review again",
      showRetryPrompt: false,
    };
  }

  if (ctx.isExam && ctx.passed) {
    return {
      headline: "Exam passed!",
      body: ctx.leveledUp
        ? "You met the pass mark on this scheduled exam and unlocked the next level."
        : `You passed this scheduled exam on ${ctx.levelName}.`,
      primaryActionLabel: "Back to home",
      showRetryPrompt: false,
    };
  }

  if (ctx.isExam && !ctx.passed) {
    if (ctx.expired) {
      return {
        headline: "Exam time ran out",
        body: "Time ended on this attempt. Use practice to prepare for the next exam.",
        primaryActionLabel: "Back to home",
        showRetryPrompt: true,
      };
    }

    return {
      headline: "Exam not passed",
      body: "Review your answers to see where to practise before the next exam.",
      primaryActionLabel: "Back to home",
      showRetryPrompt: true,
    };
  }

  if (ctx.isChallenge && ctx.passed) {
    return {
      headline: "Challenge cleared!",
      body: "You cleared this challenge in time. Use Standard Practice to work toward level progression.",
      primaryActionLabel: "Challenge again",
      showRetryPrompt: false,
    };
  }

  if (ctx.isChallenge && !ctx.passed) {
    if (ctx.expired) {
      return {
        headline: "Challenge time ran out",
        body: "Time ended on this challenge. Review your answers before your next timed set.",
        primaryActionLabel: "Try challenge again",
        showRetryPrompt: true,
      };
    }

    return {
      headline: "Challenge not cleared",
      body: "Review your answers to see where to improve on your next challenge.",
      primaryActionLabel: "Try challenge again",
      showRetryPrompt: true,
    };
  }

  if (ctx.leveledUp) {
    return {
      headline: "You passed!",
      body: "This attempt advanced your practice level.",
      primaryActionLabel: "Continue practice",
      showRetryPrompt: false,
    };
  }

  if (ctx.passed) {
    return {
      headline: "You passed!",
      body: `Great work on ${ctx.levelName}. Keep practising to build speed and accuracy.`,
      primaryActionLabel: "Practice again",
      showRetryPrompt: false,
    };
  }

  if (ctx.expired) {
    return {
      headline: "Time ran out",
      body: "Time ended on this attempt. Review your answers before your next timed set.",
      primaryActionLabel: "Try again",
      showRetryPrompt: true,
    };
  }

  return {
    headline: "Not passed yet",
    body: "Review your answers to see where to practise before trying again.",
    primaryActionLabel: "Try again",
    showRetryPrompt: true,
  };
}

/** Whether the latest attempt suggests a retry prompt on the practice home. */
export function shouldShowPracticeHomeRetryHint(input: {
  hasLevel: boolean;
  lastSession:
    | {
        passed: boolean;
        mode: "STANDARD" | "REVIEW" | "CHALLENGE" | "EXAM";
        status: "IN_PROGRESS" | "COMPLETED" | "EXPIRED";
        levelId: string;
      }
    | null
    | undefined;
  currentLevelId: string | null | undefined;
}): boolean {
  if (!input.hasLevel || !input.lastSession || !input.currentLevelId) {
    return false;
  }
  if (input.lastSession.mode !== "STANDARD") return false;
  if (input.lastSession.status === "IN_PROGRESS") return false;
  if (input.lastSession.passed) return false;
  return input.lastSession.levelId === input.currentLevelId;
}
