import { requirePermission } from "@/lib/session";
import { PERMISSIONS } from "@/lib/permissions";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import {
  parseTeacherActivityGroupFilter,
  teacherActivityHref,
} from "@/lib/audit-log";
import { parsePageParam } from "@/lib/pagination";
import { listTeacherAuditLogs } from "@/server/audit-log";
import { getTeacherGroup, listTeacherGroups } from "@/server/teacher";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { TeacherActivityList } from "@/components/teacher/teacher-activity-list";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";

export const metadata: Metadata = {
  title: "Your activity",
};

export default async function TeacherActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; group?: string }>;
}) {
  await requirePermission(PERMISSIONS.ACTIVITY_VIEW);
  const { teacher, institute } = await loadTeacherPageContext();
  const params = await searchParams;
  const page = parsePageParam(params.page);
  const groupId = parseTeacherActivityGroupFilter(params.group);

  if (groupId) {
    const group = await getTeacherGroup(teacher, groupId);
    if (!group) {
      notFound();
    }
  }

  const [activity, scopedGroup, groups] = await Promise.all([
    listTeacherAuditLogs(teacher, { page, groupId }),
    groupId ? getTeacherGroup(teacher, groupId) : Promise.resolve(null),
    listTeacherGroups(teacher),
  ]);

  if (page > activity.totalPages && activity.total > 0) {
    redirect(teacherActivityHref({ groupId, page: activity.totalPages }));
  }

  const subtitle = groupId && scopedGroup
    ? `Question and class-performance changes you made in ${scopedGroup.name}.`
    : "Your question and class-performance changes across all groups.";

  return (
    <TeacherPageShell
      user={teacher}
      institute={institute}
      title="Your activity"
      subtitle={subtitle}
    >
      <div className="tv7-workspace">
        <form method="get" className="tv7-editor tv7-field-row">
          <div className="grid gap-2">
            <Label htmlFor="activity-group">Group</Label>
            <select id="activity-group" name="group" defaultValue={groupId ?? ""} className="rounded-md border border-input bg-background px-3">
              <option value="">All assigned groups</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </div>
          <div className="tv7-review-actions">
            <Button type="submit">Apply filter</Button>
            {scopedGroup && <Link className="tv7-secondary" href={`/teacher/groups/${groupId}`}>Open group</Link>}
          </div>
        </form>
        <TeacherWorkspaceSection title="Recent changes">
          <TeacherActivityList
            items={activity.items}
            emptyDescription={
              groupId
                ? "You have not changed questions or class performance for this group yet."
                : "You have no recorded group changes yet."
            }
            pagination={{
              groupId,
              page: activity.page,
              pageSize: activity.pageSize,
              total: activity.total,
              totalPages: activity.totalPages,
            }}
          />
        </TeacherWorkspaceSection>
      </div>
    </TeacherPageShell>
  );
}
