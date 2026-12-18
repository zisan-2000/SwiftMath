// @vitest-environment jsdom
import { act, createElement, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import { FlashPresentation } from "./flash-presentation";
import { FlashStudentPlayer, PreparedFlashPlayer } from "./flash-student-player";
import { studentFlashAudio } from "./flash-audio";
import { defaultSoundPolicy, resolveMix, soundPreset } from "@/lib/flash-sound";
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
    alerts: { startedAt: number; scheduledEnd?: number; canceledAt?: number; pitches: number[] }[];
  beforeEach(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    now = 0;
    frames = new Map();
    nextId = 0;
    alerts = [];
    window.history.replaceState(null, "", "/");
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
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
        get currentTime() { return now / 1000; }
        destination = {};
        resume = async () => {};
        close = async () => {};
        createOscillator = () => {
          const alert: (typeof alerts)[number] = { startedAt: 0, pitches: [] };
          return {
            frequency: { setValueAtTime(pitch: number) { alert.pitches.push(pitch); }, exponentialRampToValueAtTime() {} },
            connect() {},
            disconnect() {},
            start(time: number) {
              alert.startedAt = Math.round(time * 1000);
              alerts.push(alert);
            },
            stop(time?: number) {
              if (time !== undefined) alert.scheduledEnd = Math.round(time * 1000);
              else if (alert.scheduledEnd !== undefined && now < alert.scheduledEnd) alert.canceledAt = now;
            },
            onended: null,
          };
        };
        createGain = () => ({
          gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          disconnect() {},
        });
      },
    );
    // The real Start click primes the shared audio context before rendering the player.
    studentFlashAudio().close();
    await studentFlashAudio().activate();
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
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 1 READY");
    await tick(2200);
    expect(alerts).toEqual([{ startedAt: 2200, scheduledEnd: 2400, pitches: [660, 990] }]);
    for (const [time, text] of [
      [3000, "+4"],
      [4600, "-2"],
      [6200, "+7"],
      [7800, "-1"],
      [9400, "Write your answer"],
      [19400, "Next question…"],
      [23600, "Next question…"],
      [24400, "+5"],
    ] as const) {
      await tick(time);
      expect(container.querySelector(".flash-number")?.textContent).toBe(text);
      expect(
        container
          .querySelector(".flash-stage")
          ?.getAttribute("data-flash-phase"),
      ).toBe(time === 9400 ? "writing" : time === 19400 || time === 23600 ? "gap" : "numbers");
      expect(container.querySelector(".flash-next-cue")?.textContent).toBe(time === 23600 ? "Question 2 READY" : undefined);
    }
    expect(alerts.map(({ startedAt, scheduledEnd }) => [startedAt, scheduledEnd])).toEqual([[2200, 2400], [23600, 23800]]);
  });
  it("teacher pauses an active alert and resumes without replaying it or shifting elapsed time", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, { set: config, onExit: () => {} }),
      ),
    );
    await click("Start presentation");
    await tick(2200);
    await click("Pause");
    expect(alerts[0].canceledAt).toBe(2200);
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
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 1 READY");
    await tick(30800);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    expect(
      container.querySelector(".flash-stage")?.getAttribute("data-flash-phase"),
    ).toBe("numbers");
    expect(alerts).toHaveLength(1);
  });
  it("makes repeated equal numbers distinguishable while number playback stays silent", async () => {
    await act(async () =>
      root.render(
        createElement(FlashPresentation, {
          set: { ...config, questions: [{ terms: [4, 4, -2] }] },
          onExit: () => {},
        }),
      ),
    );
    await click("Start presentation");
    await tick(2200);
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
    expect(alerts).toHaveLength(1);
  });
  it("shows READY without changing a zero-gap teacher answer window or requiring sound", async () => {
    await act(async () => root.render(createElement(FlashPresentation, {
      set: { ...config, questionGapMs: 0, soundEnabled: false }, onExit: () => {},
    })));
    await click("Start presentation");
    for (const time of [2200, 3000, 4600, 6200, 7800, 9400, 18599]) await tick(time);
    expect(alerts).toHaveLength(0);
    expect(container.querySelector(".flash-next-cue")).toBeNull();
    await click("Sound off");
    await tick(18624);
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 2 READY");
    expect(container.querySelector(".flash-number")?.textContent).toBe("Write your answer");
    expect(alerts[0]).toMatchObject({ startedAt: 18624, scheduledEnd: 18824 });
    await click("Sound on");
    expect(alerts[0].canceledAt).toBe(18624);
    await tick(19400);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+5");
    expect(container.querySelector(".flash-next-cue")).toBeNull();
    expect(alerts).toHaveLength(1);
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
    await tick(23600);
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 2 READY");
    expect(container.querySelector(".flash-number")?.textContent).toBe("Answer: 8");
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
      2200, 3000, 4600, 6200, 7800, 9400, 19400, 23600, 24400, 26000, 27600, 29200, 30800,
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
    expect(alerts).toHaveLength(2);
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

    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 1 READY");
    await tick(2200);
    expect(alerts[0]).toMatchObject({ startedAt: 2200, scheduledEnd: 2400 });
    for (const time of [3000, 3500, 4000, 5000, 5999]) await tick(time);
    expect(actions.sequence).not.toHaveBeenCalled();
    await tick(6025);
    expect(actions.sequence).toHaveBeenCalledExactlyOnceWith("attempt", 1);
    expect(container.querySelector(".flash-number")?.textContent).toBe("Next question");
    await tick(6200);
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 2 READY");
    expect(alerts[1]).toMatchObject({ startedAt: 6200, scheduledEnd: 6400 });
    await tick(7000);
    expect(alerts).toHaveLength(2);
    expect(container.querySelector(".flash-next-cue")).toBeNull();
    if (available) {
      expect(container.querySelector(".flash-number")?.textContent).toBe("-2");
      expect(container.querySelector("input.flash-answer-input")).toBeNull();
      expect(actions.state).not.toHaveBeenCalledWith("attempt", "interrupt");
    } else {
      expect(actions.state).toHaveBeenCalledWith("attempt", "interrupt");
      expect(container.textContent).toContain("Attempt interrupted");
      expect(container.querySelector("input")).toBeNull();
    }
  });
  it.each([
    ["teacher", 200], ["student", 200], ["teacher", 10000], ["student", 10000],
  ] as const)("synchronizes each committed %s number exactly once at %i ms, including repeats and signs", async (role, interval) => {
    const mix = resolveMix(defaultSoundPolicy, soundPreset(defaultSoundPolicy));
    const exercise = { ...config, numberIntervalMs: interval, questions: [{ terms: [1, 1, -1] }] };
    const view = { ...initial(), soundMix: mix, windows: flashWindows(exercise),
      question: { position: 0, terms: exercise.questions[0].terms, locked: false } };
    if (role === "teacher") {
      await act(async () => root.render(createElement(FlashPresentation, { set: exercise, mix, onExit: () => {} })));
      await click("Start presentation");
    } else {
      await act(async () => root.render(createElement(FlashStudentPlayer, { initial: view, startClock: { clock: 0, elapsed: 0 } })));
    }
    const second = 3000 + interval, last = second + interval;
    const gap = interval === 200 ? 70 : 110;
    for (const time of [2200, 2400, 3000, 3030, second - gap, second, second + 30, last - gap, last, last + 30]) {
      await tick(time);
      if (time === second - gap || time === last - gap) expect(container.querySelector("[data-number-gap]")).toBeTruthy();
      if ([3000, second, last].includes(time)) {
        expect(container.querySelector(".flash-number")?.textContent).toBe(time === last ? "-1" : "+1");
        expect(alerts.at(-1)).toMatchObject({ startedAt: time, scheduledEnd: time + 40, pitches: [650] });
      }
    }
    expect(alerts.map(item => item.startedAt)).toEqual([2200, 3000, second, last]);
    if (role === "teacher") {
      await click("Pause");
      expect(alerts.at(-1)?.canceledAt).toBe(last + 30);
      await tick(last + 300);
      await click("Resume");
      await tick(last + 320);
      expect(alerts).toHaveLength(4);
      await click("Replay");
      await tick(last + 2520);
      await tick(last + 3320);
      expect(alerts.at(-1)).toMatchObject({ startedAt: last + 3320, pitches: [650] });
    }
  });
  it.each([-1, 0, null])("retains an explicit %s lock while playback confirmation is pending", async answer => {
    let resolve!: (value: unknown) => void;
    actions.state.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    const view = initial();
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: view, startClock: { clock: 0, elapsed: 0 },
    })));
    for (const time of [3000, 4600, 6200, 7800, 9400]) await tick(time);
    const input = container.querySelector<HTMLInputElement>(".flash-answer-input")!;
    expect(input.disabled).toBe(false);
    if (answer !== null) {
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, String(answer));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    await click("Lock answer");
    expect(input.disabled).toBe(true);
    expect(actions.state).toHaveBeenCalledTimes(1);
    await tick(10350);
    await act(async () => resolve({ ok: true, value: { ...view, serverNow: 9400, serverReceivedAt: 9400 } }));
    expect(actions.state).toHaveBeenCalledTimes(2);
    expect(actions.state).toHaveBeenLastCalledWith("attempt", { position: 0, answer });
  });
  it.each(["failure", "expired", "locked", "exit"])("does not dispatch a pending answer after %s", async outcome => {
    let resolve!: (value: unknown) => void;
    actions.state.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    const view = initial();
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: view, startClock: { clock: 0, elapsed: 0 },
    })));
    for (const time of [3000, 4600, 6200, 7800, 9400]) await tick(time);
    await click("Lock answer");
    if (outcome === "expired") await tick(19400);
    if (outcome === "exit") await act(async () => { window.dispatchEvent(new Event("pagehide")); });
    await act(async () => resolve(outcome === "failure" ? { ok: false, error: "Offline" } : {
      ok: true, value: { ...view, serverNow: 9500, serverReceivedAt: 9500,
        question: { ...view.question, locked: outcome === "locked" } },
    }));
    if (outcome === "failure") await click("Retry saved state");
    expect(actions.state.mock.calls.some(([, command]) => typeof command === "object")).toBe(false);
  });
  it("uses a fresh server mute when a prepared tab has an older unmuted preference", async () => {
    actions.start.mockResolvedValueOnce({ ok: true, value: { id: "attempt", fresh: true,
      initial: { ...initial(), personalSound: { muted: true, volume: 25 } } } });
    await act(async () => root.render(createElement(PreparedFlashPlayer, {
      recipientId: "recipient", name: config.name, unavailable: false, preference: { muted: false, volume: 80 },
    })));
    await click("Start practice");
    await tick(2200);
    expect(alerts).toHaveLength(0);
    expect(container.textContent).toContain("Sound off");
    expect(container.querySelector<HTMLInputElement>('input[type="range"]')?.value).toBe("25");
  });
  it("reconciles a lost lock response without replaying numbers or sending another answer", async () => {
    const mix = resolveMix(defaultSoundPolicy, soundPreset(defaultSoundPolicy, "Fun"));
    const view = { ...initial(), soundMix: mix };
    const current = () => ({ ...view, serverNow: now, serverReceivedAt: now });
    actions.state.mockImplementationOnce(async () => ({ ok: true, value: current() }))
      .mockRejectedValueOnce(new Error("Lost response"))
      .mockImplementationOnce(async () => ({ ok: true, value: {
        ...current(), question: { ...view.question, locked: true },
      } }));
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: view, startClock: { clock: 0, elapsed: 0 },
    })));
    for (const time of [2200, 3000, 4600, 6200, 7800, 9400, 9600]) await tick(time);
    await click("Lock answer");
    expect(container.textContent).toContain("connection was interrupted");
    await tick(10200);
    await click("Retry saved state");
    expect(container.textContent).toContain("Answer locked");
    expect(actions.state.mock.calls.filter(([, command]) => typeof command === "object")).toHaveLength(1);
    expect(alerts.filter(item => item.pitches[0] === 650)).toHaveLength(4);
    expect(alerts.filter(item => item.pitches[0] === 720)).toHaveLength(1);
    expect(alerts.filter(item => item.pitches[0] === 554)).toHaveLength(1);
  });
  it("only cues graded correctness after the server releases EACH feedback", async () => {
    const mix = resolveMix(defaultSoundPolicy, soundPreset(defaultSoundPolicy, "Fun"));
    const view = { ...initial(), soundMix: mix, answerMode: "EACH" as const };
    await act(async () => root.render(createElement(FlashStudentPlayer, { initial: view, startClock: { clock: 0, elapsed: 0 } })));
    for (const time of [1000, 2000, 2200, 3000, 4600, 6200, 7800, 9400, 9600]) await tick(time);
    expect(alerts.filter(item => item.pitches[0] === 523)).toHaveLength(0);
    actions.state.mockResolvedValueOnce({ ok: true, value: {
      ...view, serverNow: 9600, serverReceivedAt: 9600,
      answers: [{ position: 0, correctAnswer: 8, studentAnswer: 8, isCorrect: true }],
    } });
    await click("Lock answer");
    await tick(9700);
    await tick(10000);
    expect(alerts.filter(item => item.pitches[0] === 720)).toHaveLength(1);
    expect(alerts.filter(item => item.pitches[0] === 523)).toHaveLength(1);
  });
  it("student can mute immediately and enabling sound late does not start an alert during playback", async () => {
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: initial(), startClock: { clock: 0, elapsed: 0 },
    })));
    await click("Sound on");
    await tick(2200);
    expect(container.querySelector(".flash-next-cue")?.textContent).toBe("Question 1 READY");
    expect(alerts).toHaveLength(0);
    await tick(2800);
    await click("Sound off");
    await tick(2850);
    await tick(3000);
    expect(container.querySelector(".flash-number")?.textContent).toBe("+4");
    expect(alerts).toHaveLength(0);
  });
  it("keeps END verdicts silent even if a response unexpectedly contains feedback", async () => {
    const mix = resolveMix(defaultSoundPolicy, soundPreset(defaultSoundPolicy, "Fun"));
    const view = { ...initial(), soundMix: mix, answerMode: "END" as const };
    actions.state.mockImplementation(async () => ({ ok: true, value: {
      ...view, serverNow: now, serverReceivedAt: now,
      answers: [{ position: 0, studentAnswer: 8, isCorrect: true, correctAnswer: 8 }],
    } }));
    await act(async () => root.render(createElement(FlashStudentPlayer, {
      initial: view, startClock: { clock: 0, elapsed: 0 },
    })));
    for (const time of [2200, 3000, 4600, 6200, 7800, 9400, 9900]) await tick(time);
    expect(container.querySelector(".flash-answer-input")).toBeTruthy();
    expect(container.querySelector(".flash-revealed-answer")).toBeNull();
    expect(alerts.filter(item => item.pitches[0] === 523)).toHaveLength(0);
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
