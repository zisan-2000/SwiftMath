"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, Check, ChevronLeft, ChevronRight, CircleAlert, Clock3 } from "lucide-react";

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
import type { PracticeMode } from "@/lib/generated/prisma/enums";
import { describePracticeExpression, PracticeExpression } from "./practice-expression";
import "./practice-assessment.css";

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
  mode?: PracticeMode;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

function focusAnswer(id: string) {
  const field = document.getElementById(`answer-${id}`);
  const row = document.getElementById(`question-${id}`);
  if (field instanceof HTMLInputElement && !field.disabled) {
    field.focus({ preventScroll: true });
  } else {
    row?.focus({ preventScroll: true });
  }
  row?.scrollIntoView?.({ block: "nearest", behavior: "instant" });
}

function isAnswered(value?: string) {
  return Boolean(value && value !== "-");
}

function PracticeCountdown({ secondsLeft, timed }: { secondsLeft: number; timed: boolean }) {
  return (
    <div className="assessment-clock">
      <Clock3 size={18} aria-hidden="true" />
      <div>
        {timed ? (
          <>
            <span>{secondsLeft <= 0 ? "Time ended" : "Time left"}</span>
            <strong role="timer" aria-label="Time left">{formatClock(secondsLeft)}</strong>
          </>
        ) : <strong>Untimed</strong>}
      </div>
    </div>
  );
}

const PracticeQuestion = memo(function PracticeQuestion({ question, nextId, value, disabled, active, onAnswer, onFocus, onNext }: {
  question: RunnerQuestion;
  nextId?: string;
  value: string;
  disabled: boolean;
  active: boolean;
  onAnswer: (id: string, value: string) => void;
  onFocus: (id: string) => void;
  onNext: (id: string) => void;
}) {
  const inputId = `answer-${question.id}`;
  const answered = isAnswered(value);
  const number = question.index + 1;
  return (
    <li
      id={`question-${question.id}`}
      tabIndex={-1}
      className="assessment-question"
      data-current={active}
      onFocus={() => onFocus(question.id)}
    >
      <span className="assessment-question-index" aria-hidden="true">{String(number).padStart(2, "0")}</span>
      <PracticeExpression prompt={question.prompt} />
      <div className="assessment-question-control">
        <Label htmlFor={inputId} className="sr-only">
          Answer for question {number}: {describePracticeExpression(question.prompt).spoken}
        </Label>
        <div className="assessment-answer-controls">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            enterKeyHint={nextId ? "next" : "done"}
            value={value}
            disabled={disabled}
            onChange={event => onAnswer(question.id, event.target.value)}
            onKeyDown={event => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (nextId) onNext(nextId);
              else event.currentTarget.blur();
            }}
            className="sv-answer-input"
          />
          <Button
            type="button"
            variant="outline"
            aria-label={`Change sign for answer ${number}`}
            disabled={disabled}
            onClick={() => {
              onAnswer(question.id, value.startsWith("-") ? value.slice(1) : `-${value}`);
              focusAnswer(question.id);
            }}
          >
            ±
          </Button>
        </div>
        <span className="assessment-answer-state" data-answered={answered}>
          {answered && <Check size={12} aria-hidden="true" />}
          {answered ? "Answered" : "Unanswered"}
        </span>
      </div>
    </li>
  );
});

