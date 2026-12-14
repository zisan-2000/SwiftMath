import Link from "next/link";
import { ArrowRight, AudioLines, History } from "lucide-react";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import type { studentFlashWorkspace } from "@/server/flash-anzan";
import "./flash-student.css";

const centerPath = "/student/flash-anzan";
type Workspace = Awaited<ReturnType<typeof studentFlashWorkspace>>;
type Exercise = Workspace["recipients"][number];

const states = {
  ready: { label: "Available", description: "", tone: "available" },
  upcoming: { label: "Upcoming", description: "This exercise has not opened yet.", tone: "upcoming" },
  closed: { label: "Closed", description: "Your teacher has closed this assignment.", tone: "muted" },
  "past-due": { label: "Past deadline", description: "The submission window has ended.", tone: "muted" },
  exhausted: { label: "Attempt limit reached", description: "You have used all attempts for this exercise.", tone: "muted" },
  "check-attempt": { label: "Attempt to check", description: "If playback is open in another tab, finish it there. Reopening does not replay the sequence.", tone: "upcoming" },
  "other-attempt": { label: "Another attempt to check", description: "Finish or check your existing attempt before starting another.", tone: "upcoming" },
  "start-denied": { label: "Start unavailable", description: "You can view your assignment history. Ask your teacher about starting exercises.", tone: "muted" },
  "inactive-level": { label: "Level unavailable", description: "The Flash level for this exercise is inactive.", tone: "muted" },
  "different-level": { label: "Different Flash level", description: "This exercise is assigned to a different Flash level.", tone: "muted" },
  "no-level": { label: "Level setup needed", description: "Ask your teacher to configure a Flash level.", tone: "muted" },
  "too-late": { label: "Too close to deadline", description: "There is not enough time left to complete the exercise.", tone: "muted" },
} satisfies Record<Exercise["status"], { label: string; description: string; tone: string }>;

function range({ min, max }: { min: number; max: number }, scale = 1) {
  return min === max ? String(min / scale) : `${min / scale}–${max / scale}`;
}

function ExerciseCard({ exercise, featured = false }: { exercise: Exercise; featured?: boolean }) {
  const { assignment, status, remainingAttempts, attempts } = exercise;
  const state = states[status];
  const deadline = assignment.dueAt;
  const completed = attempts.find((attempt) => attempt.status === "COMPLETED");
  return (
    <article className="flash-exercise" data-featured={featured || undefined}>
      <div className="flash-exercise-main">
        <span className="flash-label" data-state={state.tone}>{state.label}</span>
        <div>
          <p className="flash-caption">{assignment.level.name}</p>
          <h3>{assignment.name}</h3>
        </div>
        <dl className="flash-exercise-facts">
          <div><dt>Questions</dt><dd>{assignment.questionCount}</dd></div>
          <div><dt>Seconds per number</dt><dd>{range(assignment.pace, 1000)}</dd></div>
          <div><dt>Attempts left</dt><dd>{remainingAttempts} of {assignment.attemptLimit}</dd></div>
        </dl>
        <div className="flash-schedule">
          {status === "upcoming" && <p>Opens <time dateTime={assignment.opensAt.toISOString()}>{formatDhakaDateTime(assignment.opensAt)}</time></p>}
          {deadline ? <p>Closes <time dateTime={deadline.toISOString()}>{formatDhakaDateTime(deadline)}</time></p> : <p>No closing time</p>}
        </div>
        {status === "ready" ? (
          <details className="flash-preparation">
            <summary className="flash-action">Prepare exercise <ArrowRight size={16} aria-hidden="true" /></summary>
            <div className="flash-preparation-body">
              <p>Watch {range(assignment.terms)} signed numbers per question. Enter the running total when the answer field appears and lock it before the window closes.</p>
              <p>
                {assignment.durationMs / 1000}s total · {range(assignment.answerTime, 1000)}s to answer each question
                {assignment.deliveryGap && ` · ${range(assignment.deliveryGap, 1000)}s between questions`}
              </p>
              <p>{assignment.answerMode === "EACH" ? "Correct answers appear after each answer is locked." : "Correct answers appear with your saved result."}</p>
              <p>Stay on this tab and in this window. Switching away, refreshing or leaving after you start can interrupt the attempt and use one of your allowed attempts.</p>
              <Link className="flash-action" href={`${centerPath}/prepare/${exercise.id}`}>Open practice</Link>
            </div>
          </details>
        ) : (
          <p className="flash-restriction">{state.description}</p>
        )}
        {completed && status !== "ready" && <Link className="flash-inline-link" href={`${centerPath}/${completed.id}`}>View latest result <ArrowRight size={14} aria-hidden="true" /></Link>}
      </div>
      {featured && (
        <div className="flash-signed-study" aria-hidden="true">
          <span>+38</span><span>−15</span><span>+23</span>
        </div>
      )}
    </article>
  );
}

