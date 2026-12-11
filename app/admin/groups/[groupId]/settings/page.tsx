import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import type { Metadata } from "next";

import { listInstituteTeacherOptions } from "@/server/admin";
import { loadAdminGroupPageContext } from "@/server/admin-page";
import { AdminGroupShell } from "@/components/admin/admin-group-shell";
import { DeleteAdminGroupSection } from "@/components/admin/delete-admin-group-section";
import { EditGroupForm } from "@/components/admin/edit-group-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Group settings",
};

export default async function AdminGroupSettingsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { admin, institute, group } = await loadAdminGroupPageContext(groupId);

  const [canManage, hasAssignmentPermission] = await Promise.all([
    can(admin, PERMISSIONS.GROUP_MANAGE),
    can(admin, PERMISSIONS.GROUP_ASSIGN_TEACHER),
  ]);
  const canAssign = canManage && hasAssignmentPermission;
  const teacherIds = group.teacherAssignments.map((row) => row.teacherId);
  const teachers = canAssign
    ? await listInstituteTeacherOptions(admin.instituteId, teacherIds)
    : group.teacherAssignments.map(({ teacher }) => teacher);

  return (
    <AdminGroupShell
      user={admin}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      subtitle={canManage ? "Manage the group name and assigned teachers." : "View group details."}
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Group details</CardTitle>
        </CardHeader>
        <CardContent>
          <EditGroupForm
            groupId={group.id}
            defaultName={group.name}
            defaultTeacherIds={teacherIds}
            defaultRevision={group.assignmentRevision}
            canAssign={canAssign}
            canManage={canManage}
            teachers={teachers}
          />
        </CardContent>
      </Card>

      {canManage && <Card className="mt-6 border-border">
        <CardHeader>
          <CardTitle className="text-base">Remove group</CardTitle>
        </CardHeader>
        <CardContent>
          <DeleteAdminGroupSection
            groupId={group.id}
            groupName={group.name}
            studentCount={group._count.students}
          />
        </CardContent>
      </Card>}
    </AdminGroupShell>
  );
}
