// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlashAssignForm, FlashLevelForm } from "./flash-workspace-controls";

const mocks = vi.hoisted(() => ({
  level: vi.fn(),
  assign: vi.fn(),
  refresh: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/app/flash-anzan/actions", () => ({
  levelAction: mocks.level,
  assignAction: mocks.assign,
  assignmentStatusAction: vi.fn(),
  promotionAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mocks.refresh }),
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error },
}));

describe("Flash workspace native form submission and feedback", () => {
  let root: Root, container: HTMLDivElement;
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.clearAllMocks();
    mocks.level.mockResolvedValue({ ok: true, value: "level-1" });
    mocks.assign.mockResolvedValue({ ok: true, value: "assignment-1" });
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });
  function field(name: string) {
    return container.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
  }
  async function renderLevel() {
    await act(async () => root.render(createElement(FlashLevelForm)));
    field("name").value = "Flash 1";
  }
  async function renderAssignment() {
    await act(async () =>
      root.render(
        createElement(FlashAssignForm, {
          sets: [{ id: "set-1", name: "Daily Flash" }],
          levels: [{ id: "level-1", name: "Flash 1" }],
          groups: [
            {
              id: "group-1",
              name: "Group A",
              students: [{ id: "student-1", name: "Rafi" }],
            },
          ],
        }),
      ),
    );
    container.querySelector<HTMLSelectElement>('[name="setId"]')!.value =
      "set-1";
    container.querySelector<HTMLSelectElement>('[name="levelId"]')!.value =
      "level-1";
    field("opensAt").value = "2026-11-23T10:00";
  }
  it("clicking Save Flash level submits valid values through the real Button", async () => {
    await renderLevel();
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.level).toHaveBeenCalledTimes(1);
    expect(mocks.level).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Flash 1",
        orderIndex: 1,
        minAccuracy: 80,
        requiredPasses: 2,
        minQuestions: 2,
        maxIntervalMs: 2000,
        isActive: true,
        consecutive: true,
        requiresApproval: false,
      }),
    );
    expect(container.querySelector("button")!.type).toBe("submit");
  });
  it("clicking Assign Flash Anzan submits the selected published set and group", async () => {
    await renderAssignment();
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.assign).toHaveBeenCalledTimes(1);
    expect(mocks.assign).toHaveBeenCalledWith(
      expect.objectContaining({
        setId: "set-1",
        levelId: "level-1",
        groupId: "group-1",
        attemptLimit: 3,
        opensAt: new Date("2026-11-23T10:00").toISOString(),
      }),
    );
    expect(container.querySelector("button")!.type).toBe("submit");
  });
  it("shows a spinner, locks fields and ignores repeated submissions while creating", async () => {
    let finish!: (result: { ok: true; value: string }) => void;
    mocks.level.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await renderLevel();
    const button = container.querySelector("button")!;
    await act(async () => button.click());
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain("Creating level…");
    expect(container.querySelector("form")!.getAttribute("aria-busy")).toBe(
      "true",
    );
    expect(container.querySelector("fieldset")!.disabled).toBe(true);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    expect(container.querySelector('[role="status"]')!.textContent).toContain(
      "Please wait",
    );
    await act(async () => {
      button.click();
      container
        .querySelector("form")!
        .dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        );
    });
    expect(mocks.level).toHaveBeenCalledTimes(1);
    await act(async () => finish({ ok: true, value: "level-1" }));
    expect(button.disabled).toBe(false);
    expect(container.querySelector('[role="status"]')!.textContent).toContain(
      'Flash level "Flash 1" created successfully.',
    );
    expect(mocks.success).toHaveBeenCalledWith(
      'Flash level "Flash 1" created successfully.',
    );
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });
  it("reports a duplicate-order server error and keeps all entered values", async () => {
    mocks.level.mockResolvedValueOnce({
      ok: false,
      error: "Another Flash level already uses this order.",
    });
    await renderLevel();
    await act(async () => container.querySelector("button")!.click());
    expect(container.querySelector('[role="alert"]')!.textContent).toContain(
      "Another Flash level already uses this order.",
    );
    expect(mocks.error).toHaveBeenCalledWith(
      "Another Flash level already uses this order.",
    );
    expect(field("name").value).toBe("Flash 1");
    expect(field("orderIndex").value).toBe("1");
    expect(mocks.refresh).not.toHaveBeenCalled();
    expect(container.querySelector("button")!.disabled).toBe(false);
  });
  it("shows network failure feedback and allows a retry instead of silently failing", async () => {
    mocks.level.mockRejectedValueOnce(new Error("Failed to fetch"));
    await renderLevel();
    await act(async () => container.querySelector("button")!.click());
    expect(container.querySelector('[role="alert"]')!.textContent).toContain(
      "Could not confirm the save",
    );
    expect(mocks.error).toHaveBeenCalledTimes(1);
    expect(field("name").value).toBe("Flash 1");
    expect(container.querySelector("button")!.disabled).toBe(false);
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.level).toHaveBeenCalledTimes(2);
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });
  it("shows visible validation feedback for an empty required name without sending a request", async () => {
    await act(async () => root.render(createElement(FlashLevelForm)));
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.level).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')!.textContent).toContain(
      "required fields",
    );
    expect(container.querySelector("form")!.getAttribute("aria-busy")).toBe(
      "false",
    );
  });
  it("rejects out-of-range values before submitting and tells the teacher to correct them", async () => {
    await renderLevel();
    field("minAccuracy").value = "101";
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.level).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
  });
  it("edits an existing level with its ID and confirms an update", async () => {
    await act(async () =>
      root.render(
        createElement(FlashLevelForm, {
          initial: {
            id: "existing-level",
            name: "Existing Flash",
            orderIndex: 2,
            isActive: true,
            minAccuracy: 85,
            requiredPasses: 3,
            consecutive: false,
            minQuestions: 4,
            maxIntervalMs: 1500,
            requiresApproval: true,
          },
        }),
      ),
    );
    await act(async () => container.querySelector("button")!.click());
    expect(mocks.level).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "existing-level",
        name: "Existing Flash",
        requiresApproval: true,
        maxIntervalMs: 1500,
      }),
    );
    expect(container.querySelector('[role="status"]')!.textContent).toContain(
      'Flash level "Existing Flash" updated successfully.',
    );
  });
  it("shows assignment pending feedback and retains input after a server error", async () => {
    let finish!: (result: { ok: false; error: string }) => void;
    mocks.assign.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    await renderAssignment();
    await act(async () => container.querySelector("button")!.click());
    expect(container.querySelector("button")!.disabled).toBe(true);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    await act(async () =>
      finish({
        ok: false,
        error: "Group access changed. Reload and try again.",
      }),
    );
    expect(container.querySelector('[role="alert"]')!.textContent).toContain(
      "Group access changed",
    );
    expect(
      container.querySelector<HTMLSelectElement>('[name="setId"]')!.value,
    ).toBe("set-1");
    expect(container.querySelector("button")!.disabled).toBe(false);
  });
});