type HistoryEntry = Exercise["attempts"][number] & { name: string; level: string };
function AttemptList({ attempts }: { attempts: HistoryEntry[] }) {
  return <ul className="flash-history-list">{attempts.map((attempt) => (
    <li key={attempt.id}>
      <div><strong>{attempt.name}</strong><p>{attempt.level} · Attempt {attempt.attemptNumber}</p></div>
      <time dateTime={attempt.startedAt.toISOString()}>{formatDhakaDateTime(attempt.startedAt)}</time>
      <span className="flash-history-score">{attempt.status === "COMPLETED" ? `${attempt.accuracy.toFixed(0)}%` : "Interrupted"}</span>
      <Link className="flash-inline-link" href={`${centerPath}/${attempt.id}`} aria-label={`View result for ${attempt.name}, attempt ${attempt.attemptNumber}`}>View result <ArrowRight size={14} aria-hidden="true" /></Link>
    </li>
  ))}</ul>;
}

export function FlashStudentCenter({ data }: { data: Workspace }) {
  const available = data.recipients.filter((exercise) => exercise.status === "ready")
    .sort((a, b) => (a.assignment.dueAt?.getTime() ?? Infinity) - (b.assignment.dueAt?.getTime() ?? Infinity));
  const upcoming = data.recipients.filter((exercise) => exercise.status === "upcoming")
    .sort((a, b) => a.assignment.opensAt.getTime() - b.assignment.opensAt.getTime());
  const restricted = data.recipients.filter((exercise) => exercise.status !== "upcoming" && exercise.status !== "ready");
  const attempts = data.recipients.flatMap(({ assignment, attempts }) => attempts
    .filter((attempt) => attempt.status !== "IN_PROGRESS")
    .map((attempt) => ({ ...attempt, name: assignment.name, level: assignment.level.name })))
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  return (
    <div className="flash-center">
      <div className="flash-center-context">
        <AudioLines size={22} aria-hidden="true" />
        <div>
          <p className="flash-caption">Flash Anzan level</p>
          <strong>{data.level?.name ?? "Awaiting level setup"}</strong>
          {data.levelPending && <p className="flash-caption">Next configured level · {data.levelPending}</p>}
        </div>
        <p className="flash-zone">Schedules use Dhaka time</p>
      </div>
      {data.attemptToCheck && <section className="flash-attempt-callout" aria-labelledby="flash-open-attempt">
        <div>
          <h2 id="flash-open-attempt">Check your existing attempt</h2>
          <p>Keep using the original playback tab if it is still open. Checking an attempt does not replay the exercise.</p>
        </div>
        <Link className="flash-action" prefetch={false} href={`${centerPath}/${data.attemptToCheck.id}`}>Check attempt <ArrowRight size={16} aria-hidden="true" /></Link>
      </section>}
      <section className="flash-center-section" aria-labelledby="flash-available">
        <h2 id="flash-available">Available exercises</h2>
        {available.length ? <div className="flash-exercises">{available.map((exercise, index) => <ExerciseCard key={exercise.id} exercise={exercise} featured={index === 0} />)}</div>
          : <p className="flash-empty">{data.recipients.length ? "No exercises are ready to start right now." : "No Flash Anzan exercises assigned yet."}</p>}
      </section>
      {(upcoming.length > 0 || restricted.length > 0) && <div className="flash-center-secondary">
        {upcoming.length > 0 && <section className="flash-center-section" aria-labelledby="flash-upcoming">
          <h2 id="flash-upcoming">Upcoming</h2><div className="flash-exercises">{upcoming.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} />)}</div>
        </section>}
        {restricted.length > 0 && <section className="flash-center-section" aria-labelledby="flash-unavailable">
          <h2 id="flash-unavailable">Other assignments</h2><div className="flash-exercises">{restricted.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} />)}</div>
        </section>}
      </div>}
      <section className="flash-center-history" aria-labelledby="flash-history">
        <h2 id="flash-history"><History size={19} aria-hidden="true" /> Attempt history</h2>
        {attempts.length ? <AttemptList attempts={attempts.slice(0, 4)} /> : <p className="flash-empty">Saved attempts will appear here.</p>}
        {attempts.length > 4 && <details><summary>Earlier attempts ({attempts.length - 4})</summary><AttemptList attempts={attempts.slice(4)} /></details>}
        {data.history.length > 0 && <details className="flash-promotion-history">
          <summary>Flash level history ({data.history.length})</summary>
          <ul>{data.history.map((entry) => <li key={entry.id}>{entry.fromName} → {entry.toName ?? "All levels completed"} · {entry.status.toLowerCase()} · {formatDhakaDateTime(entry.createdAt)}</li>)}</ul>
        </details>}
      </section>
    </div>
  );
}
