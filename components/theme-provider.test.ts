// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useTheme } from "next-themes";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ThemeProvider } from "./theme-provider";

const themeColorSelector = 'meta[name="theme-color"]';
let root: Root;
let osTheme: MediaQueryList;
let osDark: boolean;

function addViewportTags() {
  for (const [scheme, color] of [["light", "#ffffff"], ["dark", "#18181b"]]) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.media = `(prefers-color-scheme: ${scheme})`;
    meta.content = color;
    document.head.append(meta);
  }
}

function readThemeColors() {
  return Array.from(document.head.querySelectorAll<HTMLMetaElement>(themeColorSelector), meta => meta.content);
}

function ThemeControls() {
  const { setTheme } = useTheme();
  return createElement("div", null, ["light", "dark", "system"].map(theme =>
    createElement("button", { key: theme, "data-theme": theme, onClick: () => setTheme(theme) }),
  ));
}

async function mount() {
  await act(async () => root.render(createElement(
    ThemeProvider,
    { attribute: "class", defaultTheme: "system", enableSystem: true },
    createElement(ThemeControls),
  )));
}

async function selectTheme(theme: string) {
  const button = document.querySelector<HTMLButtonElement>(`[data-theme="${theme}"]`);
  await act(async () => button!.click());
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  osDark = false;
  const eventTarget = new EventTarget();
  osTheme = {
    get matches() { return osDark; },
    addListener: listener => { if (listener) eventTarget.addEventListener("change", listener as EventListener); },
    removeListener: listener => { if (listener) eventTarget.removeEventListener("change", listener as EventListener); },
    dispatchEvent: eventTarget.dispatchEvent.bind(eventTarget),
  } as MediaQueryList;
  vi.stubGlobal("matchMedia", () => osTheme);
  addViewportTags();
  root = createRoot(document.body.appendChild(document.createElement("div")));
});

afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  document.head.querySelectorAll(themeColorSelector).forEach(meta => meta.remove());
  document.documentElement.removeAttribute("class");
  document.documentElement.style.removeProperty("color-scheme");
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("keeps system chrome in sync when the app theme overrides the OS theme", async () => {
  await mount();
  expect(readThemeColors()).toEqual(["#ffffff", "#ffffff"]);
  await selectTheme("dark");
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(readThemeColors()).toEqual(["#18181b", "#18181b"]);

  await selectTheme("system");
  expect(readThemeColors()).toEqual(["#ffffff", "#ffffff"]);
  await act(async () => {
    osDark = true;
    osTheme.dispatchEvent(Object.assign(new Event("change"), { matches: true }));
  });
  expect(readThemeColors()).toEqual(["#18181b", "#18181b"]);

  await selectTheme("light");
  expect(document.documentElement.classList.contains("light")).toBe(true);
  expect(readThemeColors()).toEqual(["#ffffff", "#ffffff"]);
});

it("restores a saved theme and reapplies it to viewport tags replaced after navigation", async () => {
  localStorage.setItem("theme", "dark");
  await mount();
  expect(readThemeColors()).toEqual(["#18181b", "#18181b"]);

  await act(async () => {
    document.head.querySelectorAll(themeColorSelector).forEach(meta => meta.remove());
    addViewportTags();
  });
  expect(readThemeColors()).toEqual(["#18181b", "#18181b"]);
});
