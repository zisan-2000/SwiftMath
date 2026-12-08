// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeRunner } from "./practice-runner";
import { practiceDraftKey, savePracticeDraft } from "@/lib/student-practice-draft";

const actions = vi.hoisted(() => ({
  submit: vi.fn(),
  status: vi.fn(),
  openResult: vi.fn(),
}));

vi.mock("@/app/student/practice/actions", () => ({
  submitSessionAction: actions.submit,
  getPracticeSubmissionStatusAction: actions.status,
}));
vi.mock("@/lib/student-practice-submission", async (original) => ({
  ...(await original<typeof import("@/lib/student-practice-submission")>()),
  openSavedPracticeResult: actions.openResult,
}));
vi.mock("@/lib/pwa", () => ({ markFirstPracticeCompleted: vi.fn() }));

const sessionId = "exam-fixture";
const key = practiceDraftKey("institute", "student", sessionId);
const questions = [{ id: "q1", index: 0, prompt: "5 − 8" }];

describe("practice submission and result navigation", () => {
  let container: HTMLDivElement;
  let root: Root;
  let channel: EventTarget;
  let now: number;

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.resetAllMocks();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    now = 1;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    channel = new EventTarget();
    vi.stubGlobal("BroadcastChannel", class {
      addEventListener = channel.addEventListener.bind(channel);
      postMessage() {}
      close() {}
    });
    sessionStorage.clear();
    savePracticeDraft(sessionStorage, key, { q1: "-3" });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function render(timed = false, mode?: "STANDARD" | "EXAM", items = questions) {
    await act(async () => root.render(createElement(PracticeRunner, {
      sessionId,
      questions: items,
      mode,
      timed,
      draftKey: key,
      serverNow: 1_000,
      expiresAt: new Date(2_000).toISOString(),
    })));
  }

  function submit() {
    container.querySelector("form")!.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true }),
    );
  }

  it("preserves restored answers and question order between Standard worksheet and Focus mode", async () => {
    const items = [...questions, { id: "q2", index: 1, prompt: "5 − 5" }];
    savePracticeDraft(sessionStorage, key, { q1: "-3", q2: "0" });
    actions.submit.mockResolvedValueOnce({ status: "COMPLETED" });
    await render(false, "STANDARD", items);
    const click = async (name: string) => {
      const button = [...container.querySelectorAll("button")].find(item => item.textContent?.trim() === name);
      expect(button).toBeDefined();
      await act(async () => button!.click());
    };
    expect(container.querySelectorAll(".sv-answer-input")).toHaveLength(2);
    await click("Focus mode");
    expect(container.querySelectorAll(".sv-answer-input")).toHaveLength(1);
    expect(container.querySelector<HTMLInputElement>("#answer-q1")?.value).toBe("-3");
    await click("Next");
    expect(container.querySelector<HTMLInputElement>("#answer-q2")?.value).toBe("0");
    await click("Previous");
    expect(container.querySelector<HTMLInputElement>("#answer-q1")?.value).toBe("-3");
    await click("Worksheet");
    expect(container.querySelectorAll(".sv-answer-input")).toHaveLength(2);
    await act(async () => submit());
    expect(actions.submit).toHaveBeenCalledExactlyOnceWith(sessionId,
      [{ id: "q1", answer: -3 }, { id: "q2", answer: 0 }], { tabBlurCount: 0 });
  });

  it("keeps Scheduled Exam on its existing worksheet navigation", async () => {
    await render(false, "EXAM", [...questions, { id: "q2", index: 1, prompt: "5 − 5" }]);
    expect(container.querySelector(".sv-assessment-view")).toBeNull();
    expect(container.querySelectorAll(".sv-answer-input")).toHaveLength(2);
  });

  it("waits for the saved receipt, blocks duplicate submits, and opens the result once", async () => {
    let confirm!: (result: { status: "COMPLETED" }) => void;
    actions.submit.mockReturnValueOnce(new Promise(resolve => { confirm = resolve; }));
    await render();
    await act(async () => {
      submit();
      submit();
    });
    expect(actions.submit).toHaveBeenCalledExactlyOnceWith(sessionId, [{ id: "q1", answer: -3 }], { tabBlurCount: 0 });
    expect(actions.openResult).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(key)).not.toBeNull();

    await act(async () => confirm({ status: "COMPLETED" }));

    expect(actions.openResult).toHaveBeenCalledExactlyOnceWith(sessionId);
    expect(sessionStorage.getItem(key)).toBeNull();
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/student/practice/exam-fixture");
  });

  it("opens a persisted result through reconciliation when the POST response is lost", async () => {
    actions.submit.mockRejectedValueOnce(new Error("Connection lost"));
    actions.status.mockResolvedValueOnce("IN_PROGRESS").mockResolvedValueOnce("COMPLETED");
    await render();
    await act(async () => submit());
    expect(container.textContent).toContain("Checking whether the server received");
    expect(actions.openResult).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(300));

    expect(actions.status).toHaveBeenCalledTimes(2);
    expect(actions.submit).toHaveBeenCalledTimes(1);
    expect(actions.openResult).toHaveBeenCalledExactlyOnceWith(sessionId);
    expect(sessionStorage.getItem(key)).toBeNull();
  });

  it("keeps a draft after inconclusive status checks and supports a deliberate retry", async () => {
    actions.submit.mockRejectedValueOnce(new Error("Offline"));
    actions.status.mockRejectedValue(new Error("Offline"));
    await render();
    await act(async () => submit());
    await act(async () => vi.advanceTimersByTimeAsync(3_000));

    expect(actions.status).toHaveBeenCalledTimes(4);
    expect(actions.submit).toHaveBeenCalledTimes(1);
    expect(actions.openResult).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(key)).toContain("-3");
    expect(container.textContent).toContain("Retry submission");

    actions.submit.mockResolvedValueOnce({ status: "COMPLETED", alreadySubmitted: true });
    await act(async () => submit());
    expect(actions.openResult).toHaveBeenCalledExactlyOnceWith(sessionId);
  });

  it("automatically submits at the elapsed deadline and opens an expired result once", async () => {
    actions.submit.mockResolvedValueOnce({ status: "EXPIRED" });
    await render(true);
    now += 1100;
    await act(async () => vi.advanceTimersByTimeAsync(2100));

    expect(actions.submit).toHaveBeenCalledExactlyOnceWith(sessionId, [{ id: "q1", answer: -3 }], expect.any(Object));
    expect(actions.openResult).toHaveBeenCalledExactlyOnceWith(sessionId);
    expect(container.textContent).toContain("Time expired. The server has saved your result.");
  });

  it("confirms another tab's completion on the server before opening the result", async () => {
    actions.status.mockResolvedValueOnce("IN_PROGRESS").mockResolvedValueOnce("COMPLETED");
    await render();
    await act(async () => channel.dispatchEvent(new MessageEvent("message", { data: "saved" })));
    expect(actions.openResult).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(key)).not.toBeNull();

    await act(async () => channel.dispatchEvent(new MessageEvent("message", { data: "saved" })));
    expect(actions.status).toHaveBeenCalledTimes(2);
    expect(actions.submit).not.toHaveBeenCalled();
    expect(actions.openResult).toHaveBeenCalledExactlyOnceWith(sessionId);
  });
});
