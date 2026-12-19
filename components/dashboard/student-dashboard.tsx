import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, BookMarked, CalendarDays, ChartNoAxesColumnIncreasing, Flame, GraduationCap, Trophy } from "lucide-react";
import type { InstitutePracticeAnalytics } from "@/server/analytics";
import type { StudentGamificationSummary } from "@/server/student-gamification";
import type { DashboardHomeworkItem } from "@/server/student-dashboard-homework";
import type { StudentClassPerformanceHistory } from "@/components/class-performance-history";
import { BadgeShelf, StudentBadgesPanel } from "@/components/student/student-badges-panel";
import { VBadge } from "@/components/student/v4/primitives";
import { BeadMascot, type BeadMood } from "@/components/student/v6/bead-mascot";
import { DailyMission } from "@/components/student/v6/daily-mission";
import { ProgressRing } from "@/components/student/v6/progress-ring";
import { LearningJourney } from "./learning-journey";
import "./student-dashboard.css";
import "@/components/student/v6/home.css";

export interface StudentDashboardProps {
  studentName: string;
  academicLevel: string | null;
  currentLevel: string | null;
  groupName: string | null;
  practice: InstitutePracticeAnalytics;
  gamification: StudentGamificationSummary;
  rank: { rank: number | null; totalQualified: number };
  classPerformance: StudentClassPerformanceHistory;
  coach?: ReactNode;
  nextAction: ReactNode;
  actionTone?: "exam" | "practice" | "waiting";
  practiceLocked?: boolean;
  actionError?: string | null;
  homework?: DashboardHomeworkItem[];
  missionResult?: { id: string; leveledUp: boolean } | null;
  canWorkOnMission?: boolean;
  now?: Date;
}

const greetingHour = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: "Asia/Dhaka",
});

function PracticeActivity({ days }: { days: InstitutePracticeAnalytics["daily"] }) {
  const peak = Math.max(1, ...days.map(({ sessions }) => sessions));
  const activeDays = days.filter(({ sessions }) => sessions > 0).length;

  return (
    <figure className="atelier-activity" aria-labelledby="atelier-activity-heading" aria-describedby="atelier-activity-period">
      <figcaption className="atelier-section-head">
        <div>
          <h2 id="atelier-activity-heading">Practice activity</h2>
          <p id="atelier-activity-period">Last 7 days · Standard practice</p>
        </div>
        {activeDays > 0 && (
          <span className="atelier-activity-total"><strong>{activeDays}</strong> active {activeDays === 1 ? "day" : "days"}</span>
        )}
      </figcaption>
      {activeDays > 0 ? (
        <>
          <div className="atelier-activity-legend" aria-hidden="true"><span>Finished</span><span>Passed</span></div>
          <div className="atelier-plot">
            <div className="atelier-plot-scale" aria-hidden="true"><span>{peak}</span><span>0</span></div>
            <ul className="atelier-plot-days">
              {days.map(({ date, label, sessions, passed }) => (
                <li key={date}>
                  <span className="sr-only">{label}: {sessions} finished, {passed} passed.</span>
                  <div aria-hidden="true" className="atelier-day-bar">
                    <span style={{ height: `${(sessions / peak) * 100}%` }}>
                      <i style={{ height: `${sessions ? (passed / sessions) * 100 : 0}%` }} />
                    </span>
                  </div>
                  <span className="atelier-day-label" aria-hidden="true">{label}</span>
                </li>
              ))}
            </ul>
          </div>
          <details className="atelier-dash-disclosure atelier-daily-disclosure">
            <summary>Daily counts</summary>
            <ul>
              {days.map(({ date, label, sessions, passed }) => (
                <li key={date}><span>{label}</span><span>{sessions} finished · {passed} passed</span></li>
              ))}
            </ul>
          </details>
        </>
      ) : (
        <p className="atelier-empty-copy">Finish a standard practice set to see your daily activity here.</p>
      )}
    </figure>
  );
}

