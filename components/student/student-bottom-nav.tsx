"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useNotificationSync } from "@/components/nav/notification-sync-provider";
import { getActiveHref, NAV_ITEMS } from "@/components/nav/nav-config";

const destinations = NAV_ITEMS.STUDENT.filter(
  ({ href }) => href !== "/student/notifications" && href !== "/student/help/install",
);

export function StudentBottomNav({ flashEnabled }: { flashEnabled: boolean }) {
  const pathname = usePathname();
  const { hasPendingExam } = useNotificationSync();
  const activeHref = getActiveHref(NAV_ITEMS.STUDENT, pathname);
  const dock = useRef<HTMLElement>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let restingHeight = viewport.height;
    let restingWidth = window.innerWidth;
    let focusFrame = 0;
    function update() {
      if (!viewport) return;
      const active = document.activeElement;
      const editing = active?.matches(
        'textarea, input:not([type]), input:is([type="text"],[type="number"],[type="search"],[type="tel"],[type="email"],[type="url"],[type="password"]), [contenteditable="true"]',
      );
      if (!editing || restingWidth !== window.innerWidth) {
        restingWidth = window.innerWidth;
        restingHeight = viewport.height;
      }
      dock.current?.toggleAttribute("data-keyboard", Boolean(
        editing && viewport.scale === 1 && restingHeight - viewport.height > 120,
      ));
    }
    function afterFocusChange() {
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(update);
    }
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", afterFocusChange);
    document.addEventListener("focusout", afterFocusChange);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", afterFocusChange);
      document.removeEventListener("focusout", afterFocusChange);
      cancelAnimationFrame(focusFrame);
    };
  }, [pathname]);
  return (
    <nav
      ref={dock}
      className="atelier-dock"
      data-flash={flashEnabled || undefined}
      aria-label="Quick navigation"
    >
      {destinations
        .filter(({ href }) => flashEnabled || href !== "/student/flash-anzan")
        .map(({ href, label, icon: Icon }) => {
          const examAvailable = href === "/student" && hasPendingExam;
          return (
            <Link
              key={href}
              href={href}
              aria-current={activeHref === href ? "page" : undefined}
            >
              <span className="atelier-dock-symbol"><Icon aria-hidden="true" />
                {examAvailable && <span className="atelier-exam-dot"><span className="sr-only">Exam available</span></span>}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
    </nav>
  );
}