export function PracticeRunner({
  sessionId,
  draftKey,
  serverNow,
  timed,
  expiresAt,
  questions,
  mode = timed ? "STANDARD" : "REVIEW",
}: PracticeRunnerProps) {
  const deadline = new Date(expiresAt).getTime();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const answersRef = useRef<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(() =>
    timed ? Math.ceil((deadline - serverNow) / 1000) : 0,
  );
  const [ready, setReady] = useState(false);
  const [activeQuestion, setActiveQuestion] = useState(questions[0]?.id);
  const [focusView, setFocusView] = useState(false);
  const navigateQuestion = useCallback((id: string, focusInput = true) => {
    setActiveQuestion(id);
    if (!focusView) {
      focusAnswer(id);
      return;
    }
    requestAnimationFrame(() => {
      if (focusInput) focusAnswer(id);
      else document.getElementById(`question-${id}`)?.focus();
    });
  }, [focusView]);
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

  const updateAnswer = useCallback((id: string, value: string) => {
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
  }, [draftKey, timeUp]);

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

  const submit = useCallback(async (retry = false) => {
    if (!ready || inFlight.current || confirmed.current) return;
    inFlight.current = true;
    setPhase("submitting");
    setMessage(retry ? "Retrying submission…" : "Submitting answers…");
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

  const lowTime = timed && secondsLeft > 0 && secondsLeft <= 10;
  const answeredCount = questions.filter(({ id }) => isAnswered(answers[id])).length;
  const unansweredCount = questions.length - answeredCount;
  const statusMessage = message || (timeUp ? "Time is up. Saving your result." : "");
  const answersDisabled = !ready || busy || timeUp || phase === "saved";
  const activePosition = Math.max(0, questions.findIndex(question => question.id === activeQuestion));
  const activeItem = questions[activePosition];
  const visibleQuestions = focusView && activeItem ? [activeItem] : questions;

  return (
    <div className="assessment-player" data-mode={mode} data-focus-view={focusView || undefined}>
      <div className="assessment-toolbar" data-urgent={lowTime || timeUp}>
        <div className="assessment-progress">
          <strong>{answeredCount} / {questions.length} <span>answered</span></strong>
          <progress aria-label="Answered questions" value={answeredCount} max={Math.max(1, questions.length)} />
          <span className="sr-only">{unansweredCount} unanswered</span>
        </div>
        <PracticeCountdown secondsLeft={secondsLeft} timed={timed} />
        <Button type="button" variant="ghost" className="assessment-jump" disabled={busy || phase === "saved"}
          onClick={() => {
            const submitButton = document.getElementById("assessment-submit");
            submitButton?.focus({ preventScroll: true });
            submitButton?.scrollIntoView?.({ block: "center", behavior: "instant" });
          }}
        >
          <ArrowDown size={16} aria-hidden="true" /><span>Go to submit</span>
        </Button>
      </div>
      <span role="status" className="sr-only">{lowTime ? "Ten seconds or less remain." : ""}</span>
      <div role={phase === "failed" ? "alert" : "status"} className={cn("assessment-receipt", !statusMessage && "sr-only")} data-phase={phase}>
        {phase === "failed" && <CircleAlert size={19} aria-hidden="true" />}
        {statusMessage}
      </div>
      {!storageAvailable && (
        <p role="status" className="assessment-storage">This browser cannot save a draft. Keep this page open until you submit.</p>
      )}

      {mode === "STANDARD" && questions.length > 1 && (
        <div className="sv-assessment-view" role="group" aria-label="Question layout">
          <button type="button" aria-pressed={!focusView} onClick={() => setFocusView(false)}>Worksheet</button>
          <button type="button" aria-pressed={focusView} onClick={() => setFocusView(true)}>Focus mode</button>
        </div>
      )}
      <details className="assessment-navigation" open={questions.length <= 20 && !focusView}>
        <summary>Jump to a question <span>{unansweredCount} unanswered</span></summary>
        <nav aria-label="Questions" className="assessment-question-grid">
          {questions.map(question => {
            const answered = isAnswered(answers[question.id]);
            return (
              <button key={question.id} type="button"
                aria-label={`Question ${question.index + 1}, ${answered ? "answered" : "unanswered"}`}
                aria-current={activeQuestion === question.id ? "step" : undefined}
                data-answered={answered}
                disabled={phase === "saved"}
                onClick={() => navigateQuestion(question.id)}
              >
                {question.index + 1}
                {answered && <Check size={11} className="assessment-nav-check" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </details>
      <form
        aria-busy={busy}
        onSubmit={(e) => {
          e.preventDefault();
          void submit(phase === "failed");
        }}
      >
        <ol className="assessment-question-list">
          {visibleQuestions.map((question, index) => (
            <PracticeQuestion
              key={question.id}
              question={question}
              nextId={questions[(focusView ? activePosition : index) + 1]?.id}
              active={question.id === activeQuestion}
              value={answers[question.id] ?? ""}
              disabled={answersDisabled}
              onFocus={setActiveQuestion}
              onAnswer={updateAnswer}
              onNext={navigateQuestion}
            />
          ))}
        </ol>
        {focusView && (
          <nav className="sv-question-pager" aria-label="Focus mode questions">
            <Button type="button" variant="outline" disabled={answersDisabled || activePosition === 0}
              onClick={() => navigateQuestion(questions[activePosition - 1].id, false)}>
              <ChevronLeft aria-hidden="true" /> Previous
            </Button>
            <span role="status">{activePosition + 1} of {questions.length}</span>
            <Button type="button" variant="outline" disabled={answersDisabled || activePosition >= questions.length - 1}
              onClick={() => navigateQuestion(questions[activePosition + 1].id, false)}>
              Next <ChevronRight aria-hidden="true" />
            </Button>
          </nav>
        )}
        <div className="assessment-submit-bar">
          <div>
            <strong>{unansweredCount ? `${unansweredCount} unanswered` : "All questions answered"}</strong>
            <p>{phase === "failed"
              ? "Reconnect to submit the answers on this page."
              : timed ? "Leaving this page does not pause the timer." : "Submit when you’re ready."}</p>
          </div>
          {phase === "saved" ? (
            <Button asChild className="assessment-main-action">
              <a href={practiceResultHref(sessionId)}>Open saved result</a>
            </Button>
          ) : (
            <Button
              type="submit"
              size="lg"
              id="assessment-submit"
              disabled={!ready || busy}
              className="assessment-main-action"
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
