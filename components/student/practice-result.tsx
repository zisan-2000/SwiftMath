import Link from "next/link";
import { ArrowDown, ArrowRight, Check, Clock3, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PracticeMode, SessionStatus } from "@/lib/generated/prisma/enums";
import { getPracticeResultMessaging } from "@/lib/practice-result-messaging";
import type { getStudentSession } from "@/server/practice";
import { LevelUpCelebration } from "./level-up-celebration";
import { PracticeAnswerReview } from "./practice-answer-review";
import "./practice-assessment.css";

type SavedSession = NonNullable<Awaited<ReturnType<typeof getStudentSession>>>;

function elapsedLabel(startedAt: Date, submittedAt: Date | null) {
  if (!submittedAt || submittedAt < startedAt) return null;
  const seconds = Math.floor((submittedAt.getTime() - startedAt.getTime()) / 1000);
  if (seconds < 1) return "<1 s";
  if (seconds < 60) return `${seconds} s`;
  const remainder = seconds % 60;
  return `${Math.floor(seconds / 60)} min${remainder ? ` ${remainder} s` : ""}`;
}

export function PracticeResult({ session, modeLabel, currentLevel, canRetry, startAction }: {
  session: SavedSession;
  modeLabel: string;
  currentLevel: string | null;
  canRetry: boolean;
  startAction: (formData: FormData) => Promise<void>;
}) {
  const expired = session.status === SessionStatus.EXPIRED;
  const isReview = session.mode === PracticeMode.REVIEW;
  const isChallenge = session.mode === PracticeMode.CHALLENGE;
  const isExam = session.mode === PracticeMode.EXAM;
  const copy = getPracticeResultMessaging({
    passed: session.passed,
    expired,
    isReview,
    isChallenge,
    isExam,
    leveledUp: session.leveledUp,
    levelName: session.level.name,
  });
  const elapsed = expired ? null : elapsedLabel(session.startedAt, session.submittedAt);
  const unanswered = session.questions.filter(question => question.studentAnswer === null).length;
  const status = expired ? "Time expired" : session.passed ? "Passed" : "Not passed";
  const StatusIcon = expired ? Clock3 : session.passed ? Check : Flag;

  return (
    <div className="assessment-results">
      <section className="assessment-result-summary" aria-labelledby="assessment-result-heading"
        data-outcome={expired ? "expired" : session.passed ? "passed" : "failed"}>
        <div className="assessment-result-primary">
          <div className="assessment-result-mode"><span>{modeLabel}</span><span>{session.level.name}</span></div>
          <p className="assessment-result-status"><StatusIcon size={16} aria-hidden="true" />{status}</p>
          {!expired && !session.passed && unanswered > 0 && <span className="assessment-incomplete">Incomplete attempt</span>}
          <h2 id="assessment-result-heading">{copy.headline}</h2>
          <div className="assessment-score">
            <p className="sv-result-score">{session.accuracy}%</p>
            <span>Accuracy</span>
          </div>
          <p>{copy.body}</p>
        </div>
        <div className="assessment-result-details">
          <dl>
            <div><dt><Check size={16} aria-hidden="true" />Correct answers</dt><dd>{session.correctCount} of {session.totalQuestions}</dd></div>
            {elapsed && <div><dt><Clock3 size={16} aria-hidden="true" />Time taken</dt><dd>{elapsed}</dd></div>}
            {unanswered > 0 && <div><dt><Flag size={16} aria-hidden="true" />Unanswered</dt><dd>{unanswered}</dd></div>}
          </dl>
          {session.leveledUp && <LevelUpCelebration currentLevel={currentLevel} />}
        </div>
      </section>
      <nav className="assessment-result-actions" aria-label="Result actions">
        {isExam ? (
          <Button asChild className="assessment-main-action">
            <Link href="/student">{copy.primaryActionLabel}<ArrowRight aria-hidden="true" /></Link>
          </Button>
        ) : canRetry ? (
          <form action={startAction}>
            {isReview && <input type="hidden" name="mode" value="review" />}
            {isChallenge && <input type="hidden" name="mode" value="challenge" />}
            <Button type="submit" className="assessment-main-action">{copy.primaryActionLabel}<ArrowRight aria-hidden="true" /></Button>
          </form>
        ) : (
          <Button asChild className="assessment-main-action">
            <Link href="/student/practice">Practice center<ArrowRight aria-hidden="true" /></Link>
          </Button>
        )}
        <Button asChild variant="outline"><a href="#assessment-review">Review answers <ArrowDown aria-hidden="true" /></a></Button>
        {(isExam || canRetry) && <Link className="assessment-practice-link" href="/student/practice">Practice center</Link>}
      </nav>
      <PracticeAnswerReview questions={session.questions} />
    </div>
  );
}
