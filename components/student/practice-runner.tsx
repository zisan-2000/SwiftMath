"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  getPracticeSubmissionStatusAction,
  submitSessionAction,
} from "@/app/student/practice/actions";
import {
  readPracticeDraft,
  savePracticeDraft,
  validPracticeAnswer,
} from "@/lib/student-practice-draft";
import {
  isSavedPracticeStatus,
  openSavedPracticeResult,
  practiceResultHref,
  reconcilePracticeSubmission,
  type SavedPracticeStatus,
} from "@/lib/student-practice-submission";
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
  draftKey: string;
  serverNow: number;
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
  draftKey,
  serverNow,
  timed,
  expiresAt,
  questions,
}: PracticeRunnerProps) {
  const deadline = new Date(expiresAt).getTime();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answersRef = useRef<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(() =>
    timed ? Math.ceil((deadline - serverNow) / 1000) : 0,
  );
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [phase, setPhase] = useState<
    "ready" | "submitting" | "recovering" | "failed" | "saved"
  >("ready");
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  const confirmed = useRef(false);
  const mounted = useRef(false);
  const checkingStatus = useRef(false);
  const completionChannel = useRef<BroadcastChannel | null>(null);
  const autoAttempted = useRef(false);
  const deadlineAnchor = useRef(0);
  const tabBlurCountRef = useRef(0);
  const busy = phase === "submitting" || phase === "recovering";
  const timeUp = timed && secondsLeft <= 0;

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || confirmed.current) return;
      try {
        const restored = readPracticeDraft(
          sessionStorage,
          draftKey,
          questions.map((q) => q.id),
        );
        answersRef.current = restored;
        setAnswers(restored);
        if (Object.values(restored).some(Boolean))
          setMessage("Answers restored from this tab.");
      } catch {
        setStorageAvailable(false);
      }
      setReady(true);
    });
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") tabBlurCountRef.current += 1;
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [draftKey, questions]);

  function updateAnswer(id: string, value: string) {
    if (
      !validPracticeAnswer(value) ||
      inFlight.current ||
      confirmed.current ||
      timeUp
    )
      return;
    const next = { ...answersRef.current, [id]: value };
    answersRef.current = next;
    setAnswers(next);
    try {
      savePracticeDraft(sessionStorage, draftKey, next);
    } catch {
      setStorageAvailable(false);
    }
  }

  useEffect(() => {
    if (storageAvailable || phase === "saved") return;
    const warn = (event: BeforeUnloadEvent) => {
      if (!confirmed.current && Object.values(answersRef.current).some(Boolean))
        event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [storageAvailable, phase]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const keepAnswerVisible = () => {
      const input = document.activeElement;
      if (
        !(input instanceof HTMLInputElement) ||
        !input.classList.contains("sv-answer-input")
      )
        return;
      const field = input.getBoundingClientRect();
      if (field.bottom + 12 > viewport.offsetTop + viewport.height) {
        input.scrollIntoView({ block: "center", behavior: "instant" });
      }
    };
    viewport.addEventListener("resize", keepAnswerVisible);
    return () => viewport.removeEventListener("resize", keepAnswerVisible);
  }, []);

  const finish = useCallback((status: SavedPracticeStatus, alreadySubmitted = false) => {
    if (confirmed.current) return;
    confirmed.current = true;
    try {
      sessionStorage.removeItem(draftKey);
      markFirstPracticeCompleted();
    } catch {
      // Storage can be unavailable independently of the saved result.
    }
    completionChannel.current?.postMessage("saved");
    if (!mounted.current) return;
    setPhase("saved");
    setMessage(
      status === "EXPIRED"
        ? "Time expired. The server has saved your result."
        : alreadySubmitted
          ? "This session was already submitted. Opening your saved result."
          : "Answers submitted. Opening your result.",
    );
    openSavedPracticeResult(sessionId);
  }, [draftKey, sessionId]);

  useEffect(() => {
    mounted.current = true;
    const channel = typeof BroadcastChannel === "undefined"
      ? null
      : new BroadcastChannel(draftKey);
    completionChannel.current = channel;

    async function checkCompletion() {
      if (inFlight.current || confirmed.current || checkingStatus.current) return;
      checkingStatus.current = true;
      try {
        const status = await getPracticeSubmissionStatusAction(sessionId);
        if (mounted.current && isSavedPracticeStatus(status)) finish(status, true);
      } catch {
        // A missed status check does not change the draft or start a submission.
      } finally {
        checkingStatus.current = false;
      }
    }
    function onCompletionMessage(event: MessageEvent) {
      if (event.data === "saved") void checkCompletion();
    }
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) void checkCompletion();
    }

    channel?.addEventListener("message", onCompletionMessage);
    window.addEventListener("focus", checkCompletion);
    window.addEventListener("online", checkCompletion);
    window.addEventListener("pageshow", onRestore);
    return () => {
      mounted.current = false;
      completionChannel.current = null;
      channel?.close();
      window.removeEventListener("focus", checkCompletion);
      window.removeEventListener("online", checkCompletion);
      window.removeEventListener("pageshow", onRestore);
    };
  }, [draftKey, finish, sessionId]);

  const submit = useCallback(async () => {
    if (!ready || inFlight.current || confirmed.current) return;
    inFlight.current = true;
    setPhase("submitting");
    setMessage("Submitting answers…");
    const payload = questions.map((q) => {
      const raw = answersRef.current[q.id];
      return { id: q.id, answer: raw && raw !== "-" ? Number(raw) : null };
    });

    try {
      try {
        const result = await submitSessionAction(sessionId, payload, {
          tabBlurCount: tabBlurCountRef.current,
        });
        if (isSavedPracticeStatus(result.status)) {
          finish(result.status, result.alreadySubmitted);
          return;
        }
      } catch {
        // The action may have committed even if the response was lost.
      }
      if (!mounted.current || confirmed.current) return;
      setPhase("recovering");
      setMessage("Checking whether the server received your answers…");
      const status = await reconcilePracticeSubmission(
        () => getPracticeSubmissionStatusAction(sessionId),
        () => mounted.current && !confirmed.current,
      );
      if (status) {
        finish(status, true);
        return;
      }
      if (!mounted.current || confirmed.current) return;
      setPhase("failed");
      setMessage(
        "Submission could not be confirmed. Your answers are still here. Reconnect and retry.",
      );
    } finally {
      inFlight.current = false;
    }
  }, [ready, questions, finish, sessionId]);

  useEffect(() => {
    if (!timed || !ready || phase === "saved") return;
    // The server supplies the original deadline and remaining time. Changes
    // to the device clock cannot extend this countdown or the official window.
    if (!deadlineAnchor.current)
      deadlineAnchor.current = performance.now() + deadline - serverNow;
    const tick = () => {
      const remaining = Math.ceil(
        (deadlineAnchor.current - performance.now()) / 1000,
      );
      setSecondsLeft(remaining);
      if (remaining <= 0 && !autoAttempted.current) {
        autoAttempted.current = true;
        if (!inFlight.current) void submit();
      }
    };
    const timer = window.setInterval(tick, 250);
    window.addEventListener("online", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [deadline, phase, ready, serverNow, submit, timed]);

  const lowTime = timed && secondsLeft <= 10;
  const answeredCount = questions.filter(({ id }) => {
    const value = answers[id];
    return value && value !== "-";
  }).length;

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

      <p
        role={phase === "failed" ? "alert" : "status"}
        className="my-3 text-sm"
      >
        {message || (timeUp ? "Time is up. Saving your result." : "")}
      </p>
      {!storageAvailable && (
        <p role="status" className="my-3 text-sm">
          This browser cannot save a draft. Keep this page open until you
          submit.
        </p>
      )}
      {timed && !timeUp && (
        <p className="mb-3 text-sm text-muted-foreground">
          Leaving this page does not pause the timer.
        </p>
      )}
      <form
        aria-busy={busy}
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
                    <div className="sv-answer-controls">
                      <input
                        id={inputId}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        enterKeyHint={
                          q.index < questions.length - 1 ? "next" : "done"
                        }
                        value={answers[q.id] ?? ""}
                        disabled={!ready || busy || timeUp || phase === "saved"}
                        onChange={(event) =>
                          updateAnswer(q.id, event.target.value)
                        }
                        onKeyDown={(event) => {
                          if (
                            event.key !== "Enter" ||
                            event.nativeEvent.isComposing
                          )
                            return;
                          event.preventDefault();
                          const next = questions[q.index + 1];
                          if (next)
                            document
                              .getElementById(`answer-${next.id}`)
                              ?.focus();
                          else event.currentTarget.blur();
                        }}
                        className="sv-answer-input"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        aria-label={`Change sign for answer ${q.index + 1}`}
                        disabled={!ready || busy || timeUp || phase === "saved"}
                        onClick={() => {
                          const value = answersRef.current[q.id] ?? "";
                          updateAnswer(
                            q.id,
                            value.startsWith("-")
                              ? value.slice(1)
                              : `-${value}`,
                          );
                          document.getElementById(inputId)?.focus();
                        }}
                      >
                        ±
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6 flex justify-end">
          {phase === "saved" ? (
            <Button asChild>
              <a href={practiceResultHref(sessionId)}>Open saved result</a>
            </Button>
          ) : (
            <Button
              type="submit"
              size="lg"
              disabled={!ready || busy}
              className="w-full sm:w-auto"
            >
              {busy
                ? phase === "recovering"
                  ? "Checking submission…"
                  : "Submitting…"
                : phase === "failed"
                  ? "Retry submission"
                  : "Submit answers"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
