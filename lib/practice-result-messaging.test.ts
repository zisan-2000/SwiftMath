import { describe, expect, it } from "vitest";

import {
  getPracticeResultMessaging,
  shouldShowPracticeHomeRetryHint,
} from "@/lib/practice-result-messaging";

describe("getPracticeResultMessaging", () => {
  const base = {
    levelName: "Level 2",
    leveledUp: false,
    expired: false,
    isReview: false,
    isChallenge: false,
    isExam: false,
    passed: false,
  };

  it("uses try again copy for a failed timed attempt", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      passed: false,
      isChallenge: false,
    });
    expect(msg.primaryActionLabel).toBe("Try again");
    expect(msg.showRetryPrompt).toBe(true);
    expect(msg.body).toContain("Review your answers");
    expect(msg.body).not.toMatch(/%|stay on/);
  });

  it("explains time expiry on failed expired sessions", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      expired: true,
      passed: false,
    });
    expect(msg.headline).toBe("Time ran out");
    expect(msg.primaryActionLabel).toBe("Try again");
    expect(msg.showRetryPrompt).toBe(true);
  });

  it("uses practice again for a pass without level-up", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      passed: true,
    });
    expect(msg.headline).toBe("You passed!");
    expect(msg.primaryActionLabel).toBe("Practice again");
    expect(msg.showRetryPrompt).toBe(false);
  });

  it("uses challenge again for a cleared challenge", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      isChallenge: true,
      passed: true,
    });
    expect(msg.headline).toBe("Challenge cleared!");
    expect(msg.primaryActionLabel).toBe("Challenge again");
    expect(msg.showRetryPrompt).toBe(false);
    expect(msg.body).not.toContain("%");
  });

  it("uses back to home for a passed exam", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      isExam: true,
      passed: true,
    });
    expect(msg.headline).toBe("Exam passed!");
    expect(msg.primaryActionLabel).toBe("Back to home");
    expect(msg.showRetryPrompt).toBe(false);
  });

  it("uses back to home for a failed exam with one attempt", () => {
    const msg = getPracticeResultMessaging({
      ...base,
      isExam: true,
      passed: false,
    });
    expect(msg.headline).toBe("Exam not passed");
    expect(msg.primaryActionLabel).toBe("Back to home");
    expect(msg.showRetryPrompt).toBe(true);
  });

  it("records the level-up at the attempt without promising an exact retry level", () => {
    const msg = getPracticeResultMessaging({ ...base, passed: true, leveledUp: true });
    expect(msg.body).toBe("This attempt advanced your practice level.");
    expect(msg.primaryActionLabel).toBe("Continue practice");
  });
});

describe("shouldShowPracticeHomeRetryHint", () => {
  it("is true after a failed attempt at the current level", () => {
    expect(
      shouldShowPracticeHomeRetryHint({
        hasLevel: true,
        currentLevelId: "lvl-1",
        lastSession: {
          passed: false,
          mode: "STANDARD",
          status: "COMPLETED",
          levelId: "lvl-1",
        },
      }),
    ).toBe(true);
  });

  it("is false after a pass or review attempt", () => {
    expect(
      shouldShowPracticeHomeRetryHint({
        hasLevel: true,
        currentLevelId: "lvl-1",
        lastSession: {
          passed: true,
          mode: "STANDARD",
          status: "COMPLETED",
          levelId: "lvl-1",
        },
      }),
    ).toBe(false);
  });
});
