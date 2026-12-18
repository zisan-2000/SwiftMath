// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudentBottomNav } from "@/components/student/student-bottom-nav";
import { StudentNavigation } from "@/components/student/v4/student-navigation";
import { TeacherDock } from "@/components/teacher/v7/navigation";

const route = vi.hoisted(() => ({ pathname: "/student", hasPendingExam: false, unreadCount: 0 }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));
vi.mock("@/components/nav/notification-sync-provider", () => ({ useNotificationSync: () => route }));

describe("Workspace navigation", () => {
  let root: Root, host: HTMLDivElement;
  const links = () => [...host.querySelectorAll("a")].map(a => a.pathname);
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    Object.assign(route, { pathname: "/student", hasPendingExam: false, unreadCount: 0 });
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });
  const student = (flashEnabled = true) =>
    act(async () => root.render(createElement(StudentBottomNav, { flashEnabled })));

  it("keeps direct student links, pending exam text and one selected location", async () => {
    route.hasPendingExam = true;
    await student();
    expect(links()).toEqual(["/student", "/student/practice", "/student/flash-anzan", "/student/homework", "/student/ranking"]);
    expect(host.querySelector('[aria-current="page"]')?.textContent).toContain("Exam available");
    route.pathname = "/student/ranking/global";
    await student();
    expect(host.querySelectorAll("[aria-current]")).toHaveLength(1);
    expect(host.querySelector('[aria-current="location"]')?.textContent).toBe("Ranking");
    route.pathname = "/student/practice/session-id";
    await student(false);
    expect(links()).not.toContain("/student/flash-anzan");
    expect(host.querySelector("[aria-current]")?.textContent).toBe("Practice");
    route.pathname = "/student/notifications";
    await student(false);
    expect(host.querySelector("[aria-current]")).toBeNull();
  });

  it("keeps personal links and uncapped announcement counts in the drawer", async () => {
    Object.assign(route, { pathname: "/student/notifications", unreadCount: 124 });
    await act(async () => root.render(createElement(StudentNavigation, { flashEnabled: false })));
    expect(links()).not.toContain("/student/flash-anzan");
    expect(links()).toContain("/account");
    expect(links()).toContain("/student/help/install");
    expect(host.querySelector("[aria-current]")?.textContent).toContain("124 unread");
    expect(host.querySelector('.atelier-nav-count [aria-hidden]')?.textContent).toBe("99+");
  });

  it("only hides the dock for a keyboard while editing, and removes the listener on exit", async () => {
    const viewport = Object.assign(new EventTarget(), { height: 800, scale: 1 });
    vi.stubGlobal("visualViewport", viewport);
    const field = document.createElement("input");
    document.body.append(field);
    try {
      await student();
      const dock = host.querySelector("nav")!;
      function resize(height: number, scale = 1) {
        Object.assign(viewport, { height, scale });
        viewport.dispatchEvent(new Event("resize"));
        return dock.hasAttribute("data-keyboard");
      }
      expect(resize(640)).toBe(false);
      field.focus();
      expect(resize(400, 2)).toBe(false);
      expect(resize(400)).toBe(true);
      expect(resize(640)).toBe(false);
      await act(async () => root.render(null));
      expect(resize(400)).toBe(false);
    } finally {
      field.remove();
    }
  });

  it("retains teacher sections, permission filtering and the More button", async () => {
    route.pathname = "/teacher/exams";
    const access = { flash: false, ranking: false, reports: false, activity: false };
    await act(async () => root.render(createElement(TeacherDock, { access })));
    expect(links()).toEqual(["/teacher", "/teacher/groups", "/teacher/homework"]);
    expect(host.querySelector('[aria-current="location"]')?.textContent).toBe("Tasks");
    expect(host.querySelector('button[aria-haspopup="dialog"]')?.textContent).toBe("More");
  });
});