function HomeworkRow({ item }: { item: DashboardHomeworkItem }) {
  return (
    <li className="atelier-deadline-row">
      <span className="atelier-deadline-icon"><BookMarked size={18} aria-hidden="true" /></span>
      <div>
        <strong>{item.title}</strong>
        {item.timing && (
          <p>{item.timing.label} <time dateTime={item.timing.iso}>{item.timing.text}</time></p>
        )}
        {item.feedback && <p className="v6-homework-feedback"><b>Teacher feedback</b> · {item.feedback}</p>}
      </div>
      <VBadge tone={item.tone}>{item.status}</VBadge>
    </li>
  );
}

function HomeworkSummary({ items }: { items: DashboardHomeworkItem[] }) {
  return (
    <section className="atelier-deadlines" data-urgent={items.some(item => item.tone === "warning") || undefined} aria-labelledby="atelier-deadlines-heading">
      <header className="atelier-section-head">
        <h2 id="atelier-deadlines-heading"><CalendarDays size={18} aria-hidden="true" /> Homework</h2>
        <Link className="atelier-dashboard-link" href="/student/homework">Open homework <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </header>
      {items.length > 0 ? (
        <>
          <ul>{items.slice(0, 2).map((item) => <HomeworkRow key={item.id} item={item} />)}</ul>
          {items.length > 2 && (
            <details className="atelier-dash-disclosure">
              <summary>More assignments</summary>
              <ul>{items.slice(2).map((item) => <HomeworkRow key={item.id} item={item} />)}</ul>
            </details>
          )}
        </>
      ) : (
        <p className="atelier-empty-copy">No assignments or feedback to show here yet.</p>
      )}
    </section>
  );
}

function PracticeSummary({ practice, rank }: Pick<StudentDashboardProps, "practice" | "rank">) {
  return (
    <section className="atelier-practice-summary" aria-labelledby="atelier-performance-heading">
      <header className="atelier-section-head">
        <div><h2 id="atelier-performance-heading">Practice performance</h2><p>Last 7 days · Standard practice</p></div>
      </header>
      <div className="atelier-accuracy">
        {practice.totalSessions > 0 && <ProgressRing label="Average accuracy" value={practice.avgAccuracy} />}
        <div>
          <strong>{practice.totalSessions ? "Average accuracy" : "Your first set starts here"}</strong>
          {!practice.totalSessions && <p>Finish a Standard Practice set to see your accuracy.</p>}
        </div>
      </div>
      <dl className="atelier-practice-facts">
        <div><dt>Finished attempts</dt><dd>{practice.totalSessions}</dd></div>
        <div><dt>Passed attempts</dt><dd>{practice.passedSessions}</dd></div>
        <div><dt>Pass rate</dt><dd>{practice.totalSessions ? `${practice.passRate}%` : "—"}</dd></div>
      </dl>
      <div className="atelier-rank-note">
        <Trophy size={18} aria-hidden="true" />
        <div>
          <strong>{rank.rank == null ? "Not ranked yet" : `#${rank.rank} institute rank`}</strong>
          <p>{rank.rank == null
            ? "Qualifying timed attempts must have 100% accuracy and pass on time."
            : `Of ${rank.totalQualified} qualified learners · all time`}</p>
          <Link className="atelier-dashboard-link" href="/student/ranking">Practice ranking</Link>
        </div>
      </div>
    </section>
  );
}

