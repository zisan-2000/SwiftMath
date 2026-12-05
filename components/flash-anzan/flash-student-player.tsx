"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { flashStateAction, startFlashAction } from "@/app/flash-anzan/actions";
import { flashWindowFrame, missedFlashNumber } from "@/lib/flash-anzan";
import type { FlashStudentView } from "@/server/flash-anzan";
import {
  createFlashAudio,
  studentFlashAudio,
} from "@/components/flash-anzan/flash-audio";
import {
  FlashPhaseBadge,
  FlashStage,
  type FlashStageTone,
} from "./flash-stage";

export function StartFlashButton({
  recipientId,
  disabled,
}: {
  recipientId: string;
  disabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const guard = useRef(false);
  return (
    <div>
      <Button
        disabled={disabled || busy}
        onClick={async () => {
          if (guard.current) return;
          guard.current = true;
          setBusy(true);
          setError("");
          try {
            await studentFlashAudio().activate();
            const result = await startFlashAction(recipientId);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            if (result.value.fresh)
              sessionStorage.setItem(`flash-start:${result.value.id}`, "1");
            router.push(`/student/flash-anzan/${result.value.id}`);
          } catch {
            setError("Could not start. Check your connection and retry.");
          } finally {
            guard.current = false;
            setBusy(false);
          }
        }}
      >
        {busy ? "Starting…" : "Start / open attempt"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
function AnswerEntry({
  disabled,
  locked,
  submit,
}: {
  disabled: boolean;
  locked: boolean;
  submit: (value: number | null) => void;
}) {
  const [value, setValue] = useState("");
  return (
    <form
      className="sv-flash-answer mx-auto flex w-full max-w-md flex-wrap gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^-?\d+$/.test(value) && value !== "") return;
        submit(value === "" ? null : Number(value));
      }}
    >
      <label className="flash-field w-full">
        Your answer
        <input
          aria-label="Your answer"
          className="text-center !text-3xl tabular-nums"
          inputMode="numeric"
          autoComplete="off"
          pattern="-?[0-9]*"
          maxLength={10}
          value={value}
          disabled={disabled || locked}
          onChange={(e) => {
            if (/^-?\d*$/.test(e.target.value)) setValue(e.target.value);
          }}
        />
      </label>
      <Button
        type="button"
        disabled={disabled || locked}
        variant="outline"
        aria-label="Change answer sign"
        onClick={() =>
          setValue(value.startsWith("-") ? value.slice(1) : `-${value}`)
        }
      >
        ±
      </Button>
      <Button
        className="flex-1"
        type="submit"
        disabled={disabled || locked || value === "-"}
      >
        {locked ? "Answer locked" : disabled ? "Saving…" : "Lock answer"}
      </Button>
      <p className="w-full text-center text-xs text-muted-foreground">
        Blank answers score zero. Locked answers cannot be edited.
      </p>
    </form>
  );
}
export function FlashStudentPlayer({ initial }: { initial: FlashStudentView }) {
  const [view, setView] = useState(initial),
    [elapsed, setElapsed] = useState(
      Math.max(0, initial.serverNow - initial.startedAt),
    ),
    [error, setError] = useState(""),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [sound, setSound] = useState(false);
  const anchor = useRef({ clock: 0, elapsed: 0 }),
    audio = useRef<ReturnType<typeof createFlashAudio> | null>(null),
    beeped = useRef(new Set<number>()),
    requestBusy = useRef(false),
    checkedPhase = useRef("");
  const initialized = useRef(false),
    pendingInterrupt = useRef(false);
  const presentation = useRef<HTMLDivElement>(null);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const frame = flashWindowFrame(view.windows, elapsed),
    terminal = view.status !== "IN_PROGRESS";
  const sync = useCallback(
    async function requestState(
      command?: { position: number; answer: number | null } | "interrupt",
    ) {
      if (requestBusy.current) {
        if (command === "interrupt") pendingInterrupt.current = true;
        return false;
      }
      requestBusy.current = true;
      setBusy(true);
      const start = performance.now();
      try {
        const result = await flashStateAction(initial.id, command);
        if (!result.ok) {
          setError(result.error);
          return false;
        }
        anchor.current = {
          clock: performance.now(),
          elapsed:
            result.value.serverNow -
            result.value.startedAt +
            Math.max(
              0,
              performance.now() -
                start -
                (result.value.serverNow - result.value.serverReceivedAt),
            ) /
              2,
        };
        setView(result.value);
        setError("");
        return true;
      } catch {
        setError(
          "Your connection was interrupted. Retry to recover the saved attempt. The server timer continues.",
        );
        return false;
      } finally {
        requestBusy.current = false;
        setBusy(false);
        if (pendingInterrupt.current) {
          pendingInterrupt.current = false;
          void requestState("interrupt");
        }
      }
    },
    [initial.id],
  );
  useEffect(() => {
    if (initial.status !== "IN_PROGRESS" || initialized.current) return;
    initialized.current = true;
    audio.current = studentFlashAudio();
    const fresh = sessionStorage.getItem(`flash-start:${initial.id}`) === "1";
    sessionStorage.removeItem(`flash-start:${initial.id}`);
    anchor.current = {
      clock: performance.now(),
      elapsed: initial.serverNow - initial.startedAt,
    };
    if (!fresh) {
      queueMicrotask(() => void sync("interrupt"));
      return;
    }
    // UI activation is tied to this mount; the server deadline is never reset.
    queueMicrotask(async () => {
      setSound(initial.soundEnabled && !!audio.current?.ready());
      if (!(await sync())) return;
      if (
        document.hidden ||
        anchor.current.elapsed >=
          initial.windows[0].start + initial.windows[0].numberIntervalMs
      ) {
        await sync("interrupt");
        return;
      }
      setReady(true);
    });
  }, [
    initial.id,
    initial.serverNow,
    initial.startedAt,
    initial.status,
    initial.windows,
    initial.soundEnabled,
    sync,
  ]);
  useEffect(() => {
    if (!ready || terminal) return;
    let raf = 0,
      paint = 0,
      previousElapsed = anchor.current.elapsed;
    const tick = (now: number) => {
      const currentElapsed = Math.max(
        previousElapsed,
        anchor.current.elapsed + now - anchor.current.clock,
      );
      // A stalled renderer cannot silently skip numbers and still qualify.
      if (missedFlashNumber(initial.windows, previousElapsed, currentElapsed)) {
        setReady(false);
        void sync("interrupt");
        return;
      }
      if (now - paint >= 25) {
        setElapsed(currentElapsed);
        previousElapsed = currentElapsed;
        paint = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const leave = () => {
      setReady(false);
      void sync("interrupt");
    };
    const hide = () => {
      if (document.hidden) leave();
    };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [ready, terminal, sync, initial.windows]);
  useEffect(() => {
    if (!ready || terminal || error) return;
    if (frame.phase === "COMPLETED" && !busy) {
      queueMicrotask(() => void sync());
      return;
    }
    const key = `${frame.position}:${frame.phase}`;
    if (checkedPhase.current !== key) {
      checkedPhase.current = key;
      if (
        frame.phase === "ANSWER_PHASE" ||
        frame.phase === "QUESTION_GAP" ||
        frame.phase === "COMPLETED"
      )
        queueMicrotask(() => void sync());
    }
    if (
      frame.phase === "SHOW_NUMBER" &&
      view.question?.position === frame.position &&
      !beeped.current.has(frame.position)
    ) {
      beeped.current.add(frame.position);
      if (sound) audio.current?.beep();
    }
  }, [
    frame.position,
    frame.phase,
    ready,
    terminal,
    error,
    sync,
    sound,
    view.question?.position,
    busy,
  ]);
  const q = view.question?.position === frame.position ? view.question : null;
  const tone: FlashStageTone = !ready
    ? "ready"
    : frame.phase === "SHOW_NUMBER"
      ? "numbers"
      : frame.phase === "ANSWER_PHASE"
        ? "writing"
        : frame.phase === "QUESTION_GAP"
          ? "gap"
          : "ready";
  const hasNextQuestion = frame.position + 1 < view.windows.length;
  const phaseLabel = !ready
    ? "Checking attempt"
    : frame.phase === "COUNTDOWN"
      ? "Countdown"
      : frame.phase === "SHOW_NUMBER"
        ? "Number display"
        : frame.phase === "ANSWER_PHASE"
          ? q?.locked
            ? "Answer locked"
            : "Answer writing"
          : frame.phase === "QUESTION_GAP"
            ? "Question transition"
            : "Saving result";
  const phaseHint = !ready
    ? "Checking your saved progress with the server."
    : tone === "numbers"
      ? "Watch each number. Keep the running total in mind."
      : tone === "writing"
        ? q?.locked
          ? "Your answer is saved and locked for this question."
          : "Enter your total below, then lock your answer."
        : tone === "gap"
          ? hasNextQuestion
            ? "Get ready for the next sequence."
            : "Your result will be ready shortly."
          : "Keep this page open and focus on the centre.";
  return (
    <div
      ref={presentation}
      className="flash-player flash-player--student sv-flash-player space-y-6"
    >
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{view.name}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            aria-pressed={sound}
            onClick={async () => {
              audio.current ??= createFlashAudio();
              if (sound) setSound(false);
              else setSound(await audio.current.activate());
            }}
          >
            {sound ? "Sound on" : "Enable sound"}
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else if (presentation.current?.requestFullscreen)
                  await presentation.current.requestFullscreen();
                else throw new Error("Fullscreen unsupported");
                setFullscreenMessage("");
              } catch {
                setFullscreenMessage(
                  "Fullscreen is unavailable in this browser.",
                );
              }
            }}
          >
            Toggle fullscreen
          </Button>
        </div>
      </div>
      {fullscreenMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {fullscreenMessage}
        </p>
      )}
      {error && (
        <div className="flash-panel space-y-3" role="alert">
          <p>{error}</p>
          <Button
            onClick={() => sync(ready ? undefined : "interrupt")}
            disabled={busy}
          >
            Retry saved state
          </Button>
        </div>
      )}
      {!terminal && (
        <>
          <FlashStage
            tone={tone}
            label={phaseLabel}
            hint={phaseHint}
            ariaLabel="Student Flash playback"
            nextQuestion={
              ready && frame.phase === "QUESTION_GAP" && hasNextQuestion
                ? frame.position + 2
                : undefined
            }
            progress={
              <>
                Question {frame.position + 1} / {view.windows.length}
                {frame.phase === "SHOW_NUMBER" &&
                  q &&
                  ` · Number ${frame.numberIndex + 1} / ${q.terms.length}`}
              </>
            }
            timer={
              ready && frame.phase !== "COMPLETED" ? (
                <>{(frame.remaining / 1000).toFixed(1)}s remaining</>
              ) : undefined
            }
          >
            <div
              key={`${frame.position}:${frame.phase}:${frame.numberIndex}`}
              className={`flash-number ${ready && (frame.phase === "SHOW_NUMBER" || frame.phase === "COUNTDOWN") ? "" : "flash-stage-message"}`}
            >
              {!ready
                ? "Checking attempt…"
                : frame.phase === "COUNTDOWN"
                  ? Math.ceil(frame.remaining / 1000)
                  : frame.phase === "SHOW_NUMBER"
                    ? q
                      ? `${q.terms[frame.numberIndex] >= 0 ? "+" : ""}${q.terms[frame.numberIndex]}`
                      : "Loading…"
                    : frame.phase === "ANSWER_PHASE"
                      ? "Your answer"
                      : frame.phase === "QUESTION_GAP"
                        ? hasNextQuestion
                          ? "Next question…"
                          : "Finishing…"
                        : "Saving result…"}
            </div>
          </FlashStage>
          {frame.phase === "ANSWER_PHASE" && ready && (
            <AnswerEntry
              key={frame.position}
              locked={q?.locked ?? true}
              disabled={busy || !!error}
              submit={(answer) =>
                void sync({ position: frame.position, answer })
              }
            />
          )}
          {view.answerMode === "EACH" && (
            <div aria-live="polite">
              {view.answers
                .filter((a) => a.correctAnswer !== undefined)
                .map((a) => (
                  <p
                    key={a.position}
                    className="flash-revealed-answer flash-phase-surface"
                    data-flash-phase="reveal"
                  >
                    Question {a.position + 1}:{" "}
                    <strong>{a.correctAnswer}</strong> · Your answer:{" "}
                    {a.studentAnswer ?? "Blank"}
                  </p>
                ))}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Keep this page open. Refreshing or leaving the app interrupts this
            assessment. The server controls all deadlines.
          </p>
        </>
      )}
      {terminal && (
        <section
          className="flash-panel flash-phase-surface flash-result-panel space-y-5"
          data-flash-phase={
            view.status === "INTERRUPTED" ? "ready" : "complete"
          }
        >
          <FlashPhaseBadge
            tone={view.status === "INTERRUPTED" ? "ready" : "complete"}
            paused={view.status === "INTERRUPTED"}
          >
            {view.status === "INTERRUPTED"
              ? "Attempt interrupted · does not qualify for level-up"
              : "Saved result"}
          </FlashPhaseBadge>
          <p className="text-4xl font-semibold tabular-nums">
            {view.accuracy.toFixed(0)}%
          </p>
          <p>
            {view.correctCount} / {view.windows.length} correct ·{" "}
            {view.qualified ? "Qualifying attempt" : "Not a qualifying attempt"}
          </p>
          <ol className="space-y-2">
            {view.answers.map((a) => (
              <li key={a.position}>
                {a.position + 1}. Answer <strong>{a.correctAnswer}</strong> ·
                You: {a.studentAnswer ?? "Blank"} {a.isCorrect ? "✓" : "✗"}
              </li>
            ))}
          </ol>
        </section>
      )}
      <Button asChild variant="outline">
        <Link href="/student/flash-anzan">Back to Flash Anzan</Link>
      </Button>
    </div>
  );
}
