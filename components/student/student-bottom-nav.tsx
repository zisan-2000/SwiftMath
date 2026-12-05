"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, Brain, Home, Layers, Trophy } from "lucide-react";
import { useNotificationSync } from "@/components/nav/notification-sync-provider";

const destinations = [
  { href: "/student", label: "Home", Icon: Home },
  { href: "/student/practice", label: "Practice", Icon: Layers },
  { href: "/student/flash-anzan", label: "Flash Anzan", Icon: Brain },
  { href: "/student/homework", label: "Homework", Icon: BookMarked },
  { href: "/student/ranking", label: "Ranking", Icon: Trophy },
];

export function StudentBottomNav({ flashEnabled }: { flashEnabled: boolean }) {
  const pathname = usePathname();
  const { navBadges } = useNotificationSync();
  return (
    <nav
      className="sv-dock"
      data-flash={flashEnabled || undefined}
      aria-label="Quick navigation"
    >
      {destinations
        .filter(({ href }) => flashEnabled || href !== "/student/flash-anzan")
        .map(({ href, label, Icon }) => {
          const active =
            pathname === href ||
            (href !== "/student" && pathname.startsWith(`${href}/`));
          const examAvailable = href === "/student" && navBadges[href] === "!";
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              {label}
              {examAvailable && (
                <span className="sv-dock-dot">
                  <span className="sr-only">Exam available</span>
                </span>
              )}
            </Link>
          );
        })}
    </nav>
  );
}
