"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DockIcon, WorkspaceDock } from "@/components/nav/workspace-dock";
import { useNotificationSync } from "@/components/nav/notification-sync-provider";
import { getActiveHref, NAV_ITEMS } from "@/components/nav/nav-config";

const destinations = NAV_ITEMS.STUDENT.filter(
  ({ href }) => href !== "/student/notifications" && href !== "/student/help/install",
);

export function StudentBottomNav({ flashEnabled }: { flashEnabled: boolean }) {
  const pathname = usePathname();
  const { hasPendingExam } = useNotificationSync();
  const activeHref = getActiveHref(NAV_ITEMS.STUDENT, pathname);
  return (
    <WorkspaceDock className="atelier-dock" label="Quick navigation">
      {destinations
        .filter(({ href }) => flashEnabled || href !== "/student/flash-anzan")
        .map(({ href, label, icon: Icon }) => {
          const examAvailable = href === "/student" && hasPendingExam;
          return (
            <Link
              key={href}
              href={href}
              aria-current={activeHref === href ? (pathname === href ? "page" : "location") : undefined}
            >
              <DockIcon icon={Icon}>
                {examAvailable && <span className="atelier-exam-dot"><span className="sr-only">Exam available</span></span>}
              </DockIcon>
              {label}
            </Link>
          );
        })}
    </WorkspaceDock>
  );
}
