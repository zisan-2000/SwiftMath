"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Content as SheetContent } from "@radix-ui/react-dialog";
import { ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, ClipboardList, Ellipsis, Home, UserRound, X } from "lucide-react";
import { NAV_ITEMS, getActiveHref } from "@/components/nav/nav-config";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getTeacherSection, type TeacherSection } from "@/lib/teacher-v7-navigation";

export type TeacherNavigationAccess = {
  flash: boolean;
  ranking: boolean;
  reports: boolean;
  activity: boolean;
};

const account = { href: "/account", label: "Your account", icon: UserRound };
const sections = [
  { id: "classes", title: "Classes", icon: BookOpen, routes: ["/teacher/groups", "/teacher/students"] },
  { id: "tasks", title: "Tasks", icon: ClipboardList, routes: ["/teacher/homework", "/teacher/exams"] },
  { id: "insights", title: "Insights", icon: ChartNoAxesColumnIncreasing, routes: ["/teacher/reports", "/teacher/ranking"] },
  { id: "more", title: "More", icon: Ellipsis, routes: ["/teacher/flash-anzan", "/teacher/activity", "/account"] },
] as const satisfies ReadonlyArray<{ id: TeacherSection; title: string; icon: typeof Ellipsis; routes: readonly string[] }>;

const moreHistoryEvent = "teacher-more-history-change";

function subscribeToMoreHistory(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(moreHistoryEvent, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(moreHistoryEvent, onChange);
  };
}

function isMoreHistoryEntry() {
  return window.history.state?.teacherMoreOpen === window.location.href;
}

function changeMoreOpen(open: boolean) {
  if (open === isMoreHistoryEntry()) return;
  if (open) {
    window.history.pushState({ ...window.history.state, teacherMoreOpen: window.location.href }, "");
    window.dispatchEvent(new Event(moreHistoryEvent));
  } else {
    window.history.back();
  }
}

function sectionLinks(access: TeacherNavigationAccess, routes: readonly string[]) {
  const accessByRoute: Record<string, boolean | undefined> = {
    "/teacher/flash-anzan": access.flash,
    "/teacher/ranking": access.ranking,
    "/teacher/reports": access.reports,
    "/teacher/activity": access.activity,
  };
  return routes.flatMap((href) => {
    if (accessByRoute[href] === false) return [];
    const item = href === account.href ? account : NAV_ITEMS.TEACHER.find((entry) => entry.href === href);
    return item ? [item] : [];
  });
}

export function TeacherSidebar({ access }: { access: TeacherNavigationAccess }) {
  const pathname = usePathname();
  const active = getActiveHref([...NAV_ITEMS.TEACHER, account], pathname);
  return (
    <nav className="tv7-side-nav" aria-label="Teacher navigation">
      <Link href="/teacher" aria-current={pathname === "/teacher" ? "page" : undefined}><Home aria-hidden="true" />Home</Link>
      {sections.map(({ id, title, routes }) => {
        const links = sectionLinks(access, routes);
        return links.length > 0 && (
          <div key={id}>
            <p>{id === "more" ? "Workspace" : title}</p>
            {links.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>
                <Icon aria-hidden="true" />{label}
              </Link>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

export function TeacherSectionSwitch({ access }: { access: TeacherNavigationAccess }) {
  const pathname = usePathname();
  const section = sections.find(({ id }) => id !== "more" && id === getTeacherSection(pathname));
  if (!section) return null;
  const links = sectionLinks(access, section.routes);
  const current = getActiveHref(links, pathname);
  if (links.length < 2 || !current) return null;

  return (
    <nav className="tv7-section-switch" aria-label={`${section.title} sections`}>
      {links.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={href === current ? (href === pathname ? "page" : "location") : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function TeacherDock({ access }: { access: TeacherNavigationAccess }) {
  const pathname = usePathname();
  const active = getTeacherSection(pathname);
  const moreOpen = useSyncExternalStore(subscribeToMoreHistory, isMoreHistoryEntry, () => false);
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let baseHeight = viewport.height;
    let width = window.innerWidth;
    function update() {
      if (!viewport) return;
      const field = document.activeElement;
      const editing = field?.matches("input:not([type=checkbox]):not([type=radio]):not([readonly]), textarea:not([readonly]), [contenteditable=true]");
      if (!editing || width !== window.innerWidth) {
        baseHeight = viewport.height;
        width = window.innerWidth;
      }
      dock.current?.toggleAttribute("data-keyboard", Boolean(editing && viewport.scale === 1 && baseHeight - viewport.height > 120));
    }
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, [pathname]);

  return (
    <nav className="tv7-dock" aria-label="Teacher quick navigation" ref={dock}>
      <Link href="/teacher" aria-current={active === "home" ? "page" : undefined}>
        <span><Home aria-hidden="true" /></span>Home
      </Link>
      {sections.map(({ id, title, routes, icon: Icon }) => {
        const links = sectionLinks(access, routes);
        const root = links[0];
        if (!root) return null;
        if (id !== "more") return (
          <Link key={id} href={root.href} aria-current={active === id ? (pathname === root.href ? "page" : "location") : undefined}>
            <span><Icon aria-hidden="true" /></span>{title}
          </Link>
        );
        return (
          <Dialog key={id} open={moreOpen} onOpenChange={changeMoreOpen}>
            <DialogTrigger asChild>
              <button type="button" aria-current={active === id ? "location" : undefined}>
                <span><Icon aria-hidden="true" /></span>{title}
              </button>
            </DialogTrigger>
            <DialogPortal>
              <DialogOverlay />
              <SheetContent className="tv7 tv7-sheet">
                <div className="tv7-sheet-header">
                  <DialogTitle>More</DialogTitle>
                  <DialogClose aria-label="Close" className="tv7-sheet-close"><X aria-hidden="true" /></DialogClose>
                </div>
                <DialogDescription className="sr-only">Other teacher tools and your account.</DialogDescription>
                <ul>
                  {links.map(({ href, label, icon: ItemIcon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        replace
                        aria-current={pathname === href ? "page" : undefined}
                        onNavigate={(event) => {
                          if (window.location.href === new URL(href, window.location.origin).href) {
                            event.preventDefault();
                            changeMoreOpen(false);
                          }
                        }}
                      >
                        <ItemIcon aria-hidden="true" />{label}<ArrowRight aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </SheetContent>
            </DialogPortal>
          </Dialog>
        );
      })}
    </nav>
  );
}
