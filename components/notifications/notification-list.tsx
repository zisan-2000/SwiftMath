import Link from "next/link";
import { Bell, Inbox, ArrowRight } from "lucide-react";

import {
  notificationEmptyStateCopy,
  notificationsPageHref,
  type NotificationInboxFilters,
} from "@/lib/notifications";
import { Role } from "@/lib/generated/prisma/enums";
import type { NotificationListItem } from "@/lib/notifications";
import { EmptyState } from "@/components/ui/empty-state";
import { NotificationPaginationNav } from "@/components/notifications/notification-pagination-nav";
import { NotificationRow } from "@/components/notifications/notification-row";
import { dateOnlyInDhaka } from "@/lib/homework-schedule";

/** Paginated notification inbox for student/teacher/admin roles. */
export function NotificationList({
  role,
  items,
  unreadCount,
  filters,
  pagination,
}: {
  role: Role;
  items: NotificationListItem[];
  unreadCount: number;
  filters: NotificationInboxFilters;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}) {
  if (items.length === 0) {
    const empty = notificationEmptyStateCopy(role, filters);
    if (role === Role.STUDENT) {
      const filtered = filters.read === "unread" || filters.type !== null;
      return (
        <section className="v6-inbox-empty">
          <span className="v6-icon-tile"><Inbox aria-hidden="true" /></span>
          <h2>{filtered ? empty.title : "You’re all caught up"}</h2>
          <p>{filtered ? empty.description : "Exam and learning updates will appear here."}</p>
          <Link href={filtered ? "/student/notifications" : "/student"}>{filtered ? "Show all notifications" : "Back to learning"} <ArrowRight aria-hidden="true" /></Link>
        </section>
      );
    }
    return (
      <EmptyState
        icon={Bell}
        title={empty.title}
        description={empty.description}
        className="border-0"
      />
    );
  }

  const student = role === Role.STUDENT;
  const teacher = role === Role.TEACHER;
  const today = dateOnlyInDhaka();
  const todayKey = today.getTime();
  const yesterdayKey = today.setUTCDate(today.getUTCDate() - 1);
  const grouped = new Map<string, NotificationListItem[]>();
  for (const item of items) {
    const day = dateOnlyInDhaka(item.createdAt).getTime();
    const label = !(student || teacher) ? "" : day === todayKey ? "Today" : day === yesterdayKey ? "Yesterday" : "Earlier";
    const group = grouped.get(label);
    if (group) group.push(item);
    else grouped.set(label, [item]);
  }

  return (
    <>
      {[...grouped].map(([label, rows]) => (
        <div key={label} className={teacher ? "tv7-activity-day" : undefined}>
          {label && (teacher ? <h3>{label}</h3> : <h2 className="v6-inbox-day">{label}</h2>)}
          <ul className={student ? "v6-inbox-rows" : teacher ? "tv7-ledger" : "divide-y divide-border"} aria-label={label || undefined}>
            {rows.map((item) => (
          <li key={item.id}>
            <NotificationRow item={item} studentInbox={student} studentTime={student || teacher} teacherInbox={teacher} />
          </li>
            ))}
          </ul>
        </div>
      ))}

      {role !== Role.STUDENT && unreadCount > 0 && filters.read === "all" && (
        <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          {unreadCount} unread notification{unreadCount === 1 ? "" : "s"} total
        </p>
      )}

      <NotificationPaginationNav
        role={role}
        filters={filters}
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={pagination.total}
        totalPages={pagination.totalPages}
      />
    </>
  );
}

/** Compact list for the header dropdown. */
export function NotificationDropdownList({
  role,
  items,
  onItemRead,
}: {
  role: Role;
  items: NotificationListItem[];
  onItemRead?: () => void;
}) {
  const viewAllHref = notificationsPageHref(role);

  if (items.length === 0) {
    const empty = notificationEmptyStateCopy(role, { type: null, read: "all" });
    return (
      <p className="px-3 py-6 text-center text-sm text-muted-foreground">
        {empty.description}
      </p>
    );
  }

  return (
    <ul className="max-h-80 overflow-y-auto">
      {items.map((item) => (
        <li key={item.id} className="border-b border-border last:border-b-0">
          <NotificationRow item={item} compact onRead={onItemRead} studentTime={role === Role.STUDENT} />
        </li>
      ))}
      {viewAllHref && (
        <li className="p-2">
          <Link
            href={viewAllHref}
            className="block rounded-md px-2 py-2 text-center text-sm font-medium text-primary hover:bg-accent"
          >
            View all notifications
          </Link>
        </li>
      )}
    </ul>
  );
}
