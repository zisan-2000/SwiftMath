import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import { loadAdminTeacherPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import styles from "@/components/admin/people-profile.module.css";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/nav/back-link";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { EditTeacherForm } from "@/components/admin/edit-teacher-form";
import { PermissionControlsPanel } from "@/components/permission-controls-panel";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resetUserPasswordAction } from "../../actions";
import { setTeacherPermissionAction } from "./actions";

export async function generateMetadata({ params }: {
  params: Promise<{ teacherId: string }>;
}): Promise<Metadata> {
  const { teacherId } = await params;
  const { teacher } = await loadAdminTeacherPageContext(teacherId);
  return { title: teacher.name };
}

export default async function AdminEditTeacherPage({ params }: {
  params: Promise<{ teacherId: string }>;
}) {
  const { teacherId } = await params;
  const { admin, institute, teacher, teacherPermissions } = await loadAdminTeacherPageContext(teacherId);
  const [mayEdit, mayReset, mayToggle, mayManagePermissions] = await Promise.all([
    can(admin, PERMISSIONS.TEACHER_CREATE),
    can(admin, PERMISSIONS.TEACHER_RESET_PASSWORD),
    can(admin, PERMISSIONS.TEACHER_DISABLE),
    can(admin, PERMISSIONS.TEACHER_PERMISSIONS_MANAGE),
  ]);

  return (
    <AdminPageShell user={admin} institute={institute} title={teacher.name} subtitle="Teacher profile">
      <BackLink href="/admin/teachers">All teachers</BackLink>
      <div className={cn(styles.profile, "space-y-5")}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
          <p className="min-w-0 text-sm wrap-anywhere">{teacher.email}</p>
          <Badge variant={teacher.isActive ? "outline" : "muted"}>{teacher.isActive ? "Active" : "Disabled"}</Badge>
        </div>
        <nav aria-label="Teacher profile sections" className="flex flex-wrap gap-x-4 text-sm font-medium">
          <a href="#assigned-groups" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Groups</a>
          {mayEdit && <a href="#teacher-details" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Profile details</a>}
          {(mayReset || mayToggle) && <a href="#teacher-access" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Account access</a>}
          {mayManagePermissions && <a href="#teacher-permissions" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Permissions</a>}
        </nav>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <section id="assigned-groups" aria-labelledby="assigned-groups-heading" className="min-w-0 scroll-mt-24 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <h2 id="assigned-groups-heading" className="font-semibold">Assigned groups ({teacher.groupAssignments.length})</h2>
              <Link href="/admin/groups" className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium hover:underline">All groups</Link>
            </div>
            {teacher.groupAssignments.length ? (
              <ul className="divide-y divide-border">
                {teacher.groupAssignments.map(({ group }) => (
                  <li key={group.id}>
                    <Link href={`/admin/groups/${group.id}/settings`} className="flex min-h-11 items-center justify-between gap-2 rounded-sm py-1 text-sm hover:underline">
                      <span className="min-w-0 wrap-anywhere">{group.name}</span>
                      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No groups assigned.</p>}
          </section>
          {mayEdit && <Card id="teacher-details" className="min-w-0 scroll-mt-24">
            <CardHeader><CardTitle className="text-base">Profile details</CardTitle></CardHeader>
            <CardContent><EditTeacherForm teacherId={teacher.id} defaultName={teacher.name} defaultEmail={teacher.email} /></CardContent>
          </Card>}
        </div>
        {(mayReset || mayToggle) && <Card id="teacher-access" className="scroll-mt-24">
          <CardHeader><CardTitle className="text-base">Account access</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-start gap-3">
            {mayReset && <ResetPasswordForm action={resetUserPasswordAction.bind(null, teacher.id, "TEACHER")} />}
            {mayToggle && <ActiveToggle userId={teacher.id} targetRole="TEACHER" isActive={teacher.isActive} />}
          </CardContent>
        </Card>}
        {mayManagePermissions && <div id="teacher-permissions" className="scroll-mt-24">
          <PermissionControlsPanel
            title="Teacher permissions"
            description="Manage this teacher’s access to group tools."
            emptyTitle="No configurable teacher permissions"
            emptyDescription="Teacher access follows the current role and group assignments."
            permissions={teacherPermissions}
            action={setTeacherPermissionAction.bind(null, teacher.id)}
          />
        </div>}
      </div>
    </AdminPageShell>
  );
}
