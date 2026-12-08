import Link from "next/link";
import { ArrowRight, BookOpen, Clock3, Flag, LockKeyhole, Play, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { MathArtwork } from "@/components/student/v4/illustrations";
import { VBadge } from "@/components/student/v4/primitives";
import { PracticeCenterSubmit } from "@/components/student/practice-center-submit";
import { resolveChallengePassAccuracy, resolveChallengeTimeLimitSeconds } from "@/lib/challenge-mode";
import { formatDhakaDateTime } from "@/lib/dhaka-date-time";
import { PracticeMode, SessionStatus } from "@/lib/generated/prisma/enums";
import { shouldShowPracticeHomeRetryHint } from "@/lib/practice-result-messaging";
import type { getStudentInProgressSession, listRecentSessions } from "@/server/practice";

import "./practice-center.css";

type PracticeAttempt = Awaited<ReturnType<typeof listRecentSessions>>[number];
type UnfinishedSession = NonNullable<Awaited<ReturnType<typeof getStudentInProgressSession>>>;
interface TrainingLevel {
  id: string;
  name: string;
  questionCount: number;
  passAccuracy: number;
  timeLimitSeconds: number;
  effectiveSeconds: number;
}

const modeLabels = {
  STANDARD: "Standard practice",
  CHALLENGE: "Challenge mode",
  REVIEW: "Review mode",
  EXAM: "Scheduled exam",
} satisfies Record<PracticeMode, string>;

const resumeLabels = {
  STANDARD: "Resume practice",
  CHALLENGE: "Resume challenge",
  REVIEW: "Resume review",
  EXAM: "Resume exam",
} satisfies Record<PracticeMode, string>;

function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes === 0 ? `${seconds} s` : remainder === 0 ? `${minutes} min` : `${minutes} min ${remainder} s`;
}

function TrainingIdentity({ name, academicLevel }: { name: string; academicLevel: string | null }) {
  return (
    <header className="atelier-training-identity">
      <p>Current practice level</p>
      <h2 id="training-current-level">{name}</h2>
      {academicLevel && <p className="atelier-training-academic">{academicLevel}</p>}
    </header>
  );
}

function TrainingModes({ level, academicLevel, retry, action }: {
  level: TrainingLevel;
  academicLevel: string | null;
  retry: boolean;
  action: (formData: FormData) => Promise<void>;
}) {
  const hasGroupTimer = level.effectiveSeconds !== level.timeLimitSeconds;

  return (
    <form action={action} className="atelier-training-modes">
      <section className="atelier-training-standard" aria-labelledby="training-current-level">
        <div className="atelier-training-feature">
          <TrainingIdentity name={level.name} academicLevel={academicLevel} />
          <div className="atelier-training-intro">
            <h3>Standard practice</h3>
            <p>{retry ? "Your last timed attempt did not pass. Try this level again when you're ready." : "Build accuracy in a timed set and work toward your next practice level."}</p>
          </div>
          <dl className="atelier-training-rules">
            <div><dt>Questions</dt><dd>{level.questionCount}</dd></div>
            <div><dt>{hasGroupTimer ? "Group timer" : "Time limit"}</dt><dd>{duration(level.effectiveSeconds)}</dd></div>
            <div><dt>Pass target</dt><dd>{level.passAccuracy}%</dd></div>
          </dl>
          <PracticeCenterSubmit mode="standard" retry={retry} />
        </div>
        <div className="atelier-training-requirements" aria-hidden="true">
          <MathArtwork artwork="practice" />
        </div>
      </section>

      <section className="atelier-training-alternatives" aria-labelledby="training-alternatives">
        <h2 id="training-alternatives">Other practice modes</h2>
        <div className="atelier-training-options">
          <article className="atelier-training-challenge">
            <div className="atelier-training-mode-title">
              <span><Zap size={19} aria-hidden="true" /></span>
              <h3>Challenge mode</h3>
            </div>
            <p>Train speed and accuracy in a timed drill.</p>
            <dl>
              <div><dt>Time limit</dt><dd>{duration(resolveChallengeTimeLimitSeconds(level.effectiveSeconds))}</dd></div>
              <div><dt>Pass target</dt><dd>{resolveChallengePassAccuracy(level.passAccuracy)}%</dd></div>
            </dl>
            <PracticeCenterSubmit mode="challenge" />
          </article>
          <article className="atelier-training-review">
            <BookOpen className="atelier-training-review-art" size={104} strokeWidth={1} aria-hidden="true" />
            <div className="atelier-training-review-copy">
              <h3>Review mode</h3>
              <p>Work through the questions at your own pace.</p>
              <p className="atelier-training-review-rule">Untimed <span aria-hidden="true">·</span> {level.passAccuracy}% to pass</p>
              <PracticeCenterSubmit mode="review" />
            </div>
          </article>
        </div>
        <p className="atelier-training-mode-note">Challenge and Review keep you on your current practice level.</p>
      </section>
    </form>
  );
}

