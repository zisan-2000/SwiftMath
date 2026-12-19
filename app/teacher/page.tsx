import { TeacherWorkspaceLink } from "@/components/teacher/v7/workspace";
import type { Metadata } from "next";
import { can } from "@/server/permissions";
import { FLASH_STAFF_PERMISSIONS, PERMISSIONS } from "@/lib/permissions";
import { teacherGroupScope, teacherHomeworkScope } from "@/server/group-access";
import { prisma } from "@/lib/prisma";
import { getTeacherDashboardAnalytics } from "@/server/analytics";
import { syncTeacherExamClosedNotifications } from "@/server/notifications";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { TeacherDashboard } from "@/components/dashboard/teacher-dashboard";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { APP_NAME } from "@/lib/constants";
import { flashAnzanEnabled } from "@/server/flash-anzan-flag";
export const metadata: Metadata = { title: "Teacher" };
export default async function TeacherDashboardPage() {
  const { teacher, institute } = await loadTeacherPageContext();
  const [,
    viewAnalytics,
    canManageHomework,
    canScheduleExams,
    canManagePerformance,
    flashAccess,
  ] = await Promise.all([
    syncTeacherExamClosedNotifications(teacher.id, teacher.instituteId),
    can(teacher, PERMISSIONS.ANALYTICS_VIEW),
    can(teacher, PERMISSIONS.HOMEWORK_MANAGE),
    can(teacher, PERMISSIONS.EXAM_SCHEDULE),
    can(teacher, PERMISSIONS.CLASS_PERFORMANCE_MANAGE),
    flashAnzanEnabled()
      ? Promise.all(FLASH_STAFF_PERMISSIONS.map((permission) => can(teacher, permission)))
      : [],
  ]);
  const now = new Date();
  const [groups, studentCount, analytics, pendingHomework, nextExam] = await Promise.all([
    prisma.group.findMany({
      where: teacherGroupScope(teacher),
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.count({
      where: {
        role: "STUDENT",
        instituteId: teacher.instituteId,
        group: teacherGroupScope(teacher),
      },
    }),
    viewAnalytics ? getTeacherDashboardAnalytics(teacher) : null,
    canManageHomework ? prisma.homeworkSubmission.count({
      where: {
        status: "SUBMITTED",
        expectation: {
          instituteId: teacher.instituteId,
          occurrence: { cancelledAt: null, schedule: teacherHomeworkScope(teacher) },
        },
      },
    }) : null,
    canScheduleExams ? prisma.scheduledExam.findFirst({
      where: { instituteId: teacher.instituteId, group: teacherGroupScope(teacher), opensAt: { gt: now } },
      orderBy: [{ opensAt: "asc" }, { id: "asc" }],
      select: { title: true, opensAt: true, group: { select: { id: true, name: true } } },
    }) : null,
  ]);
  return (
    <TeacherPageShell
      dashboard
      user={teacher}
      institute={institute}
      title="Teaching desk"
      subtitle={`Welcome, ${teacher.name.trim().split(/\s+/)[0] || "teacher"}`}
    >
      {institute?.coachEnabled && viewAnalytics && <TeacherWorkspaceLink href="/teacher/smart-coach" title="Smart Coach insights" detail="Learning progress and revision" />}
      <TeacherDashboard
        groups={groups}
        studentCount={studentCount}
        analytics={analytics}
        canManageHomework={canManageHomework}
        canScheduleExams={canScheduleExams}
        canManagePerformance={canManagePerformance}
        pendingHomework={pendingHomework}
        nextExam={nextExam}
        showFlash={flashAccess.some(Boolean)}
        installAction={<InstallAppButton appName={institute?.name ?? APP_NAME} size="sm" />}
      />
    </TeacherPageShell>
  );
}
