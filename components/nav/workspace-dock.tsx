"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";

export function DockIcon({ icon: Icon, children }: { icon: LucideIcon; children?: ReactNode }) {
  return <span className="workspace-dock-icon"><Icon aria-hidden="true" />{children}</span>;
}

/** Pages supply their own links, permissions, selection and any dialog triggers. */
export function WorkspaceDock({ label, className, children }: {
  label: string;
  className: string;
  children: ReactNode;
}) {
  const path = usePathname();
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = dock.current;
    if (!viewport || !element) return;
    let restingHeight = viewport.height;
    let width = window.innerWidth;
    let frame = 0;
    const update = () => {
      const editing = document.activeElement?.matches(
        'input:not([type=checkbox],[type=radio],[type=range],[type=button],[type=submit],[readonly]),textarea:not([readonly]),[contenteditable=true]',
      );
      if (!editing || width !== window.innerWidth) {
        width = window.innerWidth;
        restingHeight = viewport.height;
      }
      element.toggleAttribute("data-keyboard", Boolean(
        editing && viewport.scale === 1 && restingHeight - viewport.height > 120,
      ));
    };
    // Moving between fields must not reset the baseline while the keyboard stays open.
    const onFocus = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onFocus);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onFocus);
      cancelAnimationFrame(frame);
    };
  }, [path]);

  return <nav className={`workspace-dock ${className}`} aria-label={label} ref={dock}>{children}</nav>;
}
