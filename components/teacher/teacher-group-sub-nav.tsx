"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";
import {
  TEACHER_GROUP_NAV,
  getActiveTeacherGroupTab,
} from "@/lib/teacher-group-nav";

/** Horizontal tab bar for a single group workspace (overview, students, exams, …). */
export function TeacherGroupSubNav({ groupId, analytics = true }: { groupId: string; analytics?: boolean }) {
  const pathname = usePathname();
  const active = getActiveTeacherGroupTab(pathname, groupId);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const container = nav.current;
    const current = container?.querySelector<HTMLElement>("[aria-current]");
    if (!container || !current) return;
    const outer = container.getBoundingClientRect();
    const inner = current.getBoundingClientRect();
    if (inner.left < outer.left || inner.right > outer.right) {
      container.scrollLeft += inner.left - outer.left - (outer.width - inner.width) / 2;
    }
  }, [active]);

  return (
    <nav
      aria-label="Group sections"
      ref={nav}
      className="-mx-1 flex gap-1 overflow-x-auto border-b border-border pb-px"
    >
      {TEACHER_GROUP_NAV.filter((item) => analytics || item.id !== "analytics").map((item) => {
        const isActive = item.id === active;
        return (
          <Link
            key={item.id}
            href={item.href(groupId)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-t-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