function AcademicRecords({ rows }: { rows: StudentClassPerformanceHistory["rows"] }) {
  return (
    <ul className="atelier-class-records">
      {rows.map((row) => (
        <li key={`${row.date}:${row.groupName}`}>
          <div>
            <strong>{row.label}</strong>
            <p>{row.groupName} · {row.status === "ABSENT" ? "Absent · counted as zero" : "Present"}</p>
          </div>
          <div className="atelier-class-mark">
            <strong>{row.mark} / {row.maximumMark}</strong>
            <span>{row.percentage}%</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ClassroomSummary({ history }: { history: StudentClassPerformanceHistory }) {
  return (
    <section className="atelier-classroom" aria-labelledby="atelier-class-heading">
      <header className="atelier-section-head">
        <div><h2 id="atelier-class-heading">Classroom performance</h2><p>Teacher-recorded marks and attendance</p></div>
      </header>
      <dl className="atelier-class-totals">
        <div><dt>Overall performance</dt><dd>{history.classCount ? `${history.overallPercentage}%` : "—"}</dd></div>
        <div><dt>Recorded classes</dt><dd>{history.classCount}</dd></div>
        <div><dt>Absences</dt><dd>{history.absentCount}</dd></div>
      </dl>
      {history.rows.length > 0 ? (
        <>
          <AcademicRecords rows={history.rows.slice(0, 3)} />
          {history.rows.length > 3 && (
            <details className="atelier-dash-disclosure">
              <summary>View all {history.rows.length} class records</summary>
              <AcademicRecords rows={history.rows.slice(3)} />
            </details>
          )}
        </>
      ) : <p className="atelier-empty-copy">Class marks and attendance will appear here once your teacher records them.</p>}
    </section>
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
  coach,
  nextAction,
  actionTone = "practice",
  practiceLocked = false,
  actionError,
  homework = [],
  missionResult = null,
  canWorkOnMission = false,
  now = new Date(),
}: StudentDashboardProps) {
  const firstName = studentName.trim().split(/\s+/)[0] || studentName;
  const hour = Number(greetingHour.format(now));
  const greeting = hour < 5 ? "Welcome" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const mood: BeadMood = actionTone === "exam" ? "thinking"
    : missionResult?.leveledUp ? "level-up"
    : missionResult ? "complete"
    : actionTone === "waiting" ? "encouraging" : "greeting";

  return (
    <div className="atelier-dashboard v6-home" data-dashboard="student">
      <header className="atelier-welcome">
        <h1 title={studentName}>{greeting}, {firstName}.</h1>
        <div className="atelier-learning-context">
          <GraduationCap size={17} aria-hidden="true" />
          <span>{academicLevel ?? "Not assigned"}<span className="sr-only"> · Academic level</span></span>
          <span>{groupName ?? "No group"}<span className="sr-only"> · Group</span></span>
        </div>
        {gamification.streakDays > 0 && <p className="v6-welcome-streak"><Flame aria-hidden="true" /> {gamification.streakDays}-day practice streak</p>}
      </header>
      <div className="atelier-dashboard-priorities">
        <section id="pending-exam" className="atelier-next-action" data-action-tone={actionTone} aria-label="Next learning activity">
          <div className="atelier-action-content">
            {actionError && <p className="atelier-action-error" role="alert">{actionError}</p>}
            {nextAction}
          </div>
          <BeadMascot mood={mood} />
        </section>
        <HomeworkSummary items={homework} />
      </div>
      {coach}
      <DailyMission resultId={missionResult?.id ?? null} canPractise={canWorkOnMission} />
      <div className="atelier-dashboard-insights">
        <PracticeSummary practice={practice} rank={rank} />
        <div className="v6-progress-details">
          <details className="v6-home-disclosure">
            <summary><ChartNoAxesColumnIncreasing aria-hidden="true" /> Daily practice activity</summary>
            <PracticeActivity days={practice.daily} />
          </details>
          <LearningJourney currentLevel={currentLevel} stats={gamification} locked={practiceLocked} />
          <details className="v6-home-disclosure v6-achievement-showcase">
            <summary>
              <Trophy aria-hidden="true" />
              <span className="v6-achievement-summary">
                <strong>Achievements</strong>
                <span>{gamification.earnedBadgeCount} of {gamification.badges.length} earned</span>
                <BadgeShelf badges={gamification.badges} />
              </span>
            </summary>
            <StudentBadgesPanel badges={gamification.badges} stats={gamification} />
          </details>
        </div>
      </div>
      <ClassroomSummary history={classPerformance} />
    </div>
  );
}
