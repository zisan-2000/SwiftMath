import type { Metadata } from "next";
import { Boxes } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import { listInstituteGroups, listInstituteTeacherOptions } from "@/server/admin";
import { loadAdminPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminGroupDirectory } from "@/components/admin/admin-group-directory";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { BackLink } from "@/components/nav/back-link";
import { CreateGroupDialog } from "@/components/admin/create-group-dialog";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Groups" };

export default async function AdminGroupsPage({ searchParams }: {
  searchParams: Promise<{ assignment?: string | string[] }>;
}) {
  const { admin, institute } = await loadAdminPageContext();
  const [groups, canManage, canAssign, { assignment }] = await Promise.all([
    listInstituteGroups(admin.instituteId),
    can(admin, PERMISSIONS.GROUP_MANAGE),
    can(admin, PERMISSIONS.GROUP_ASSIGN_TEACHER),
    searchParams,
  ]);
  const teachers = canManage && canAssign ? await listInstituteTeacherOptions(admin.instituteId) : [];
  const filter = assignment === "unassigned" ? "unassigned" : "all";

  return (
    <AdminPageShell
      user={admin}
      institute={institute}
      title="Groups"
      subtitle="Find groups, check teacher assignments, and open student rosters."
      actions={canManage ? <CreateGroupDialog teachers={teachers} canAssign={canAssign} /> : undefined}
    >
      <BackLink href="/admin">Admin dashboard</BackLink>
      {groups.length === 0 ? (
        <EmptyState
          icon={Boxes}
          className="mt-5"
          title="No groups yet"
          description={canManage ? "Create a group to organize students and teachers." : "Your institute has no groups."}
        />
      ) : (
        <AdminGroupDirectory
          key={filter}
          initialFilter={filter}
          groups={groups.map((group) => ({
            id: group.id,
            name: group.name,
            teachers: group.teacherAssignments.map(({ teacher }) => teacher.name),
            students: group._count.students,
          }))}
        />
      )}
    </AdminPageShell>
  );
}
