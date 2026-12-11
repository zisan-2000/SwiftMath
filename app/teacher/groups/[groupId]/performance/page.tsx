import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, Trophy } from "lucide-react";

import { getGroupClassPerformanceWorkspace } from "@/server/class-performance";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { ClassPerformanceEntryForm } from "@/components/teacher/class-performance-entry-form";
import { ClassPerformanceTrendChart } from "@/components/teacher/class-performance-trend-chart";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { Button } from "@/components/ui/button";
import { TeacherWorkspaceLink, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { EmptyState } from "@/components/ui/empty-state";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { CLASS_PERFORMANCE_NOT_ENTERED } from "@/lib/class-performance";

export const metadata: Metadata = { title: "Class performance" };

export default async function ClassPerformancePage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const [{ groupId }, query] = await Promise.all([params, searchParams]);
  const { teacher, institute, group } =
    await loadTeacherGroupPageContext(groupId);
  const workspace = await getGroupClassPerformanceWorkspace(
    teacher,
    groupId,
    query.date,
  );

  if (!workspace) return null;
  const [mayRecord, mayViewRanking] = await Promise.all([
    can(teacher, PERMISSIONS.CLASS_PERFORMANCE_MANAGE),
    can(teacher, PERMISSIONS.ANALYTICS_VIEW),
  ]);

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Class performance" subtitle={group.name}
      actions={
        <Button asChild variant="outline">
          <Link href={`/teacher/groups/${groupId}/performance/ranking`}>
            <Trophy className="h-4 w-4" /> Class ranking
          </Link>
        </Button>
      }
    >
      <div className="tv7-workspace">
      {mayRecord ? <ClassPerformanceEntryForm
        key={`${groupId}:${workspace.selectedDate}`}
        groupId={groupId}
        selectedDate={workspace.selectedDate}
        maximumMark={workspace.maximumMark}
        students={workspace.students}
        isExisting={workspace.isExisting}
        sheetId={workspace.sheetId}
        revision={workspace.revision}
      /> : <TeacherWorkspaceSection title="Saved class marks" description={workspace.selectedDate}>
        {workspace.isExisting ? (
          <ul className="tv7-ledger">
            {workspace.students.map((student) => (
              <li className="tv7-work-row" key={student.id}>
                <h3>{student.name}</h3>
                <p>{student.status === CLASS_PERFORMANCE_NOT_ENTERED ? "Not entered" : `${student.mark}/${workspace.maximumMark} · ${student.status === "ABSENT" ? "Absent" : "Present"}`}</p>
              </li>
            ))}
          </ul>
        ) : <p className="tv7-empty">There is no saved record for this date.</p>}
      </TeacherWorkspaceSection>}

      <TeacherWorkspaceSection title="Saved class dates">
        {workspace.history.length ? (
          <div className="tv7-work-columns tv7-work-stack">
            <ul className="tv7-ledger">
              {workspace.history.map((row) => (
                <li key={row.date}><TeacherWorkspaceLink href={`/teacher/groups/${groupId}/performance?date=${row.date}`} title={row.label} detail={`${row.averagePercentage}% average · Max ${row.maximumMark} · ${row.presentCount} present · ${row.absentCount} absent`} icon={CalendarCheck} /></li>
              ))}
            </ul>
            <ClassPerformanceTrendChart data={workspace.history} />
          </div>
        ) : <EmptyState icon={CalendarCheck} title="No saved class dates" description="Save marks to start the group history." />}
        {mayViewRanking && <Link className="tv7-secondary mt-3" href={`/teacher/ranking?view=group:${groupId}`}>Exam and practice ranking</Link>}
      </TeacherWorkspaceSection>
      </div>
    </TeacherGroupShell>
  );
}
