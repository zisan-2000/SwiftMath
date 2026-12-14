// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { FlashPresentation } from "./flash-presentation";
import { FlashStudentPlayer, PreparedFlashPlayer } from "./flash-student-player";
import { FLASH_MIN_DELIVERY_GAP_MS, flashWindows, type FlashSetInput } from "@/lib/flash-anzan";
import type { FlashStudentView } from "@/server/flash-anzan";

const actions = vi.hoisted(() => ({
  state: vi.fn(),
  sequence: vi.fn(),
  start: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("@/app/flash-anzan/actions", () => ({
  flashSequenceAction: actions.sequence,
  flashStateAction: actions.state,
  startFlashAction: actions.start,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: actions.replace }),
}));
const config: FlashSetInput = {
  name: "Daily Flash Practice",
  numberIntervalMs: 1600,
  answerDurationMs: 10000,
  questionGapMs: 5000,
  answerMode: "END",
  soundEnabled: true,
  questions: [{ terms: [4, -2, 7, -1] }, { terms: [5, -3, 7, -2] }],
};
describe("Flash playback and student interruption UI", () => {
  let root: Root,
    container: HTMLDivElement,
    now: number,
    frames: Map<number, FrameRequestCallback>,
    nextId: number,
    beeps: number;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    now = 0;
    frames = new Map();
    nextId = 0;
    beeps = 0;
    window.history.replaceState(null, "", "/");
    vi.clearAllMocks();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      const id = ++nextId;
      frames.set(id, callback);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    vi.stubGlobal(
      "AudioContext",
      class {
        state = "running";
        currentTime = 0;
        destination = {};
        resume = async () => {};
        close = async () => {};
        createOscillator = () => ({
          frequency: { value: 0 },
          connect() {},
          disconnect() {},
          start() {
            beeps++;
          },
          stop() {},
          onended: null,
        });
        createGain = () => ({
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          disconnect() {},
        });
      },
    );
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    actions.state.mockImplementation(async (_id: string, command: unknown) => ({
      ok: true,
      value: {
        ...initial(),
        serverNow: now,
        ...(command === "interrupt" ? { status: "INTERRUPTED" } : {}),
      },
    }));
    actions.sequence.mockResolvedValue({ status: "unavailable" });
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  function initial(): FlashStudentView {
    return {
      id: "attempt",
      name: config.name,
      status: "IN_PROGRESS",
      serverNow: 0,
      serverReceivedAt: 0,
      startedAt: 0,
      answerMode: "END",
      soundEnabled: true,
      windows: flashWindows(config),
      question: {
        position: 0,
        terms: config.questions[0].terms,
        locked: false,
      },
      answers: [
        { position: 0, studentAnswer: null },
        { position: 1, studentAnswer: null },
      ],
      accuracy: 0,
      correctCount: 0,
      qualified: false,
    };
  }
  async function tick(time: number) {
    now = time;
    const pending = [...frames.values()];
    frames.clear();
    await act(async () => pending.forEach((callback) => callback(now)));
  }
  async function click(text: string) {
    const button = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === text,
    );
    expect(button).toBeTruthy();
    await act(async () => button!.click());
  }
  it("teacher shows one signed number in exact order, with independent answer phase and gap", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, { set: config, onExit: () => {} }),
      ),
    );
    await click("Start presentation");
    expect(container.querySelectorAll("input")).toHaveLength(0);
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("ready");
    expect(container.querySelector(".flash-phase-badge")?.textContent).toBe(
      "Countdown",
    );
    for (const [time, text] of [
      [3000, "+4"],
      [4600, "-2"],
      [6200, "+7"],
      [7800, "-1"],
      [9400, "Write your answer"],
      [19400, "Next question…"],
      [24400, "+5"],
    ] as const) {
      await tick(time);
      expect(container.querySelector(".flash-number")?.textContent).toBe(text);
      expect(
        container
          .querySelector(".flash-stage")
          ?.getAttribute("data-flash-phase"),
      ).toBe(time === 9400 ? "writing" : time === 19400 ? "gap" : "numbers");
      if (time === 19400) {
        expect(
          container
            .querySelector(".flash-next-cue")
            ?.getAttribute("data-flash-phase"),
        ).toBe("next");
        expect(
          container.querySelector(".flash-next-cue")?.textContent,
        ).toContain("Question 2");
      }
    }
    expect(beeps).toBe(2);
  });
  it("teacher pause/resume uses the monotonic clock without replaying a beep", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, { set: config, onExit: () => {} }),
      ),
    );
    await click("Start presentation");
    await tick(3000);
    await click("Pause");
    await tick(30000);
    expect(container.querySelector(".flash-number")?.textContent).toBe(
      "Paused",
    );
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("ready");
    expect(container.querySelector(".flash-phase-badge")?.textContent).toBe(
      "Presentation paused",
    );
    await click("Resume");
    await tick(30100);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("numbers");
    expect(beeps).toBe(1);
  });
  it("makes repeated equal numbers distinguishable without extra question beeps", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, {
          set: { ...config, questions: [{ terms: [4, 4, -2] }] },
          onExit: () => {},
        }),
      ),
    );
    await click("Start presentation");
    await tick(3000);
    const first = container.querySelector(".flash-number");
    expect(first?.textContent).toBe("+4");
    expect(container.textContent).toContain("Number 1 / 3");
    await tick(4489);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    await tick(4490);
    expect(container.querySelector("[data-number-gap]")?.textContent?.trim()).toBe("");
    await tick(4600);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    expect(container.querySelector(".flash-number")).not.toBe(first);
    expect(container.textContent).toContain("Number 2 / 3");
    expect(beeps).toBe(1);
  });
  it("EACH and END presentation answer modes are distinct and no student attempt is created", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, {
          set: { ...config, answerMode: "EACH" },
          onExit: () => {},
        }),
      ),
    );
    await click("Start presentation");
    for (const time of [3000, 4600, 6200, 7800, 9400, 19400]) await tick(time);
    expect(container.querySelector(".flash-number")?.textContent).toBe(
      "Answer: 8",
    );
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("reveal");
    for (const time of [24400, 26000, 27600, 29200, 30800, 40800, 45800])
      await tick(time);
    await click("Show final answers");
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("complete");
    expect(
      container.querySelector('[aria-label="Final answers"]')?.textContent,
    ).toContain("1. 8");
    expect(actions.start).not.toHaveBeenCalled();
    expect(actions.state).not.toHaveBeenCalled();
    await click("Replay");
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("ready");
    expect(container.querySelector('[aria-label="Final answers"]')).toBeNull();
  });
  it("fresh start survives React Strict Mode effect replay", async () => {
    await act(async () =>
      root.render(
        createElement(
          StrictMode,
          null,
          createElement(FlashStudentPlayer, { initial: initial(), startClock: { clock: 0, elapsed: 0 } }),
        ),
      ),
    );
    expect(container.textContent).not.toContain("Checking attempt");
    expect(actions.state).not.toHaveBeenCalledWith("attempt", "interrupt");
  });
  it("END presentation finishes in emerald and reveals answers without adding a next-question phase", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, { set: config, onExit: () => {} }),
      ),
    );
    await click("Start presentation");
    for (const time of [
      3000, 4600, 6200, 7800, 9400, 19400, 24400, 26000, 27600, 29200, 30800,
      40800,
    ])
      await tick(time);
    expect(container.querySelector(".flash-next-cue")).toBeNull();
    expect(container.querySelector(".flash-number")?.textContent).toBe(
      "Finishing…",
    );
    await tick(45800);
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("complete");
    expect(
      container.querySelector('[aria-label="Final answers"]')?.textContent,
    ).toContain("1. 8");
    expect(beeps).toBe(2);
    expect(actions.state).not.toHaveBeenCalled();
  });
  it("reuses student phase colors without revealing a correct answer before the server returns it", async () => {
    const each = { ...initial(), answerMode: "EACH" as const };
    actions.state.mockResolvedValue({ ok: true, value: each });
    await act(async () =>
      root.render(createElement(FlashStudentPlayer, { initial: each, startClock: { clock: 0, elapsed: 0 } })),
    );
    expect(container.querySelector(".flash-revealed-answer")).toBeNull();
    for (const time of [3000, 4600, 6200, 7800]) await tick(time);
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("numbers");
    expect(container.querySelector(".flash-revealed-answer")).toBeNull();
    actions.state.mockResolvedValueOnce({
      ok: true,
      value: {
        ...each,
        serverNow: 9400,
        serverReceivedAt: 9400,
        question: { ...each.question!, locked: true },
        answers: [
          { position: 0, studentAnswer: 8, correctAnswer: 8, isCorrect: true },
          each.answers[1],
        ],
      },
    });
    await tick(9400);
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("writing");
    expect(
      container
        .querySelector(".flash-revealed-answer")
        ?.getAttribute("data-flash-phase"),
    ).toBe("reveal");
    expect(
      container.querySelector(".flash-revealed-answer strong")?.textContent,
    ).toBe("8");
    expect(container.querySelectorAll(".flash-revealed-answer")).toHaveLength(
      1,
    );
  });
  it("uses an emerald student result surface only after completion is saved", async () => {
    await act(async () =>
      root.render(
        createElement(FlashStudentPlayer, {
          initial: {
            ...initial(),
            status: "COMPLETED",
            accuracy: 100,
            correctCount: 2,
            qualified: true,
            answers: [
              {
                position: 0,
                studentAnswer: 8,
                correctAnswer: 8,
                isCorrect: true,
              },
              {
                position: 1,
                studentAnswer: 7,
                correctAnswer: 7,
                isCorrect: true,
              },
            ],
          },
        }),
      ),
    );
    expect(
      container
        .querySelector(".flash-result-panel")
        ?.getAttribute("data-flash-phase"),
    ).toBe("complete");
    expect(container.textContent).toContain("100%");
    expect(actions.state).not.toHaveBeenCalled();
  });
  it("refresh interrupts the existing attempt rather than resetting its deadline", async () => {
    await act(async () =>
      root.render(createElement(FlashStudentPlayer, { initial: initial() })),
    );
    expect(actions.state).toHaveBeenCalledWith("attempt", "interrupt");
    expect(container.textContent).toContain("Attempt interrupted");
    expect(
      container
        .querySelector(".flash-result-panel")
        ?.getAttribute("data-flash-phase"),
    ).toBe("ready");
  });
  it("background tab invalidates assessment", async () => {
    await act(async () =>
      root.render(createElement(FlashStudentPlayer, { initial: initial(), startClock: { clock: 0, elapsed: 0 } })),
    );
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    await act(async () =>
      document.dispatchEvent(new Event("visibilitychange")),
    );
    expect(actions.state).toHaveBeenCalledWith("attempt", "interrupt");
  });
  it("a stalled renderer cannot skip several numbers and still qualify", async () => {
    await act(async () =>
      root.render(createElement(FlashStudentPlayer, { initial: initial(), startClock: { clock: 0, elapsed: 0 } })),
    );
    await tick(8000);
    expect(actions.state).toHaveBeenCalledWith("attempt", "interrupt");
  });
  it.each([true, false])("uses only the matching sequence after the graded delivery gap (available: %s)", async (available) => {
    const windows = flashWindows({
      ...config, numberIntervalMs: 500, answerDurationMs: 2000, questionGapMs: 0,
      questions: [{ terms: [7, -3] }, { terms: [-2, -3] }],
    }, FLASH_MIN_DELIVERY_GAP_MS);
    const starting = {
      ...initial(), windows,
      question: { position: 0, terms: [7, -3], locked: false },
    };
    actions.state.mockImplementation(async (_id: string, command: unknown) => ({
      ok: true,
      value: { ...starting, serverNow: now, ...(command === "interrupt" ? { status: "INTERRUPTED" } : {}) },
    }));
    if (available) actions.sequence.mockResolvedValue({ status: "ready", sequence: { position: 1, terms: [-2, -3] } });
    await act(async () => root.render(createElement(FlashStudentPlayer, { initial: starting, startClock: { clock: 0, elapsed: 0 } })));

    for (const time of [3000, 3500, 4000, 5000, 5999]) await tick(time);
    expect(actions.sequence).not.toHaveBeenCalled();
    await tick(6025);
    expect(actions.sequence).toHaveBeenCalledExactlyOnceWith("attempt", 1);
    expect(container.querySelector(".flash-number")?.textContent).toBe("Next question");
    await tick(7000);
    if (available) {
      expect(container.querySelector(".flash-number")?.textContent).toBe("-2");
      expect(container.querySelector("input")).toBeNull();
      expect(actions.state).not.toHaveBeenCalledWith("attempt", "interrupt");
    } else {
      expect(actions.state).toHaveBeenCalledWith("attempt", "interrupt");
      expect(container.textContent).toContain("Attempt interrupted");
      expect(container.querySelector("input")).toBeNull();
    }
  });
  it("preparation and duplicate clicks preserve one Start and render the first round without route or initial sync", async () => {
    let resolve!: (value: unknown) => void;
    actions.start.mockReturnValue(new Promise((r) => { resolve = r; }));
    await act(async () => root.render(createElement(PreparedFlashPlayer, {
      recipientId: "recipient", name: config.name, unavailable: false,
    })));
    expect(container.textContent).toContain("Switching away, refreshing or leaving");
    expect(actions.start).not.toHaveBeenCalled();
    await act(async () => {
      container.querySelector("button")!.click();
      container.querySelector("button")!.click();
    });
    expect(actions.start).toHaveBeenCalledExactlyOnceWith("recipient");
    await act(async () => resolve({ ok: true, value: { id: "attempt", fresh: true, initial: initial() } }));
    expect(actions.replace).not.toHaveBeenCalled();
    expect(actions.state).not.toHaveBeenCalled();
    await tick(3000);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    expect(actions.state).not.toHaveBeenCalled();
  });
  it("does not render a late first slot or grant playback after a genuine startup interruption", async () => {
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: initial(), startClock: { clock: 0, elapsed: 4600 },
    })));
    expect(actions.state).toHaveBeenCalledExactlyOnceWith("attempt", "interrupt");
    expect(container.textContent).toContain("Attempt interrupted");
    expect(container.querySelector("input")).toBeNull();
  });
  it("uses a native reload guard and allows cancellation before a confirmed exit", async () => {
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: initial(), startClock: { clock: 0, elapsed: 0 },
    })));
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    await click("Exit exercise");
    let modal = document.querySelector('[role="dialog"]')!;
    expect(modal.textContent).toContain("The timer keeps running");
    await act(async () => [...modal.querySelectorAll("button")].find((b) => b.textContent === "Keep playing")!.click());
    expect(actions.state).not.toHaveBeenCalled();
    await tick(3000);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    await click("Exit exercise");
    modal = document.querySelector('[role="dialog"]')!;
    await act(async () => [...modal.querySelectorAll("button")].find((b) => b.textContent === "Exit and interrupt")!.click());
    expect(actions.state).toHaveBeenCalledExactlyOnceWith("attempt", "interrupt");
    expect(actions.replace).toHaveBeenCalledWith("/student/flash-anzan");
    const settledUnload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(settledUnload);
    expect(settledUnload.defaultPrevented).toBe(false);
  });
});
