import { ScrollText } from "lucide-react";

import { formatAuditActionLabel, formatAuditTimestamp } from "@/lib/audit-log";
import type { PaginatedList } from "@/lib/pagination";
import type { AuditLogListItem } from "@/server/audit-log";
import { Role } from "@/lib/generated/prisma/enums";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationNav } from "@/components/ui/pagination-nav";

const roleLabels: Record<Role, string> = {
  [Role.ADMIN]: "Admin",
  [Role.TEACHER]: "Teacher",
  [Role.STUDENT]: "Student",
  [Role.SUPER_ADMIN]: "Super admin",
};

export function ActivityLogPanel({
  basePath,
  items,
  query,
  ...pagination
}: PaginatedList<AuditLogListItem> & {
  basePath: string;
  query: Record<string, string | undefined>;
}) {
  return (
    <section aria-labelledby="activity-events" className="overflow-hidden rounded-xl border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
        <h2 id="activity-events" className="text-base font-semibold">Recorded events</h2>
        <p className="text-sm text-muted-foreground">{pagination.total} matching</p>
      </header>
      {items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No matching activity"
          description="Try another event type or date range."
          className="border-0"
        />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((entry) => (
            <li key={entry.id} className="flex flex-col items-start gap-2 px-4 py-4 sm:flex-row sm:justify-between sm:px-5">
              <div className="min-w-0 space-y-1.5">
                <p className="break-words text-sm text-foreground">{entry.summary}</p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 break-words text-xs text-muted-foreground">
                  <span>{entry.actorName}</span>
                  <span aria-hidden>·</span>
                  <span>{roleLabels[entry.actorRole]}</span>
                  <span aria-hidden>·</span>
                  <time dateTime={entry.createdAt.toISOString()}>{formatAuditTimestamp(entry.createdAt)}</time>
                </p>
              </div>
              <Badge variant="secondary">{formatAuditActionLabel(entry.action)}</Badge>
            </li>
          ))}
        </ul>
      )}
      <PaginationNav basePath={basePath} query={query} {...pagination} />
    </section>
  );
}