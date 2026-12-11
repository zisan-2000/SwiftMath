import type { Metadata } from "next";
import {
  BarChart3,
  ClipboardCheck,
  GraduationCap,
  Settings,
  Users,
  BookMarked,
} from "lucide-react";

import { getExamWindowStatus } from "@/lib/exam-window";
import { listGroupScheduledExams } from "@/server/scheduled-exam";
import { listTeacherAuditLogs } from "@/server/audit-log";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { GroupRecentActivityCard } from "@/components/teacher/group-recent-activity-card";
import { TeacherFacts, TeacherWorkspaceLink, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

export const metadata: Metadata = {
  title: "Group",
};

export default async function GroupOverviewPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);

  const [scheduledExams, recentActivity, mayViewAnalytics, mayViewActivity] = await Promise.all([
    listGroupScheduledExams(teacher, groupId),
    listTeacherAuditLogs(teacher, { groupId, limit: 10 }),
    can(teacher, PERMISSIONS.ANALYTICS_VIEW),
    can(teacher, PERMISSIONS.ACTIVITY_VIEW),
  ]);

  // Request-time exam window counts (server render).
  // eslint-disable-next-line react-hooks/purity -- wall clock is intentional per request
  const nowMs = Date.now();
  const openExams = scheduledExams.filter(
    (exam) => getExamWindowStatus(nowMs, exam.opensAt, exam.closesAt) === "open",
  ).length;
  const upcomingExams = scheduledExams.filter(
    (exam) =>
      getExamWindowStatus(nowMs, exam.opensAt, exam.closesAt) === "upcoming",
  ).length;

  const shortcuts = [
    {
      href: `/teacher/groups/${groupId}/students`,
      label: "Students",
      description: "Add students, assign levels, reset passwords",
      icon: Users,
    },
    {
      href: `/teacher/groups/${groupId}/exams`,
      label: "Exams",
      description: "Schedule windows and manage attempts",
      icon: ClipboardCheck,
    },
    {
      href: `/teacher/groups/${groupId}/performance`,
      label: "Class performance",
      description: "Record date-wise marks and view the separate ranking",
      icon: BarChart3,
    },
    {
      href: `/teacher/groups/${groupId}/homework`,
      label: "Homework",
      description: "Schedule photo homework and review submissions",
      icon: BookMarked,
    },
    {
      href: `/teacher/ranking?view=group:${groupId}`,
      label: "Exam/practice ranking",
      description: "Automatic scores, speed, and accuracy only",
      icon: GraduationCap,
    },
    {
      href: `/teacher/groups/${groupId}/analytics`,
      label: "Analytics",
      description: "Pass rate, speed, and progress charts",
      icon: BarChart3,
    },
    {
      href: `/teacher/groups/${groupId}/settings`,
      label: "Settings",
      description: "Time limits, question overrides, danger zone",
      icon: Settings,
    },
  ].filter((item) => mayViewAnalytics || (item.label !== "Analytics" && item.label !== "Exam/practice ranking"));

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      subtitle="Classroom overview"
    >
      <div className="tv7-workspace">
        <TeacherFacts facts={[
          { label: "Students", value: group.students.length },
          { label: "Open exams", value: openExams },
          { label: "Upcoming exams", value: upcomingExams },
        ]} />
        <div className="tv7-work-columns tv7-work-stack">
          <TeacherWorkspaceSection title="Teaching tools">
            <ul className="tv7-ledger">
              {shortcuts.map((item) => (
                <li key={item.href}><TeacherWorkspaceLink href={item.href} title={item.label} detail={item.description} icon={item.icon} /></li>
              ))}
            </ul>
          </TeacherWorkspaceSection>
          {mayViewActivity && recentActivity.total > 0 && (
            <GroupRecentActivityCard groupId={group.id} groupName={group.name} items={recentActivity.items} total={recentActivity.total} />
          )}
        </div>
      </div>
    </TeacherGroupShell>
  );
}