function ResumeTraining({ session, currentName, academicLevel, now }: {
  session: UnfinishedSession;
  currentName: string | null;
  academicLevel: string | null;
  now: Date;
}) {
  const expired = session.mode !== PracticeMode.REVIEW && session.expiresAt <= now;
  const timed = session.mode !== PracticeMode.REVIEW;
  return (
    <section className="atelier-training-resume" aria-labelledby="training-current-level">
      <TrainingIdentity name={currentName ?? "No level assigned yet"} academicLevel={academicLevel} />
      <div className="atelier-training-resume-main">
        <div>
          <VBadge tone={expired ? "warning" : "info"}>{expired ? "Time ended" : "In progress"}</VBadge>
          <h3>{modeLabels[session.mode]} <span>· {session.level.name}</span></h3>
          {timed ? (
            <p>
              {expired ? "The timer ended at " : "Time limit ends at "}
              <time dateTime={session.expiresAt.toISOString()}>{formatDhakaDateTime(session.expiresAt)}</time>.
              {expired && " Open the attempt to finish saving it."}
            </p>
          ) : <p>Untimed review. Continue where you left off.</p>}
        </div>
        <Button asChild size="lg" className="atelier-training-button" data-primary>
          <Link href={`/student/practice/${session.id}`}>
            <Play aria-hidden="true" />{expired ? "Open attempt" : resumeLabels[session.mode]}
          </Link>
        </Button>
      </div>
      <p className="atelier-training-mode-note">Finish this attempt to choose a new practice mode here.</p>
    </section>
  );
}

function UnavailableTraining({ level, academicLevel, lockReason }: {
  level: TrainingLevel | null;
  academicLevel: string | null;
  lockReason: string | null;
}) {
  return (
    <section className="atelier-training-unavailable" aria-labelledby="training-current-level">
      <div>
        <TrainingIdentity name={level?.name ?? "No level assigned yet"} academicLevel={academicLevel} />
        <h3><LockKeyhole size={17} aria-hidden="true" />{lockReason ? "Level locked" : "Practice unavailable"}</h3>
        <p>{lockReason ?? (level
          ? "Your account cannot start practice right now. Ask your teacher about access."
          : "Your teacher will assign a practice level. You can start training as soon as it appears here.")}</p>
        <Link className="atelier-training-link" href="/student">Back to dashboard <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
      <MathArtwork artwork="empty" />
    </section>
  );
}

function AttemptHistory({ sessions, unfinishedId }: { sessions: PracticeAttempt[]; unfinishedId?: string }) {
  return (
    <section className="atelier-training-history" aria-labelledby="training-history">
      <header>
        <h2 id="training-history">Recent attempts</h2>
        {sessions.length > 0 && <p>Date and time in Dhaka</p>}
      </header>
      {sessions.length === 0 ? (
        <div className="atelier-training-empty">
          <Clock3 size={20} aria-hidden="true" />
          <div><h3>No attempts yet</h3><p>Your first practice result will appear here.</p></div>
        </div>
      ) : (
        <ul>
          {sessions.map((attempt) => {
            const active = attempt.status === SessionStatus.IN_PROGRESS;
            const expired = attempt.status === SessionStatus.EXPIRED;
            const status = active ? "In progress" : expired ? "Time expired" : attempt.passed ? "Passed" : "Not passed";
            const label = active ? "Resume" : !expired && !attempt.passed && attempt.mode === PracticeMode.STANDARD
              ? "Retry details"
              : "View results";
            return (
              <li key={attempt.id}>
                <div className="atelier-training-attempt-name">
                  <strong>{modeLabels[attempt.mode]}</strong>
                  <span>{attempt.level.name}</span>
                </div>
                <time dateTime={attempt.createdAt.toISOString()}>{formatDhakaDateTime(attempt.createdAt)}</time>
                <div className="atelier-training-outcome">
                  {!active && <strong aria-label={`${attempt.accuracy}% accuracy`}>{attempt.accuracy}%</strong>}
                  <VBadge tone={active || expired ? "warning" : attempt.passed ? "success" : "neutral"}>{status}</VBadge>
                  {attempt.leveledUp && <VBadge tone="info">Leveled up</VBadge>}
                </div>
                {attempt.id !== unfinishedId && (
                  <Link className="atelier-training-link" href={`/student/practice/${attempt.id}`}>
                    {label}<span className="sr-only"> for {modeLabels[attempt.mode]} on {formatDhakaDateTime(attempt.createdAt)}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function PracticeCenter({ academicLevel, level, lockReason, mayStart, unfinished, sessions, now, startError, startAction }: {
  academicLevel: string | null;
  level: TrainingLevel | null;
  lockReason: string | null;
  mayStart: boolean;
  unfinished: UnfinishedSession | null;
  sessions: PracticeAttempt[];
  now: Date;
  startError: string | null;
  startAction: (formData: FormData) => Promise<void>;
}) {
  const retry = shouldShowPracticeHomeRetryHint({ hasLevel: level !== null, currentLevelId: level?.id, lastSession: sessions[0] });
  const previousPass = level && sessions.find((attempt) => attempt.passed && attempt.levelId !== level.id);

  return (
    <div className="atelier-practice-center">
      {startError && <FormMessage variant="error" className="atelier-training-error">{startError}</FormMessage>}
      {unfinished ? (
        <ResumeTraining session={unfinished} currentName={level?.name ?? null} academicLevel={academicLevel} now={now} />
      ) : level && !lockReason && mayStart ? (
        <TrainingModes level={level} academicLevel={academicLevel} retry={retry} action={startAction} />
      ) : (
        <UnavailableTraining level={level} academicLevel={academicLevel} lockReason={lockReason} />
      )}
      {level && (
        <section className="atelier-training-progression" aria-labelledby="training-progression">
          <Flag size={20} aria-hidden="true" />
          <div>
            <h2 id="training-progression">How to move forward</h2>
            <p>Passing a Standard Practice set within its time limit can unlock the next practice level when one is available.</p>
            {previousPass && <p>Recent pass at <strong>{previousPass.level.name}</strong>.</p>}
          </div>
        </section>
      )}
      <AttemptHistory sessions={sessions} unfinishedId={unfinished?.id} />
    </div>
  );
}
