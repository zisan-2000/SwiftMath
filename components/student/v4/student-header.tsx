"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, LogOut, Menu, X } from "lucide-react";
import { Content } from "@radix-ui/react-dialog";
import { Brand } from "@/components/nav/brand";
import { useNotificationSync } from "@/components/nav/notification-sync-provider";
import { UserMenu, useUserSignOut } from "@/components/nav/user-menu";
import { NotificationRow } from "@/components/notifications/notification-row";
import { StudentConnectionStatus } from "@/components/student/v5/student-connection-status";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { StudentNavigation, StudentPageContext } from "./student-navigation";

type Branding = { instituteName: string; instituteLogoUrl?: string | null };

function StudentDrawer({ instituteName, instituteLogoUrl, flashEnabled, container }: Branding & {
  flashEnabled: boolean;
  container: HTMLElement | null;
}) {
  const [open, setOpen] = useState(false);
  const { busy, handleSignOut } = useUserSignOut("STUDENT");
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="atelier-control atelier-drawer-trigger" aria-label="Open menu"><Menu aria-hidden="true" /></SheetTrigger>
      <SheetContent side="left" container={container} className="atelier-drawer">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <SheetDescription className="sr-only">Choose a destination in your learning workspace.</SheetDescription>
        <div className="atelier-drawer-brand">
          <Brand role="STUDENT" instituteName={instituteName} logoUrl={instituteLogoUrl} onNavigate={() => setOpen(false)} />
        </div>
        <div className="atelier-drawer-links">
          <StudentNavigation flashEnabled={flashEnabled} onNavigate={() => setOpen(false)} />
        </div>
        <button className="atelier-drawer-signout" type="button" disabled={busy} onClick={() => void handleSignOut()}>
          <LogOut aria-hidden="true" />{busy ? "Signing out…" : "Sign out"}
        </button>
      </SheetContent>
    </Sheet>
  );
}

function StudentNotifications({ container }: { container: HTMLElement | null }) {
  const { unreadCount, recent, refresh, decrementUnread } = useNotificationSync();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("ready");
  const [previewAt, setPreviewAt] = useState(0);
  const refreshAttempt = useRef(0);

  async function load() {
    const attempt = ++refreshAttempt.current;
    setPreviewAt(Date.now());
    setStatus("loading");
    const updated = await refresh();
    if (attempt === refreshAttempt.current) setStatus(updated ? "ready" : "error");
  }

  return (
    <Dialog open={open} onOpenChange={next => {
      setOpen(next);
      if (next) void load();
      else refreshAttempt.current++;
    }}>
      <DialogTrigger className="atelier-control atelier-bell" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}>
        <Bell aria-hidden="true" />
        {unreadCount > 0 && <span aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>}
      </DialogTrigger>
      <DialogPortal container={container}>
        <DialogOverlay className="atelier-preview-overlay" />
        <Content className="atelier-notification-menu">
          <div className="atelier-notification-heading">
            <div><DialogTitle>Notifications</DialogTitle>
              <DialogDescription aria-live="polite">{unreadCount} unread</DialogDescription>
            </div>
            <DialogClose className="atelier-control" aria-label="Close notifications"><X aria-hidden="true" /></DialogClose>
          </div>
          {status === "loading" && recent.length === 0 && <p className="atelier-preview-message" role="status">Loading notifications…</p>}
          {status === "error" && (
            <div className="atelier-preview-message">
              <p role="status">Couldn’t refresh notifications. Check your connection and try again.</p>
              <button type="button" className="atelier-preview-link" onClick={() => void load()}>Retry</button>
            </div>
          )}
          {recent.length > 0 && <ul className="atelier-notification-list">
            {recent.map(item => <li key={item.id}>
              <NotificationRow item={item} compact previewAt={previewAt} onRead={decrementUnread} onNavigate={() => setOpen(false)} />
            </li>)}
          </ul>}
          {status === "ready" && recent.length === 0 && <p className="atelier-preview-message">You’re all caught up. New assignments and updates will appear here.</p>}
          <Link href="/student/notifications" onNavigate={() => setOpen(false)} className="atelier-preview-link atelier-preview-footer">View all notifications</Link>
        </Content>
      </DialogPortal>
    </Dialog>
  );
}

export function StudentHeader({ instituteName, instituteLogoUrl, studentName, flashEnabled, title }: Branding & {
  studentName: string;
  flashEnabled: boolean;
  title: string;
}) {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const parent = pathname === "/student/ranking/global" ? "/student/ranking" :
    pathname === "/student/help/install" ? "/account" :
    pathname === "/student/notifications" || pathname === "/account" ? "/student" : null;
  return (
    <>
      <header className="atelier-header">
        {parent ? (
          <Link className="atelier-control sv-mobile-back" href={parent}
            aria-label={parent === "/account" ? "Back to account" : parent === "/student/ranking" ? "Back to institute ranking" : "Back to home"}>
            <ArrowLeft aria-hidden="true" />
          </Link>
        ) : <StudentDrawer instituteName={instituteName} instituteLogoUrl={instituteLogoUrl} flashEnabled={flashEnabled} container={container} />}
        <div className="sv-mobile-identity">
          <span className="sv-mobile-title">{title}</span>
          <Brand role="STUDENT" instituteName={instituteName} logoUrl={instituteLogoUrl} className="atelier-mobile-brand" />
        </div>
        <StudentPageContext title={title} />
        <div className="atelier-header-actions">
          <StudentNotifications container={container} />
          <UserMenu user={{ name: studentName, role: "STUDENT" }} container={container} student />
        </div>
      </header>
      <StudentConnectionStatus />
      <div ref={setContainer} />
    </>
  );
}
