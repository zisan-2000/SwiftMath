import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Settings } from "lucide-react";

import { Role } from "@/lib/generated/prisma/enums";
import {
  notificationInboxHref,
  parseNotificationReadFilter,
  parseNotificationTypeFilter,
  type NotificationInboxFilters,
} from "@/lib/notifications";
import { parsePageParam } from "@/lib/pagination";
import { roleHomePath } from "@/lib/roles";
import { loadNotificationsInboxData } from "@/server/notifications-page";
import type { InstituteBranding } from "@/server/institute-branding";
import { BackLink } from "@/components/nav/back-link";
import { NotificationsPageShell } from "@/components/notifications/notifications-page-shell";
import { MarkAllReadButton } from "@/components/notifications/mark-all-read-button";
import { NotificationInboxFilters as NotificationInboxFilterBar } from "@/components/notifications/notification-inbox-filters";
import { NotificationList } from "@/components/notifications/notification-list";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TeacherFacts, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";

interface NotificationsInboxShellProps {
  user: {
    id: string;
    name: string;
    role: Role;
    instituteId: string;
  };
  institute: InstituteBranding | null;
  role: Role;
  searchParams: Promise<{ page?: string; type?: string; read?: string }>;
  subtitle: string;
  cardTitle: string;
}

/** Shared notifications inbox for student, teacher, admin, and super admin. */
export async function NotificationsInboxShell({
  user,
  institute,
  role,
  searchParams,
  subtitle,
  cardTitle,
}: NotificationsInboxShellProps) {
  const params = await searchParams;
  const page = parsePageParam(params.page);
  const type = parseNotificationTypeFilter(role, params.type);
  const read = parseNotificationReadFilter(params.read);
  const filters: NotificationInboxFilters = { page, type, read };

  const { notifications, unreadCount } = await loadNotificationsInboxData(
    user,
    filters,
  );

  if (page > notifications.totalPages && notifications.total > 0) {
    redirect(
      notificationInboxHref(role, {
        page: notifications.totalPages,
        type,
        read,
      })!,
    );
  }

  const inbox = (
    <>
      <NotificationInboxFilterBar role={role} filters={filters} />
      <NotificationList
        role={role}
        items={notifications.items}
        unreadCount={unreadCount}
        filters={filters}
        pagination={{
          page: notifications.page,
          pageSize: notifications.pageSize,
          total: notifications.total,
          totalPages: notifications.totalPages,
        }}
      />
    </>
  );
  if (role === Role.STUDENT) {
    return (
      <NotificationsPageShell user={user} institute={institute} subtitle="">
        <section className="student-v6 v6-personal v6-inbox" aria-label="Activity inbox">
          <header className="v6-inbox-summary">
            <div>
              <span className="v6-icon-tile"><Bell aria-hidden="true" /></span>
              <p><strong>{unreadCount} unread</strong><small>{notifications.total} in this view</small></p>
            </div>
            <div className="v6-inbox-actions">
              <MarkAllReadButton disabled={unreadCount === 0} student />
              <Button asChild variant="outline" size="icon">
                <Link href="/account#student-alerts" aria-label="Notification settings">
                  <Settings aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </header>
          {inbox}
        </section>
      </NotificationsPageShell>
    );
  }

  if (role === Role.TEACHER) return (
    <NotificationsPageShell user={user} institute={institute} subtitle="" actions={<MarkAllReadButton disabled={unreadCount === 0} />}>
      <div className="tv7-workspace">
        <TeacherFacts facts={[{ label: "Unread", value: unreadCount }, { label: "In this view", value: notifications.total }]} />
        <TeacherWorkspaceSection title={cardTitle} action={<Link className="tv7-secondary" href="/account#teacher-alerts">Alert settings</Link>}>
          <div className="tv7-inbox">{inbox}</div>
        </TeacherWorkspaceSection>
      </div>
    </NotificationsPageShell>
  );

  if (role === Role.ADMIN) return (
    <NotificationsPageShell user={user} institute={institute} subtitle={subtitle}>
      <section aria-labelledby="admin-inbox" className="admin-notification-inbox overflow-hidden rounded-xl border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:p-5">
          <div>
            <h2 id="admin-inbox" className="text-base font-semibold">{cardTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground"><strong className="text-foreground">{unreadCount} unread</strong> · {notifications.total} in this view</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MarkAllReadButton disabled={unreadCount === 0} />
            <Button asChild variant="outline" size="sm">
              <Link href="/account#browser-push"><Settings aria-hidden="true" /> Alert settings</Link>
            </Button>
          </div>
        </header>
        {inbox}
      </section>
    </NotificationsPageShell>
  );

  return (
    <NotificationsPageShell
      user={user}
      institute={institute}
      subtitle={subtitle}
      actions={<MarkAllReadButton disabled={unreadCount === 0} />}
    >
      <BackLink href={roleHomePath(role)}>Back to dashboard</BackLink>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Unread" value={unreadCount} icon={Bell} />
        <StatCard
          label="In this view"
          value={notifications.total}
          hint={
            filters.read === "unread"
              ? "Unread only"
              : filters.type
                ? "Filtered by type"
                : "All notifications"
          }
          icon={Bell}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href="/account">
            <Settings className="h-3.5 w-3.5" />
            Notification settings
          </Link>
        </Button>
      </div>

      <Card className="mt-6 overflow-hidden">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base">{cardTitle}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">{inbox}</CardContent>
      </Card>
    </NotificationsPageShell>
  );
}
