import { requirePermission } from "@/lib/session";
import { PERMISSIONS } from "@/lib/permissions";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatSpeedDuration } from "@/lib/practice-speed";
import { getGroupPracticeAnalytics } from "@/server/analytics";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { PracticeActivityChart } from "@/components/practice-activity-chart";
import { TeacherFacts, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { StudentAnalyticsTable } from "@/components/teacher/student-analytics-table";
import { EmptyState } from "@/components/ui/empty-state";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ groupId: string }>;
}): Promise<Metadata> {
  const { groupId } = await params;
  const { group } = await loadTeacherGroupPageContext(groupId);
  return { title: `${group.name} analytics` };
}

export default async function GroupAnalyticsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  await requirePermission(PERMISSIONS.ANALYTICS_VIEW);
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);
  const analytics = await getGroupPracticeAnalytics(teacher, groupId);

  if (!analytics) {
    notFound();
  }

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Practice analytics" subtitle={`${group.name} · Last 7 days`}
    >
      <div className="tv7-workspace">
        <TeacherWorkspaceSection title="Classroom progress">
          <TeacherFacts facts={[
            { label: "Student completion", value: analytics.studentCount ? `${analytics.studentCompletionRate}%` : "—", detail: `${analytics.studentsPassed} of ${analytics.studentCount} passed an attempt` },
            { label: "Attempt pass rate", value: analytics.totalSessions ? `${analytics.passRate}%` : "—", detail: `${analytics.totalSessions} finished timed attempts` },
            { label: "Average accuracy", value: analytics.totalSessions ? `${analytics.avgAccuracy}%` : "—", detail: `${analytics.retryCount} failed timed attempts` },
          ]} />
        </TeacherWorkspaceSection>
        <TeacherWorkspaceSection title="Practice by day">
          <PracticeActivityChart data={analytics.daily} empty={analytics.totalSessions === 0} description="Finished timed attempts in this group" />
          <details className="tv7-disclosure mt-3">
            <summary>Read daily activity</summary>
            <ul className="tv7-ledger">{analytics.daily.map((day) => (
              <li key={day.date} className="tv7-work-row">{day.label}: {day.sessions} finished · {day.passed} passed</li>
            ))}</ul>
          </details>
        </TeacherWorkspaceSection>
        <TeacherWorkspaceSection title="Speed among passed attempts">
          <TeacherFacts facts={[
            { label: "Fastest pass", value: formatSpeedDuration(analytics.speed.fastestPassMs) },
            { label: "Average pass time", value: formatSpeedDuration(analytics.speed.avgPassMs) },
          ]} />
        </TeacherWorkspaceSection>
        <TeacherWorkspaceSection title="By student">
      {analytics.studentSummaries.length === 0 ? (
        <EmptyState
          title="No students in this group"
          description="Add students to see per-student analytics here."
        />
      ) : (
        <StudentAnalyticsTable
          groupId={groupId}
          rows={analytics.studentSummaries}
        />
      )}
        </TeacherWorkspaceSection>
      </div>
    </TeacherGroupShell>
  );
}
