// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { PracticeAnswerReview, type PracticeReviewQuestion } from "./practice-answer-review";

describe("saved practice answer review", () => {
  it("distinguishes zero from blank, filters persisted outcomes and expands the worksheet", async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const questions: PracticeReviewQuestion[] = Array.from({ length: 12 }, (_, index) => ({
      id: `q${index}`, index, prompt: "4 − 4", correctAnswer: 0,
      studentAnswer: index < 10 ? 0 : index === 10 ? -1 : null,
      isCorrect: index < 10,
    }));
    const click = (label: string) => {
      const button = [...container.querySelectorAll("button")].find(node => node.textContent?.startsWith(label));
      expect(button).toBeDefined();
      return act(async () => button!.click());
    };
    try {
      await act(async () => root.render(createElement(PracticeAnswerReview, { questions })));
      expect(container.querySelectorAll("li")).toHaveLength(8);
      await click("Show more");
      expect(container.querySelectorAll("li")).toHaveLength(12);
      await click("Incorrect");
      expect(container.querySelectorAll("li")).toHaveLength(1);
      expect(container.querySelector("li")?.getAttribute("data-answer-status")).toBe("incorrect");
      await click("Unanswered");
      expect(container.querySelectorAll("li")).toHaveLength(1);
      expect(container.querySelector("li")?.textContent).toContain("Blank");
      await click("Correct");
      expect(container.querySelectorAll("li")).toHaveLength(8);
      expect(container.querySelector('li dd [aria-hidden="true"]')?.textContent).toBe("0");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });
});
