import type { TeacherDashboardAnalytics } from "@/server/analytics";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Brain, CalendarDays, GraduationCap } from "lucide-react";
import { formatSpeedDuration } from "@/lib/practice-speed";
import { PracticeActivityChart } from "@/components/practice-activity-chart";
import { TeacherProgressChart } from "@/components/teacher/teacher-progress-chart";
import { TeacherGroupComparisonChart } from "@/components/teacher/teacher-group-comparison-chart";
import { GroupCompletionTable } from "@/components/teacher/group-completion-table";
import { TeachingFocus } from "./teaching-focus";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import {
  DashboardLink,
  DashboardMetric,
  DashboardNotice,
  DashboardSection,
} from "./dashboard-primitives";

export interface TeacherDashboardProps {
  groups: { id: string; name: string }[];
  studentCount: number;
  analytics: TeacherDashboardAnalytics | null;
  canManageHomework: boolean;
  canScheduleExams: boolean;
  canManagePerformance: boolean;
  pendingHomework: number | null;
  nextExam: { title: string | null; opensAt: Date; group: { id: string; name: string } } | null;
  showFlash: boolean;
  installAction?: ReactNode;
}

export function TeacherDashboard({
  groups,
  studentCount,
  analytics,
  canManageHomework,
  canScheduleExams,
  canManagePerformance,
  pendingHomework,
  nextExam,
  showFlash,
  installAction,
}: TeacherDashboardProps) {
  const hasReviews = pendingHomework !== null && pendingHomework > 0;
  return (
    <div className="dashboard-page teacher-dashboard tv7-dashboard" data-dashboard="teacher">
      <div className="tv7-workspace-grid">
        <section className="tv7-feature" aria-labelledby="tv7-focus" data-pending={hasReviews ? "" : undefined}>
          <div className="tv7-feature-heading">
            <h2 id="tv7-focus">{hasReviews ? "Homework to review" : pendingHomework === null ? "Your classes" : "Reviews up to date"}</h2>
            <div className="tv7-abacus" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          </div>
          {hasReviews && <p className="tv7-number">{`${pendingHomework} ${pendingHomework === 1 ? "submission needs" : "submissions need"} feedback`}</p>}
          <Link className="tv7-primary" href={hasReviews ? "/teacher/homework/history?status=SUBMITTED" : "/teacher/groups"}>
            {hasReviews ? "Open review queue" : "Open groups"}<ArrowRight aria-hidden="true" />
          </Link>
          <div className="tv7-class-summary tv7-number">
            <span><strong>{groups.length}</strong> assigned {groups.length === 1 ? "group" : "groups"}</span>
            <span><strong>{studentCount}</strong> {studentCount === 1 ? "student" : "students"}</span>
          </div>
        </section>
        <section className="tv7-next" aria-labelledby="tv7-next-title">
          <h2 id="tv7-next-title">Up next</h2>
          {nextExam ? (
            <Link className="tv7-jump" href={`/teacher/groups/${nextExam.group.id}/exams`}>
              <CalendarDays aria-hidden="true" />
              <span><strong>{nextExam.title || "Upcoming exam"}</strong><small>{nextExam.group.name} · {formatDhakaDateTime(nextExam.opensAt)}</small></span>
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : canScheduleExams && <p>No upcoming exams.</p>}
          {canManageHomework && <Link className="tv7-jump" href="/teacher/homework"><BookOpenCheck aria-hidden="true" /><span>Manage homework</span><ArrowRight aria-hidden="true" /></Link>}
          <Link className="tv7-jump" href="/teacher/students"><GraduationCap aria-hidden="true" /><span>Student directory</span><ArrowRight aria-hidden="true" /></Link>
          {showFlash && <Link className="tv7-jump" href="/teacher/flash-anzan"><Brain aria-hidden="true" /><span>Flash Anzan</span><ArrowRight aria-hidden="true" /></Link>}
          {installAction && <div className="tv7-install">{installAction}</div>}
        </section>
      </div>
      <TeachingFocus
        rows={analytics?.groupCompletion ?? null}
        groups={groups}
        canManageHomework={canManageHomework}
        canScheduleExams={canScheduleExams}
        canManagePerformance={canManagePerformance}
      />
      {analytics && (
        <>
          <DashboardSection
            title="Practice performance"
            description="Finished timed practice in your assigned groups · last 7 days"
          >
            <div className="dashboard-metric-strip">
              <DashboardMetric
                label="Practice sessions"
                value={analytics.practice.totalSessions}
                detail={`${analytics.practice.passedSessions} passed attempts`}
              />
              <DashboardMetric
                label="Pass rate"
                value={
                  analytics.practice.totalSessions
                    ? `${analytics.practice.passRate}%`
                    : "—"
                }
                detail="Passed / finished attempts"
              />
              <DashboardMetric
                label="Average accuracy"
                value={
                  analytics.practice.totalSessions
                    ? `${analytics.practice.avgAccuracy}%`
                    : "—"
                }
                detail="Across finished attempts"
              />
              <DashboardMetric
                label="Average pass time"
                value={formatSpeedDuration(analytics.speed.avgPassMs)}
                detail="Among passed attempts"
              />
            </div>
          </DashboardSection>
          {analytics.practice.totalSessions > 0 ? (
            <div className="grid min-w-0 gap-5 xl:grid-cols-2">
              <PracticeActivityChart
                data={analytics.practice.daily}
                empty={!analytics.practice.totalSessions}
              />
              <TeacherProgressChart
                data={analytics.dailyProgress}
                empty={!analytics.practice.totalSessions}
              />
            </div>
          ) : (
            <DashboardNotice title="No finished timed practice this week">
              Your students’ next practice will bring this space to life. Open a
              group to help them get started.
            </DashboardNotice>
          )}
          <DashboardSection
            title="Class progress"
            description="Completed practice by assigned group."
            action={
              <DashboardLink href="/teacher/groups">
                All assigned groups
              </DashboardLink>
            }
          >
            <GroupCompletionTable rows={analytics.groupCompletion} />
          </DashboardSection>
          {analytics.practice.totalSessions > 0 && (
            <TeacherGroupComparisonChart
              data={analytics.groupComparison}
              empty={!groups.length || !analytics.practice.totalSessions}
            />
          )}
        </>
      )}
    </div>
  );
}
