// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PwaInstallProvider, usePwaInstall } from "./pwa-install-provider";
import { PWA_INSTALL_STATE_KEY } from "@/lib/pwa";

vi.mock("@/lib/pwa-analytics", () => ({ trackPwaEvent: vi.fn() }));

let root: Root;
let context: ReturnType<typeof usePwaInstall>;

function Probe() {
  const value = usePwaInstall();
  useEffect(() => { context = value; }, [value]);
  return null;
}

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  localStorage.setItem(PWA_INSTALL_STATE_KEY, JSON.stringify({ installedAt: 1 }));
  root = createRoot(document.createElement("div"));
  await act(async () => root.render(createElement(PwaInstallProvider, null, createElement(Probe))));
});

afterEach(async () => {
  await act(async () => root.unmount());
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("keeps the previous marker compatible without presenting it as confirmed installation", () => {
  expect(context.installed).toBe(true);
  expect(context.installationConfirmed).toBe(false);
});

it("waits for appinstalled after a native prompt is accepted", async () => {
  const event = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), {
    prompt: vi.fn().mockResolvedValue(undefined),
    userChoice: Promise.resolve({ outcome: "accepted", platform: "web" }),
  });
  await act(async () => { window.dispatchEvent(event); });
  expect(context.canNativeInstall).toBe(true);
  await act(async () => { await expect(context.promptInstall()).resolves.toBe("accepted"); });
  expect(context.installationConfirmed).toBe(false);
  await act(async () => { window.dispatchEvent(new Event("appinstalled")); });
  expect(context.installationConfirmed).toBe(true);
  expect(context.canNativeInstall).toBe(false);
});
