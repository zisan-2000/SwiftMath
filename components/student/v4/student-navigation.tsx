"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings2 } from "lucide-react";
import { getActiveHref, NAV_ITEMS } from "@/components/nav/nav-config";
import { useNotificationSync } from "@/components/nav/notification-sync-provider";

const items = [
  ...NAV_ITEMS.STUDENT,
  { href: "/account", label: "Account", icon: Settings2 },
];

const groups = [
  { label: "Learn", items: items.filter(({ href }) => ["/student", "/student/practice", "/student/flash-anzan", "/student/homework"].includes(href)) },
  { label: "Achievements", items: items.filter(({ href }) => href === "/student/ranking") },
  { label: "Personal", items: items.filter(({ href }) => ["/student/notifications", "/student/help/install", "/account"].includes(href)) },
];

export function StudentNavigation({
  flashEnabled,
  onNavigate,
}: {
  flashEnabled: boolean;
  onNavigate?: () => void;
}) {
  const active = getActiveHref(items, usePathname());
  const { unreadCount, hasPendingExam } = useNotificationSync();
  return (
    <nav className="atelier-navigation" aria-label="Primary navigation">
      {groups.map(({ label, items }) => (
        <div key={label} className="atelier-nav-group">
          <p>{label}</p>
          <ul>
            {items.filter(({ href }) => flashEnabled || href !== "/student/flash-anzan").map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} aria-current={active === href ? "page" : undefined} onNavigate={onNavigate}>
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                  {href === "/student" && hasPendingExam && (
                    <span className="atelier-exam-dot"><span className="sr-only">Exam available</span></span>
                  )}
                  {href === "/student/notifications" && unreadCount > 0 && (
                    <span className="atelier-nav-count">
                      <span aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>
                      <span className="sr-only">{unreadCount} unread</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function StudentPageContext({ title }: { title: string }) {
  const active = getActiveHref(items, usePathname());
  const group = groups.find(({ items }) => items.some(({ href }) => href === active));
  const label = group?.items.find(({ href }) => href === active)?.label;
  const parent = label === title ? group?.label : label;
  return (
    <p className="atelier-context">
      {parent && <span>{parent}</span>}
      <strong>{title}</strong>
    </p>
  );
}
