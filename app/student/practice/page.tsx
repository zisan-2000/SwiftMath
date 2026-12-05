import type { Metadata } from "next";
import { formatDhakaDateTime } from "@/lib/dhaka-date-time";
import Link from "next/link";
import { Lock, Play, RotateCcw, Search, Target, Zap } from "lucide-react";

import { prisma } from "@/lib/prisma";
import { SessionStatus, PracticeMode } from "@/lib/generated/prisma/enums";
import {
  resolveChallengePassAccuracy,
  resolveChallengeTimeLimitSeconds,
} from "@/lib/challenge-mode";
import { shouldShowPracticeHomeRetryHint } from "@/lib/practice-result-messaging";
import { listRecentSessions } from "@/server/practice";
import { resolveStudentPracticeTimeLimit } from "@/server/teacher";
import { checkStudentLevelAccess } from "@/server/level-access";
import { loadStudentPageContext } from "@/server/student-page";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormMessage } from "@/components/ui/form-message";
import { startSessionAction } from "./actions";

export const metadata: Metadata = {
  title: "Practice",
};

function formatAttemptMode(mode: PracticeMode): string {
  switch (mode) {
    case PracticeMode.REVIEW:
      return "Review";
    case PracticeMode.CHALLENGE:
      return "Challenge";
    case PracticeMode.EXAM:
      return "Exam";
    default:
      return "Practice";
  }
}

