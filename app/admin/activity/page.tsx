import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  AUDIT_ACTION_FILTER_OPTIONS,
  formatAuditActionLabel,
  parseAuditActionFilter,
  parseAuditDateRange,
  recentAuditDates,
} from "@/lib/audit-log";
import { parsePageParam } from "@/lib/pagination";
import { PERMISSIONS } from "@/lib/permissions";
import { listInstituteAuditLogs } from "@/server/audit-log";
import { loadAdminPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { ActivityLogPanel } from "@/components/admin/activity-log-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHref } from "@/components/ui/pagination-nav";

export const metadata: Metadata = { title: "Activity log" };

const basePath = "/admin/activity";
const presets = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 60, label: "60 days" },
  { days: 180, label: "180 days" },
];

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string; from?: string; to?: string }>;
}) {
  const { admin, institute } = await loadAdminPageContext();
  if (!(await can(admin, PERMISSIONS.ACTIVITY_VIEW))) redirect("/403");

  const { page: pageParam, action, from, to } = await searchParams;
  const page = parsePageParam(pageParam);
  const actionFilter = parseAuditActionFilter(action);
  const query = { action: actionFilter ?? undefined, from, to };
  const dates = parseAuditDateRange(from, to);
  const activity = dates
    ? await listInstituteAuditLogs(admin, { page, action: actionFilter, dates })
    : null;
  if (activity && activity.total > 0 && page > activity.totalPages) {
    redirect(pageHref(basePath, activity.totalPages, query));
  }

  return (
    <AdminPageShell
      user={admin}
      institute={institute}
      title="Activity log"
      subtitle="Review recorded changes across your institute."
    >
      <section aria-labelledby="activity-filters" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <h2 id="activity-filters" className="text-base font-semibold">Filter activity</h2>
        <Form action={basePath} key={pageHref(basePath, 1, query)} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto]">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="activity-action">Event type</Label>
            <select id="activity-action" name="action" defaultValue={actionFilter ?? ""} className="h-11 w-full rounded-md border border-input bg-background px-2 text-sm">
              <option value="">All events</option>
              {AUDIT_ACTION_FILTER_OPTIONS.map((event) => (
                <option key={event} value={event}>{formatAuditActionLabel(event)}</option>
              ))}
            </select>
          </div>
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="activity-from">From</Label>
            <Input className="h-11 min-w-0" id="activity-from" name="from" type="date" defaultValue={from} />
          </div>
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="activity-to">Through</Label>
            <Input className="h-11 min-w-0" id="activity-to" name="to" type="date" defaultValue={to} />
          </div>
          <Button className="h-11" type="submit">Apply filters</Button>
        </Form>
        <nav className="flex flex-wrap gap-2" aria-label="Activity date ranges">
          <Button asChild size="sm" variant={!from && !to ? "secondary" : "outline"}>
            <Link href={pageHref(basePath, 1, { action: query.action })}>All time</Link>
          </Button>
          {presets.map(({ days, label }) => {
            const range = recentAuditDates(days);
            return (
              <Button key={days} asChild size="sm" variant={from === range.from && to === range.to ? "secondary" : "outline"}>
                <Link href={pageHref(basePath, 1, { ...range, action: query.action })}>{label}</Link>
              </Button>
            );
          })}
          {(actionFilter || from || to) && <Button asChild size="sm" variant="ghost"><Link href={basePath}>Clear filters</Link></Button>}
        </nav>
        <p className="text-xs text-muted-foreground">Dates and times use Bangladesh time.</p>
      </section>

      <div className="mt-5">
        {activity
          ? <ActivityLogPanel {...activity} basePath={basePath} query={query} />
          : <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">Choose valid dates. The end date must be on or after the start date.</p>}
      </div>
    </AdminPageShell>
  );
}