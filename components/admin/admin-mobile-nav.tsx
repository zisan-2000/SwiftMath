"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { ArrowUpRight, BookOpen, Boxes, Ellipsis, Home, Users, UserRound } from "lucide-react";
import { NAV_ITEMS, getActiveHref } from "@/components/nav/nav-config";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const home = "/admin";
const people = ["/admin/students", "/admin/teachers"];
const curriculum = ["/admin/levels", "/admin/academic-levels"];
const primary = [
  { label: "Home", href: home, paths: [home], Icon: Home },
  { label: "Groups", href: "/admin/groups", paths: ["/admin/groups"], Icon: Boxes },
  { label: "People", href: people[0], paths: people, Icon: Users },
  { label: "Curriculum", href: curriculum[0], paths: curriculum, Icon: BookOpen },
] as const;
const moreRoutes = ["/admin/reports", "/admin/activity", "/admin/notifications", "/admin/flash-anzan", "/admin/settings"];
const historyEvent = "admin-more-change";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(historyEvent, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(historyEvent, onChange);
  };
}

function isMoreOpen() {
  return window.history.state?.adminMoreOpen === window.location.href;
}

function setMoreOpen(open: boolean) {
  if (open && !isMoreOpen()) {
    window.history.pushState({ ...window.history.state, adminMoreOpen: window.location.href }, "");
    window.dispatchEvent(new Event(historyEvent));
  } else if (!open && isMoreOpen()) {
    window.history.back();
  }
}

export function AdminMobileNav({ hiddenHrefs }: { hiddenHrefs: string[] }) {
  const pathname = usePathname();
  const open = useSyncExternalStore(subscribe, isMoreOpen, () => false);
  const nav = useRef<HTMLElement>(null);
  const activeHref = getActiveHref(NAV_ITEMS.ADMIN, pathname);
  const links = moreRoutes.flatMap((href) => {
    const item = NAV_ITEMS.ADMIN.find((item) => item.href === href);
    return item && !hiddenHrefs.includes(href) ? [item] : [];
  });
  const moreActive = pathname === "/account" || links.some((item) => item.href === activeHref);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    function dismissOnDesktop() {
      if (desktop.matches) setMoreOpen(false);
    }
    dismissOnDesktop();
    desktop.addEventListener("change", dismissOnDesktop);
    return () => desktop.removeEventListener("change", dismissOnDesktop);
  }, [open]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    let height = viewport.height;
    let width = window.innerWidth;
    function update() {
      if (!viewport) return;
      const editing = document.activeElement?.matches("textarea:not([readonly]), [contenteditable=true], input:not([readonly]):is([type=text],[type=email],[type=password],[type=number],[type=tel],[type=search],:not([type]))");
      if (!editing || width !== window.innerWidth) {
        height = viewport.height;
        width = window.innerWidth;
      }
      nav.current?.toggleAttribute("data-keyboard", Boolean(editing && viewport.scale === 1 && height - viewport.height > 120));
    }
    const afterFocus = () => queueMicrotask(update);
    viewport.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", afterFocus);
    return () => {
      viewport.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", afterFocus);
    };
  }, [pathname]);

  return (
    <nav ref={nav} className="admin-mobile-dock" aria-label="Admin mobile navigation">
      {primary.map(({ label, href, paths, Icon }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : paths.some((path) => path === activeHref) ? "location" : undefined}>
          <Icon aria-hidden="true" /><span>{label}</span>
        </Link>
      ))}
      <Dialog open={open} onOpenChange={setMoreOpen}>
        <DialogTrigger asChild><button type="button" aria-current={moreActive ? "location" : undefined}><Ellipsis aria-hidden="true" /><span>More</span></button></DialogTrigger>
        <DialogContent className="admin-more-sheet left-0 right-0 top-auto bottom-0 mx-auto w-full max-w-lg translate-x-0 translate-y-0 rounded-b-none px-5 pt-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <DialogTitle>More</DialogTitle>
          <DialogDescription className="sr-only">More institute tools and account settings.</DialogDescription>
          <ul className="divide-y divide-border">
            {[...links, { href: "/account", label: "Your account", icon: UserRound }].map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} replace aria-current={pathname === href ? "page" : undefined}
                  className="flex min-h-11 items-center gap-3 rounded-sm text-sm font-medium hover:underline"
                  onNavigate={(event) => {
                    if (window.location.href === new URL(href, window.location.origin).href) {
                      event.preventDefault();
                      setMoreOpen(false);
                    }
                  }}>
                  <Icon aria-hidden="true" className="size-4 shrink-0" /><span className="flex-1">{label}</span><ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </nav>
  );
}
