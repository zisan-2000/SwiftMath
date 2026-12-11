import type { Metadata } from "next";
import Link from "next/link";

import { listGroupLevelTimeRules } from "@/server/teacher";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { GroupLevelTimeRules } from "@/components/teacher/group-level-time-rules";
import { DeleteGroupSection } from "@/components/teacher/delete-group-section";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Group settings",
};

export default async function GroupSettingsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);
  const [timeRules, mayManage, mayOverride] = await Promise.all([
    listGroupLevelTimeRules(teacher, groupId),
    can(teacher, PERMISSIONS.GROUP_MANAGE),
    can(teacher, PERMISSIONS.GROUP_QUESTION_OVERRIDE),
  ]);

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Group settings" subtitle={group.name}
    >
      <div className="tv7-workspace">
      <Card className="tv7-editor">
        <CardHeader className="border-b border-border">
          <CardTitle className="text-base">Question bank overrides</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enable or disable institute questions for students in this group.
          </p>
        </CardHeader>
        <CardContent className="pt-6">
          <Button asChild variant="outline">
            <Link href={`/teacher/groups/${groupId}/questions`}>
              {mayOverride ? "Manage question overrides" : "View question overrides"}
            </Link>
          </Button>
        </CardContent>
      </Card>

      {timeRules && timeRules.length > 0 && (
        <Card className="tv7-editor">
          <CardHeader className="border-b border-border">
            <CardTitle className="text-base">Level time limits</CardTitle>
            <p className="text-sm text-muted-foreground">
              {mayManage ? "Leave the override blank and save to use the institute’s default." : "These are the effective practice timers for this group."}
            </p>
          </CardHeader>
          <CardContent className="p-0">
            <GroupLevelTimeRules groupId={group.id} rules={timeRules} mayEdit={mayManage} />
          </CardContent>
        </Card>
      )}

      {mayManage && <details className="tv7-disclosure">
        <summary>Group deletion</summary>
        <Card className="tv7-editor border-destructive/20">
        <CardHeader>
          <CardTitle className="text-base text-destructive">Danger zone</CardTitle>
        </CardHeader>
        <CardContent>
          <DeleteGroupSection
            groupId={group.id}
            groupName={group.name}
            studentCount={group.students.length}
          />
        </CardContent>
      </Card>
      </details>}
      {!mayOverride && !mayManage && <p className="tv7-empty">Group configuration is managed by staff with edit access.</p>}
      </div>
    </TeacherGroupShell>
  );
}
