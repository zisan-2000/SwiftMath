import {
  Award,
  Flame,
  LockKeyhole,
  Medal,
  Star,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type {
  StudentBadge,
  StudentGamificationStats,
} from "@/lib/student-gamification";
import { DashboardProgress } from "@/components/dashboard/dashboard-primitives";
import { MathArtwork } from "@/components/student/v4/illustrations";
const BADGE_ICONS: Record<StudentBadge["id"], LucideIcon> = {
  "first-pass": Medal,
  "level-up": Trophy,
  "perfect-score": Star,
  "hot-streak": Flame,
  "weekly-warrior": Award,
};

export function BadgeShelf({ badges }: { badges: StudentBadge[] }) {
  return (
    <span className="v6-badge-shelf" aria-hidden="true">
      {badges.map(badge => {
        const Icon = BADGE_ICONS[badge.id];
        return <span key={badge.id} data-earned={badge.earned}><Icon /></span>;
      })}
    </span>
  );
}

export function StudentBadgesPanel({
  badges,
  stats,
}: {
  badges: StudentBadge[];
  stats?: StudentGamificationStats;
}) {
  const earned = badges.filter((badge) => badge.earned).length;
  const progress = stats
    ? {
        "first-pass": { current: stats.passedCount, target: 1 },
        "level-up": { current: stats.leveledUpCount, target: 1 },
        "perfect-score": { current: stats.hasPerfectScore ? 1 : 0, target: 1 },
        "hot-streak": { current: stats.streakDays, target: 3 },
        "weekly-warrior": { current: stats.sessionsLast7Days, target: 5 },
      }
    : null;
  return (
    <section id="atelier-achievements" className="atelier-achievements" aria-labelledby="atelier-achievements-heading">
      <header className="atelier-section-head">
        <div><h2 id="atelier-achievements-heading">Your achievement collection</h2><p>{`${earned} of ${badges.length} earned`}</p></div>
        <MathArtwork artwork="achievement" />
      </header>
      <ul className="atelier-badge-list">
        {badges.map((badge) => {
          const Icon = BADGE_ICONS[badge.id];
          const goal = progress?.[badge.id];
          return (
            <li
              key={badge.id}
              className="atelier-badge-row"
              data-earned={badge.earned}
            >
              <span className="atelier-achievement-medal">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h3>{badge.label}</h3>
                <details className="atelier-dash-disclosure atelier-badge-detail">
                  <summary>
                    {badge.earned ? "View achievement" : "How to earn"}
                    <span className="sr-only"> · {badge.label}</span>
                  </summary>
                  <p>{badge.description}</p>
                </details>
              </div>
              <div className="atelier-badge-state">
                <span>{!badge.earned && <LockKeyhole size={12} aria-hidden="true" />}{badge.earned ? "Earned" : "Not earned yet"}</span>
                {goal && (
                  <DashboardProgress
                    value={(Math.min(goal.target, goal.current) / goal.target) * 100}
                    label={`${badge.label}: ${Math.min(goal.target, goal.current)} of ${goal.target}`}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
