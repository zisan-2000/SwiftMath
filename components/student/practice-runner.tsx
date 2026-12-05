"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { submitSessionAction } from "@/app/student/practice/actions";
import { markFirstPracticeCompleted } from "@/lib/pwa";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface RunnerQuestion {
  id: string;
  index: number;
  prompt: string;
}

interface PracticeRunnerProps {
  sessionId: string;
  /** When false, no countdown or auto-submit (review mode). */
  timed: boolean;
  /** Server deadline (ISO). Ignored when `timed` is false. */
  expiresAt: string;
  questions: RunnerQuestion[];
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

export function PracticeRunner({
  sessionId,
  timed,
  expiresAt,
  questions,
}: PracticeRunnerProps) {
  const router = useRouter();
  const deadline = new Date(expiresAt).getTime();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(() =>
    timed ? Math.round((deadline - Date.now()) / 1000) : 0,
  );
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const tabBlurCountRef = useRef(0);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        tabBlurCountRef.current += 1;
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);

    const payload = questions.map((q) => {
      const raw = answers[q.id];
      const value = raw !== undefined && raw.trim() !== "" ? Number(raw) : null;
      return {
        id: q.id,
        answer: value !== null && Number.isFinite(value) ? value : null,
      };
    });

    await submitSessionAction(sessionId, payload, {
      tabBlurCount: tabBlurCountRef.current,
    });
    markFirstPracticeCompleted();
    // The server flipped the session to COMPLETED/EXPIRED; re-render to results.
    router.refresh();
  }, [answers, questions, router, sessionId]);

  // Countdown; auto-submit when time runs out (timed sessions only).
  useEffect(() => {
    if (!timed) return;
    const tick = () => {
      const remaining = Math.round((deadline - Date.now()) / 1000);
      setSecondsLeft(remaining);
      if (remaining <= 0) submit();
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline, submit, timed]);

  const lowTime = timed && secondsLeft <= 10;
  const answeredCount = questions.filter((question) =>
    answers[question.id]?.trim(),
  ).length;

  return (
    <div>
      <div
        className={cn("sv-session-strip", lowTime && "sv-session-strip-urgent")}
      >
        <div>
          <span className="sv-kicker">Answered</span>
          <strong>
            {answeredCount} / {questions.length}
          </strong>
        </div>
        {timed && (
          <div>
            <span className="sv-kicker">Time left</span>
            <strong role="timer" aria-label="Time left">
              {formatClock(secondsLeft)}
            </strong>
          </div>
        )}
        <span role="status" className="sr-only">
          {lowTime ? "Ten seconds or less remain." : ""}
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <ol className="sv-question-list">
          {questions.map((q) => {
            const inputId = `answer-${q.id}`;
            return (
              <li key={q.id}>
                <div className="sv-question">
                  <span className="sv-question-expression">
                    <span className="sv-question-index">{q.index + 1}.</span>
                    {q.prompt} =
                  </span>
                  <div className="sv-question-field">
                    <Label htmlFor={inputId} className="sr-only">
                      Answer for question {q.index + 1}: {q.prompt}
                    </Label>
                    <input
                      id={inputId}
                      type="number"
                      inputMode="numeric"
                      value={answers[q.id] ?? ""}
                      disabled={submitting}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      className="sv-answer-input"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex justify-end">
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? "Submitting…" : "Submit answers"}
          </Button>
        </div>
      </form>
    </div>
  );
}
