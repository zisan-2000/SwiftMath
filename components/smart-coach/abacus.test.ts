// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, it, expect, vi } from "vitest";
import { Abacus } from "./abacus";

const change = vi.fn();
let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  change.mockClear();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root.render(createElement(Abacus, { value: 15, rods: 2, onMove: change })),
  );
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it("exposes place values, arrow controls and an accessible alternative to dragging", () => {
  const buttons = container.querySelectorAll("button");
  expect(buttons).toHaveLength(10);
  expect(buttons[1].ariaPressed).toBe("true");
  expect(buttons[1].ariaLabel).toContain("১০");
  expect(buttons[5].ariaPressed).toBe("true");
  buttons[5].dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
  );
  expect(change).toHaveBeenCalledWith(0, 0, false);
  buttons[6].click();
  expect(change).toHaveBeenLastCalledWith(0, 1);
});

it("ignores cancelled drags and suppresses the synthetic click after a pointer release", () => {
  const button = container.querySelectorAll("button")[7];
  button.setPointerCapture = vi.fn();
  function send(type: string, clientY: number) {
    button.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        pointerId: 3,
        isPrimary: true,
        clientY,
      }),
    );
  }
  send("pointerdown", 90);
  send("pointercancel", 80);
  send("pointerup", 30);
  expect(change).not.toHaveBeenCalled();
  send("pointerdown", 90);
  send("pointerup", 30);
  button.dispatchEvent(new MouseEvent("click", { detail: 1, bubbles: true }));
  expect(change).toHaveBeenCalledExactlyOnceWith(0, 2, true);
});
it("keeps the demonstration read only", () => {
  act(() => root.render(createElement(Abacus, { value: 7, rods: 1 })));
  for (const b of container.querySelectorAll("button"))
    expect(b.disabled).toBe(true);
});
