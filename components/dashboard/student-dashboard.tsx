import {
  AbacusIllustration,
  LearningJourney,
  WeeklyPracticeBeads,
} from "./learning-journey";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, BookMarked, Flame, Play, Trophy } from "lucide-react";
import type { InstitutePracticeAnalytics } from "@/server/analytics";
import type { StudentGamificationSummary } from "@/server/student-gamification";
import type { StudentClassPerformanceHistory } from "@/components/class-performance-history";
import { StudentBadgesPanel } from "@/components/student/student-badges-panel";
import {
  DashboardLink,
  DashboardMetric,
  DashboardNotice,
  DashboardSection,
} from "./dashboard-primitives";

export interface StudentDashboardProps {
  studentName: string;
  academicLevel: string | null;
  currentLevel: string | null;
  groupName: string | null;
  practice: InstitutePracticeAnalytics;
  gamification: StudentGamificationSummary;
  rank: { rank: number | null; totalQualified: number };
  classPerformance: StudentClassPerformanceHistory;
  nextAction: ReactNode;
  upcomingHomework?: { title: string; due: string } | null;
}

function StudentPracticeActivity({
  days,
}: {
  days: StudentDashboardProps["practice"]["daily"];
}) {
  const peak = Math.max(1, ...days.map((day) => day.sessions));
  return (
    <figure
      className="sv-practice-activity"
      aria-labelledby="practice-activity-title"
    >
      <figcaption>
        <h2 id="practice-activity-title">Practice activity</h2>
        <p>Finished timed sessions over the last 7 days</p>
      </figcaption>
      <div className="sv-activity-legend" aria-hidden="true">
        <span>Finished</span>
        <span>Passed</span>
      </div>
      <ul className="sv-activity-bars">
        {days.map((day) => (
          <li key={day.date}>
            <span className="sr-only">
              {day.label}: {day.sessions} finished, {day.passed} passed.
            </span>
            <div className="sv-activity-day" aria-hidden="true">
              <strong>{day.sessions}</strong>
              <div className="sv-activity-track">
                <span style={{ height: `${(day.sessions / peak) * 100}%` }} />
                <span style={{ height: `${(day.passed / peak) * 100}%` }} />
              </div>
              <small>{day.label}</small>
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function AcademicRecords({
  rows,
}: {
  rows: StudentClassPerformanceHistory["rows"];
}) {
  return (
    <div>
      {rows.map((row) => (
        <article
          className="student-class-row"
          key={`${row.date}:${row.groupName}`}
        >
          <div className="min-w-0">
            <p className="text-sm font-medium">{row.label}</p>
            <p className="dashboard-caption break-words">
              {row.groupName} ·{" "}
              {row.status === "ABSENT" ? "Absent · counted as zero" : "Present"}
            </p>
          </div>
          <div className="text-right">
            <strong className="block text-sm font-semibold tabular-nums">
              {row.mark}
              <span className="font-normal text-muted-foreground">
                {" "}
                / {row.maximumMark}
              </span>
            </strong>
            <span className="dashboard-caption">{row.percentage}%</span>
          </div>
        </article>
      ))}
    </div>
  );
}

export function StudentDashboard({
  studentName,
  academicLevel,
  currentLevel,
  groupName,
  practice,
  gamification,
  rank,
  classPerformance,
  nextAction,
  upcomingHomework,
}: StudentDashboardProps) {
  return (
    <div className="dashboard-page student-dashboard" data-dashboard="student">
      <section className="sv-journey-hero" aria-labelledby="sv-welcome">
        <div className="sv-hero-welcome">
          <h2 id="sv-welcome">
            Welcome, {studentName.trim().split(/\s+/)[0] || studentName}.
          </h2>
          <dl className="sv-inline-facts">
            <div>
              <dt>Academic level</dt>
              <dd>{academicLevel ?? "Not assigned"}</dd>
            </div>
            <div>
              <dt>Your group</dt>
              <dd>{groupName ?? "Not assigned"}</dd>
            </div>
          </dl>
            <div id="pending-exam" className="sv-next-action scroll-mt-24">{nextAction}</div>
        </div>
        <div className="sv-hero-art">
          <AbacusIllustration />
          <p>
            <Flame size={18} aria-hidden="true" />{" "}
            <strong>{gamification.streakDays}</strong> day streak
          </p>
        </div>
      </section>

      <div className="sv-home-track">
        <LearningJourney currentLevel={currentLevel} stats={gamification} />
        <section
          className="sv-homework-note"
          aria-labelledby="sv-homework-note"
        >
          <BookMarked aria-hidden="true" />
          <h2 id="sv-homework-note">Homework</h2>
          {upcomingHomework ? (
            <>
              <strong>{upcomingHomework.title}</strong>
              <p>Due {upcomingHomework.due}</p>
            </>
          ) : (
            <p>Open your assignments to see deadlines and teacher feedback.</p>
          )}
          <Link href="/student/homework">
            Open homework <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </div>

      <div className="sv-home-rhythm">
        <WeeklyPracticeBeads stats={gamification} days={practice.daily} />
        {practice.totalSessions > 0 ? (
          <StudentPracticeActivity days={practice.daily} />
        ) : (
          <DashboardNotice title="A fresh start for your practice" icon={Play}>
            Finish a timed practice to see your activity here.
          </DashboardNotice>
        )}
      </div>

      <DashboardSection
        eyebrow="Real effort. Real results."
        title="Your practice highlights"
        description="Finished timed practice · last 7 days"
        action={
          <DashboardLink href="/student/ranking">
            Practice ranking
          </DashboardLink>
        }
      >
        <div className="dashboard-metric-strip">
          <DashboardMetric
            label="Practice sessions"
            value={practice.totalSessions}
            detail={`${practice.passedSessions} passed attempts`}
            icon={Play}
          />
          <DashboardMetric
            label="Pass rate"
            value={practice.totalSessions ? `${practice.passRate}%` : "—"}
            detail="Passed / finished attempts"
          />
          <DashboardMetric
            label="Average accuracy"
            value={practice.totalSessions ? `${practice.avgAccuracy}%` : "—"}
            detail="Across finished attempts"
          />
          <DashboardMetric
            label="Institute rank"
            value={
              rank.rank == null ? (
                <span className="dashboard-value-text">Not ranked yet</span>
              ) : (
                `#${rank.rank}`
              )
            }
            detail={
              rank.rank == null
                ? "100% accuracy on every timed attempt and on-time passes are required"
                : `Of ${rank.totalQualified} qualified learners · all time`
            }
            icon={Trophy}
          />
        </div>
      </DashboardSection>

      <DashboardSection
        eyebrow="Learning beyond practice"
        title="Your class performance"
        description="Teacher-entered marks. Always separate from practice and exam ranking."
      >
        <div className="dashboard-panel">
          <div className="student-academic-summary">
            <div>
              <p className="dashboard-caption">Recorded classes</p>
              <strong>{classPerformance.classCount}</strong>
            </div>
            <div>
              <p className="dashboard-caption">Performance</p>
              <strong>
                {classPerformance.classCount
                  ? `${classPerformance.overallPercentage}%`
                  : "—"}
              </strong>
            </div>
            <div>
              <p className="dashboard-caption">Absent</p>
              <strong>{classPerformance.absentCount}</strong>
            </div>
          </div>
          {classPerformance.rows.length ? (
            <>
              <AcademicRecords rows={classPerformance.rows.slice(0, 4)} />
              {classPerformance.rows.length > 4 && (
                <details className="mt-4 rounded-lg border border-border px-4">
                  <summary className="cursor-pointer py-3 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-ring">
                    View all {classPerformance.rows.length} class records
                  </summary>
                  <AcademicRecords rows={classPerformance.rows.slice(4)} />
                </details>
              )}
            </>
          ) : (
            <DashboardNotice
              title="Your classroom story starts soon"
              icon={BookMarked}
            >
              When your teacher records class marks, your date-wise performance
              and attendance will appear here.
            </DashboardNotice>
          )}
        </div>
      </DashboardSection>

      <StudentBadgesPanel badges={gamification.badges} stats={gamification} />
    </div>
  );
}
