import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import type { FlashStudentView } from "@/server/flash-anzan";

export function FlashResultStudio({ view }: { view: FlashStudentView }) {
  const interrupted = view.status === "INTERRUPTED";
  const result = view.resultDetails;
  return (
    <div className="flash-result-studio">
      <section className="flash-result-panel" data-flash-phase={interrupted ? "ready" : "complete"} aria-labelledby="flash-result-title">
        <div>
          <p className="flash-label" data-state={interrupted ? "upcoming" : "available"}>
            {interrupted ? "Attempt interrupted" : "Saved result"}
          </p>
          <h1 id="flash-result-title" tabIndex={-1}>{view.name}</h1>
          {result && <p className="flash-caption">
            Attempt {result.attemptNumber}
            {result.completedAt && <> · <time dateTime={result.completedAt}>{formatDhakaDateTime(new Date(result.completedAt))}</time> Dhaka</>}
          </p>}
          <p className="flash-result-message">
            {interrupted ? "Playback was interrupted. This attempt does not count toward Flash level progression."
              : view.qualified ? "This attempt qualifies toward Flash level progression."
                : "This attempt did not qualify toward Flash level progression."}
          </p>
          <div className="flash-result-links">
            <Link className="flash-action" href="/student/flash-anzan">Back to Flash Anzan <ArrowRight size={16} aria-hidden="true" /></Link>
            <a className="flash-inline-link" href="#flash-answer-review">Review answers <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div className="flash-result-score">
          <span>Accuracy</span>
          <strong>{view.accuracy.toFixed(0)}%</strong>
          <p>{view.correctCount} / {view.windows.length} correct</p>
          {result && Number.isFinite(result.minAccuracy) && <p>Accuracy requirement for this attempt · {result.minAccuracy}%</p>}
        </div>
      </section>
      <section id="flash-answer-review" className="flash-answer-review" aria-labelledby="flash-answer-review-title">
        <h2 id="flash-answer-review-title">Answer review</h2>
        <ol>{view.answers.map((answer) => {
          const outcome = answer.studentAnswer === null ? "Unanswered" : answer.isCorrect ? "Correct" : "Incorrect";
          return (
            <li key={answer.position}>
              <div><h3>Question {answer.position + 1}</h3><span className="flash-label" data-state={answer.isCorrect ? "available" : "muted"}>{outcome}</span></div>
              <dl>
                <div><dt>Your answer</dt><dd>{answer.studentAnswer ?? "Blank"}</dd></div>
                <div><dt>Correct answer</dt><dd>{answer.correctAnswer ?? "—"}</dd></div>
              </dl>
            </li>
          );
        })}</ol>
      </section>
    </div>
  );
}