export default async function PracticeHomePage({
  searchParams,
}: {
  searchParams: Promise<{ locked?: string; bank?: string }>;
}) {
  const { student, institute } = await loadStudentPageContext();
  const params = await searchParams;

  const [profile, sessions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: student.id },
      select: {
        currentLevel: {
          select: {
            id: true,
            name: true,
            questionCount: true,
            timeLimitSeconds: true,
            passAccuracy: true,
          },
        },
      },
    }),
    listRecentSessions(student.id),
  ]);

  const level = profile?.currentLevel;
  const effectiveTimeLimitSeconds =
    level != null
      ? await resolveStudentPracticeTimeLimit(
          student.id,
          level.id,
          level.timeLimitSeconds,
        )
      : null;
  const hasTimeOverride =
    level != null && effectiveTimeLimitSeconds !== level.timeLimitSeconds;
  const challengeTimeLimitSeconds =
    effectiveTimeLimitSeconds != null
      ? resolveChallengeTimeLimitSeconds(effectiveTimeLimitSeconds)
      : null;
  const challengePassAccuracy =
    level != null ? resolveChallengePassAccuracy(level.passAccuracy) : null;
  const access = level
    ? await checkStudentLevelAccess(student.id, student.instituteId, level.id)
    : null;
  const isLocked = access != null && !access.allowed;
  const lastSession = sessions[0];
  const showRetryHint = shouldShowPracticeHomeRetryHint({
    hasLevel: level != null,
    currentLevelId: level?.id,
    lastSession: lastSession
      ? {
          passed: lastSession.passed,
          mode: lastSession.mode,
          status: lastSession.status,
          levelId: lastSession.levelId,
        }
      : null,
  });

  const recentNonExamAttempts = sessions.filter(
    (session) => session.mode !== PracticeMode.EXAM,
  );
  const latestCompletedAttempt = recentNonExamAttempts.find(
    (session) => session.status !== SessionStatus.IN_PROGRESS,
  );

  return (
    <StudentPageShell
      user={student}
      institute={institute}
      title="Practice center"
      subtitle="Choose a mode for your current level."
    >
      {params.locked === "1" && isLocked && access?.message && (
        <FormMessage variant="error" className="mb-6">
          {access.message}
        </FormMessage>
      )}

      {params.bank === "1" && (
        <FormMessage variant="error" className="mb-6">
          This level requires fixed bank questions, but not enough are available
          for your group right now. Ask your teacher or institute admin.
        </FormMessage>
      )}

      {showRetryHint && level && (
        <Card className="mb-6 border-warning/40 bg-warning/5">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-foreground">
                  Keep going on {level.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your last timed attempt did not pass. You stay on this level —
                  try again when you are ready.
                </p>
              </div>
            </div>
            <form action={startSessionAction} className="shrink-0">
              <Button type="submit" size="lg">
                Try again
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {level ? (
        <section className="sv-practice" aria-labelledby="practice-level">
          <header className="sv-practice-level">
            <div>
              <p className="sv-kicker">Current practice level</p>
              <h2 id="practice-level">{level.name}</h2>
            </div>
            <dl className="sv-inline-facts">
              <div>
                <dt>Questions</dt>
                <dd>{level.questionCount}</dd>
              </div>
              <div>
                <dt>{hasTimeOverride ? "Group timer" : "Time limit"}</dt>
                <dd>{effectiveTimeLimitSeconds ?? level.timeLimitSeconds}s</dd>
              </div>
              <div>
                <dt>Pass target</dt>
                <dd>{level.passAccuracy}%</dd>
              </div>
            </dl>
          </header>
          {isLocked && access?.message ? (
            <div className="sv-practice-lock">
              <Lock aria-hidden="true" />
              <div>
                <h3>Level locked</h3>
                <p>{access.message} Ask your teacher if you need help.</p>
              </div>
            </div>
          ) : (
            <div className="sv-practice-modes">
              <article className="sv-standard-mode">
                <div>
                  <p className="sv-kicker">Timed · Level progression</p>
                  <h3>Standard practice</h3>
                  <p>
                    Pass within the time limit to move forward at your current
                    level.
                  </p>
                  <form action={startSessionAction}>
                    <Button type="submit" size="lg">
                      <Play aria-hidden="true" />
                      Start practice
                    </Button>
                  </form>
                </div>
                <svg
                  className="sv-practice-art"
                  viewBox="0 0 135 128"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M21 27h93M21 64h93M21 101h93"
                    stroke="currentColor"
                    opacity=".45"
                    strokeWidth="2"
                  />
                  <rect
                    x="36"
                    y="15"
                    width="42"
                    height="24"
                    rx="12"
                    fill="var(--sv-art-lilac)"
                  />
                  <rect
                    x="57"
                    y="52"
                    width="42"
                    height="24"
                    rx="12"
                    fill="var(--sv-art-mint)"
                  />
                  <rect
                    x="27"
                    y="89"
                    width="42"
                    height="24"
                    rx="12"
                    fill="var(--sv-art-amber)"
                  />
                </svg>
              </article>
              <div className="sv-practice-options">
                <article>
                  <Zap aria-hidden="true" />
                  <div>
                    <h3>Challenge mode</h3>
                    <p>Faster and stricter. No level-up.</p>
                    {challengeTimeLimitSeconds != null &&
                      challengePassAccuracy != null && (
                        <p>
                          <strong>
                            {challengeTimeLimitSeconds}s · Pass at{" "}
                            {challengePassAccuracy}%
                          </strong>
                        </p>
                      )}
                    <form action={startSessionAction}>
                      <input type="hidden" name="mode" value="challenge" />
                      <Button type="submit" variant="secondary">
                        Start challenge
                      </Button>
                    </form>
                  </div>
                </article>
                <article>
                  <Search aria-hidden="true" />
                  <div>
                    <h3>Review mode</h3>
                    <p>Practice at your own pace. No timer or level-up.</p>
                    <form action={startSessionAction}>
                      <input type="hidden" name="mode" value="review" />
                      <Button type="submit" variant="outline">
                        Review without timer
                      </Button>
                    </form>
                  </div>
                </article>
              </div>
            </div>
          )}
        </section>
      ) : (
        <EmptyState
          icon={Target}
          title="No level assigned yet"
          description="Your teacher hasn’t assigned a level yet. Check back soon."
          className="mb-8"
        />
      )}

      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Recent attempts
          </h2>
          <p className="text-sm text-muted-foreground">
            Your latest sessions, results, and retries.
          </p>
        </div>
        {latestCompletedAttempt &&
          latestCompletedAttempt.mode === PracticeMode.STANDARD && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/student/practice/${latestCompletedAttempt.id}`}>
                View latest result
              </Link>
            </Button>
          )}
      </div>
      {sessions.length === 0 ? (
        <EmptyState
          title="No attempts yet"
          description="Start a practice session to build your history here."
        />
      ) : (
        <Card className="sv-practice-history">
          <ul className="divide-y divide-border">
            {sessions.map((s) => (
              <li
                key={s.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {s.level.name} · {formatAttemptMode(s.mode)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatDhakaDateTime(s.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {s.mode === PracticeMode.REVIEW && (
                    <Badge variant="secondary">Review</Badge>
                  )}
                  {s.mode === PracticeMode.CHALLENGE && (
                    <Badge variant="secondary">Challenge</Badge>
                  )}
                  {s.mode === PracticeMode.EXAM && (
                    <Badge variant="secondary">Exam</Badge>
                  )}
                  {s.status === SessionStatus.IN_PROGRESS ? (
                    <>
                      <Badge variant="warning">In progress</Badge>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/student/practice/${s.id}`}>Resume</Link>
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold tabular-nums text-foreground">
                        {s.accuracy}%
                      </span>
                      <Badge variant={s.passed ? "success" : "muted"}>
                        {s.passed ? "Passed" : "Try again"}
                      </Badge>
                      {s.leveledUp && <Badge>Leveled up</Badge>}
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/student/practice/${s.id}`}>
                          {s.passed || s.mode !== PracticeMode.STANDARD
                            ? "View results"
                            : "Retry details"}
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </StudentPageShell>
  );
}
