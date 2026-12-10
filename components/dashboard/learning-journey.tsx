import Link from "next/link";
import { Check, Flag, Layers, LockKeyhole, Star } from "lucide-react";
import type { StudentGamificationSummary } from "@/server/student-gamification";
import type { DailySessionCount } from "@/lib/analytics";
import { DashboardProgress } from "./dashboard-primitives";

export function LearningJourney({
  currentLevel,
  stats,
  locked = false,
}: {
  currentLevel: string | null;
  stats: StudentGamificationSummary;
  locked?: boolean;
}) {
  const goal = stats.badges.find((badge) => !badge.earned);
  const milestones = [
    {
      label: stats.passedCount ? "First pass, earned" : "Your first pass",
      detail: stats.passedCount ? `${stats.passedCount} standard practices passed` : "Pass a standard practice set",
      caption: "Milestone",
      preview: "First pass",
      state: stats.passedCount ? "earned" : "waiting",
      Icon: stats.passedCount ? Check : Flag,
    },
    {
      label: currentLevel ?? "No sub-level assigned yet",
      detail: locked ? "See the requirements in Practice" : currentLevel ? "Current practice sub-level" : "Your teacher chooses your starting point",
      caption: locked ? "Locked" : currentLevel ? "You are here" : "Starting point",
      preview: currentLevel ? "Practice level" : "Starting point",
      state: locked || !currentLevel ? "waiting" : "current",
      Icon: locked ? LockKeyhole : Layers,
    },
    {
      label: goal?.label ?? "Collection complete",
      detail: goal ? "Next badge to work toward" : "All current achievement badges earned",
      caption: "Achievement goal",
      preview: goal ? "Badge goal" : "All badges",
      state: goal ? "next" : "earned",
      Icon: goal ? Flag : Star,
    },
  ];
  return (
    <section className="atelier-journey" aria-labelledby="learning-path-title">
      <header className="atelier-section-head">
        <h2 id="learning-path-title">Your learning path</h2>
        <Link className="atelier-dashboard-link" href="/student/practice">Practice space</Link>
      </header>
      <p className="v6-journey-current">
        <span>Practice sub-level</span> <strong>{currentLevel ?? "No sub-level assigned yet"}</strong>
        {locked && <span> · Locked</span>}
      </p>
      <ol className="v6-journey-preview" aria-hidden="true">
        {milestones.map(({ Icon, preview, state }) => (
          <li key={preview} data-state={state}>
            <span><Icon size={16} /></span>
            <small>{preview}</small>
          </li>
        ))}
      </ol>
      <details className="atelier-dash-disclosure">
        <summary>View milestones</summary>
        <ol className="atelier-milestones">
          {milestones.map(({ label, detail, caption, state, Icon }) => (
            <li key={caption} data-state={state}>
              <span className="atelier-milestone-symbol"><Icon size={18} aria-hidden="true" /></span>
              <div>
                <span className="atelier-milestone-caption">{caption}</span>
                <h3>{label}</h3>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="atelier-academic-note">Academic level changes are always set by your teacher.</p>
      </details>
    </section>
  );
}

export function WeeklyPracticeBeads({
  stats,
  days,
}: {
  stats: StudentGamificationSummary;
  days: DailySessionCount[];
}) {
  const complete = Math.min(5, stats.sessionsLast7Days);
  return (
    <section className="practice-rhythm" aria-label="Weekly practice goal">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="dashboard-eyebrow">Your weekly rhythm</p>
          <h2>Five days. One good habit.</h2>
        </div>
        <span className="rhythm-count">
          {stats.sessionsLast7Days}
          <small>/ 5 days</small>
        </span>
      </div>
      <p className="dashboard-description">
        {complete === 5
          ? "Weekly warrior earned. Keep your rhythm."
          : `${5 - complete} more practice ${5 - complete === 1 ? "day" : "days"} to your Weekly warrior badge.`}
      </p>
      <div
        className="practice-bead-rail"
        role="img"
        aria-label={`Weekly warrior practice-day goal: ${complete} of 5 days`}
      >
        <span aria-hidden="true" />
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} data-filled={i < complete} aria-hidden="true">
            {i < complete ? <Check className="size-4" /> : i + 1}
          </i>
        ))}
      </div>
      <div className="practice-week-days" aria-label="Days you practiced">
        {days.map((day) => (
          <div key={day.date} data-active={day.sessions > 0}>
            <span>{day.label}</span>
            <strong>{day.sessions > 0 ? "✓" : "·"}</strong>
            <span className="sr-only">
              {day.sessions > 0 ? "Practiced" : "No timed practice"}
            </span>
          </div>
        ))}
      </div>
      <DashboardProgress
        value={(complete / 5) * 100}
        label="Weekly practice-day progress"
      />
      <p className="dashboard-caption mt-3">
        Each bead is one distinct practice day.
      </p>
    </section>
  );
}
