import type { Metadata } from "next";
import { PERMISSIONS } from "@/lib/permissions";
import { loadAdminStudentPageContext } from "@/server/admin-page";
import { getStudentClassPerformanceForAdmin } from "@/server/class-performance";
import { getAdminStudentAcademicLevel, listAcademicLevels } from "@/server/academic-levels";
import { can } from "@/server/permissions";
import { ActiveToggle } from "@/components/admin/active-toggle";
import { AdminAcademicLevelForm } from "@/components/admin/admin-academic-level-form";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import styles from "@/components/admin/people-profile.module.css";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/nav/back-link";
import { PermissionControlsPanel } from "@/components/permission-controls-panel";
import { StudentProgressPanel } from "@/components/student-progress-panel";
import { ClassPerformanceHistory } from "@/components/class-performance-history";
import { StudentContactForm } from "@/components/student-contact-form";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { resetUserPasswordAction } from "../../actions";
import { setStudentPermissionAction, updateAdminStudentContactAction } from "./actions";

export async function generateMetadata({ params }: {
  params: Promise<{ studentId: string }>;
}): Promise<Metadata> {
  const { studentId } = await params;
  const { progress } = await loadAdminStudentPageContext(studentId);
  return { title: progress.student.name };
}

export default async function AdminStudentProgressPage({ params }: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  const { admin, institute, progress, studentPermissions } = await loadAdminStudentPageContext(studentId);
  const [classPerformance, academicAssignment, mayAssign, mayEdit, mayReset, mayToggle, mayManagePermissions] = await Promise.all([
    getStudentClassPerformanceForAdmin(admin, studentId),
    getAdminStudentAcademicLevel(admin, studentId),
    can(admin, PERMISSIONS.STUDENT_ASSIGN_ACADEMIC_LEVEL),
    can(admin, PERMISSIONS.STUDENT_CREATE),
    can(admin, PERMISSIONS.STUDENT_RESET_PASSWORD),
    can(admin, PERMISSIONS.STUDENT_DISABLE),
    can(admin, PERMISSIONS.STUDENT_PERMISSIONS_MANAGE),
  ]);
  const academicLevels = mayAssign ? await listAcademicLevels(admin.instituteId) : [];
  const assigned = academicAssignment?.academicLevelId && academicAssignment.academicLevel
    ? { id: academicAssignment.academicLevelId, name: academicAssignment.academicLevel.name }
    : null;
  const { student, group, isActive } = progress;

  return (
    <AdminPageShell user={admin} institute={institute} title={student.name} subtitle="Student profile">
      <BackLink href="/admin/students">All students</BackLink>
      <div className={cn(styles.profile, "space-y-6")}>
        <section aria-label="Student details" className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 text-sm wrap-anywhere">{student.email}</p>
            <Badge variant={isActive ? "outline" : "muted"}>{isActive ? "Active" : "Disabled"}</Badge>
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Group</dt><dd>{group?.name ?? "Unassigned"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Academic Level</dt><dd>{assigned?.name ?? "Unassigned"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Practice Sub-level</dt><dd>{student.currentLevel?.name ?? "Unassigned"}</dd></div>
          </dl>
        </section>
        <nav aria-label="Student profile sections" className="flex flex-wrap gap-x-4 text-sm font-medium">
          <a href="#learning" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Learning progress</a>
          <a href="#student-settings" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Student settings</a>
          {(mayReset || mayToggle || mayManagePermissions) && <a href="#student-access" className="inline-flex min-h-11 items-center rounded-sm hover:underline">Account access</a>}
        </nav>
        <section id="learning" className="scroll-mt-24 space-y-3" aria-labelledby="learning-heading">
          <h2 id="learning-heading" className="text-lg font-semibold">Learning progress</h2>
          <StudentProgressPanel progress={progress} levelLabel="Practice Sub-level" />
          {classPerformance && <ClassPerformanceHistory history={classPerformance} />}
        </section>
        <section id="student-settings" className="scroll-mt-24 space-y-3" aria-labelledby="student-settings-heading">
          <h2 id="student-settings-heading" className="text-lg font-semibold">Student settings</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader><CardTitle className="text-base">Contact information</CardTitle></CardHeader>
              <CardContent>
                {mayEdit ? <StudentContactForm action={updateAdminStudentContactAction.bind(null, studentId)} contactNumber={student.contactNumber ?? null} />
                  : <p className="text-sm">{student.contactNumber ?? "No contact number"}</p>}
              </CardContent>
            </Card>
            <Card className="min-w-0">
              <CardHeader><CardTitle className="text-base">Academic placement</CardTitle></CardHeader>
              <CardContent>
                {mayAssign ? <AdminAcademicLevelForm studentId={studentId} level={assigned} levels={academicLevels} />
                  : <p className="text-sm">{assigned?.name ?? "Unassigned"}</p>}
              </CardContent>
            </Card>
          </div>
        </section>
        {(mayReset || mayToggle || mayManagePermissions) && (
          <section id="student-access" className="scroll-mt-24 space-y-4" aria-labelledby="student-access-heading">
            <h2 id="student-access-heading" className="text-lg font-semibold">Account access</h2>
            {(mayReset || mayToggle) && <Card><CardContent className="flex flex-wrap items-start gap-3 p-4">
              {mayReset && <ResetPasswordForm action={resetUserPasswordAction.bind(null, studentId, "STUDENT")} />}
              {mayToggle && <ActiveToggle userId={studentId} targetRole="STUDENT" isActive={isActive} />}
            </CardContent></Card>}
            {mayManagePermissions && <PermissionControlsPanel
              title="Student permissions"
              description="Manage this student's access to learning activities."
              emptyTitle="No configurable student permissions"
              emptyDescription="Student access follows the current role, group, level and account status."
              permissions={studentPermissions}
              action={setStudentPermissionAction.bind(null, studentId)}
            />}
          </section>
        )}
      </div>
    </AdminPageShell>
  );
}
