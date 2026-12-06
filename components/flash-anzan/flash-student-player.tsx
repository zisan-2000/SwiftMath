"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { flashSequenceAction, flashStateAction, startFlashAction } from "@/app/flash-anzan/actions";
import { flashSequenceReleaseAt, flashWindowFrame, missedFlashNumber, type FlashSequence } from "@/lib/flash-anzan";
import type { FlashStudentView } from "@/server/flash-anzan";
import {
  createFlashAudio,
  studentFlashAudio,
} from "@/components/flash-anzan/flash-audio";
import {
  FlashPhaseBadge,
  type FlashStageTone,
} from "./flash-stage";
import { FlashResultStudio } from "./flash-result-studio";
import "./flash-student.css";

export function StartFlashButton({
  recipientId,
  disabled = false,
}: {
  recipientId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const guard = useRef(false);
  return (
    <div>
      <Button
        className="flash-action"
        disabled={disabled || busy}
        aria-busy={busy}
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
        {busy ? "Starting…" : "Start exercise"}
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
      className="sv-flash-answer flash-answer-entry"
      onSubmit={(e) => {
        e.preventDefault();
        if (!/^-?\d+$/.test(value) && value !== "") return;
        submit(value === "" ? null : Number(value));
      }}
    >
      <label className="flash-answer-field">
        Your answer
        <input
          aria-label="Your answer"
          className="flash-answer-input"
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
        className="flash-control"
        variant="outline"
        aria-label="Change answer sign"
        onClick={() =>
          setValue(value.startsWith("-") ? value.slice(1) : `-${value}`)
        }
      >
        ±
      </Button>
      <Button
        className="flash-action"
        type="submit"
        disabled={disabled || locked || value === "-"}
      >
        {locked ? "Answer locked" : disabled ? "Saving…" : "Lock answer"}
      </Button>
      <p className="flash-answer-caption">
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
  const [nextSequence, setNextSequence] = useState<FlashSequence | null>(null);
  const currentQuestion = useRef(initial.question);
  const preloaded = useRef<FlashSequence | null>(null);
  const sequenceRequest = useRef<{ position: number; retryAt: number } | null>(null);
  const renderedRound = useRef<{ position: number; count: number; token: string } | null>(null);
  const pendingPlayback = useRef(new Map<number, string>());
  const [playbackRetryAt, setPlaybackRetryAt] = useState<number | null>(null);
  const anchor = useRef({ clock: 0, elapsed: 0 }),
    audio = useRef<ReturnType<typeof createFlashAudio> | null>(null),
    beeped = useRef(new Set<number>()),
    requestBusy = useRef(false),
    checkedPhase = useRef("");
  const initialized = useRef(false),
    pendingInterrupt = useRef(false);
  const presentation = useRef<HTMLDivElement>(null);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [soundMessage, setSoundMessage] = useState("");
  const frame = flashWindowFrame(view.windows, elapsed),
    terminal = view.status !== "IN_PROGRESS";
  useEffect(() => {
    const trackFullscreen = () => setFullscreen(document.fullscreenElement === presentation.current);
    document.addEventListener("fullscreenchange", trackFullscreen);
    return () => document.removeEventListener("fullscreenchange", trackFullscreen);
  }, []);
  useEffect(() => {
    if (terminal && initial.status === "IN_PROGRESS") {
      presentation.current?.querySelector<HTMLElement>("#flash-result-title")?.focus({ preventScroll: true });
    }
    if (terminal && document.fullscreenElement && document.fullscreenElement === presentation.current) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [initial.status, terminal]);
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
      const pending = command === "interrupt" ? undefined : pendingPlayback.current.entries().next().value;
      try {
        const result = pending
          ? await flashStateAction(initial.id, command, { position: pending[0], token: pending[1] })
          : await flashStateAction(initial.id, command);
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
        currentQuestion.current = result.value.question;
        if (result.value.playbackAcknowledged !== undefined) {
          pendingPlayback.current.delete(result.value.playbackAcknowledged);
          setPlaybackRetryAt(pendingPlayback.current.size ? performance.now() : null);
        } else if (result.value.playbackRetryAfterMs !== undefined) {
          setPlaybackRetryAt(performance.now() + result.value.playbackRetryAfterMs);
        }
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
    if (!ready || terminal || busy || error || playbackRetryAt === null) return;
    const timer = window.setTimeout(() => {
      setPlaybackRetryAt(null);
      void sync();
    }, Math.max(0, Math.ceil(playbackRetryAt - performance.now())));
    return () => window.clearTimeout(timer);
  }, [ready, terminal, busy, error, playbackRetryAt, sync]);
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
  const preload = useCallback(async (position: number) => {
    const request = { position, retryAt: Infinity };
    sequenceRequest.current = request;
    try {
      const result = await flashSequenceAction(initial.id, position);
      if (sequenceRequest.current !== request) return;
      if (result.status === "early") {
        request.retryAt = performance.now() + result.retryAfterMs;
      } else if (result.status === "ready" && result.sequence.position === position) {
        preloaded.current = result.sequence;
        setNextSequence(result.sequence);
      }
    } catch {
      // The number window still starts on time. Missing data interrupts playback.
    }
  }, [initial.id]);
  useEffect(() => {
    if (!ready || terminal) return;
    let raf = 0,
      paint = 0,
      previousElapsed = anchor.current.elapsed;
    const leave = () => {
      sequenceRequest.current = null;
      setReady(false);
      void sync("interrupt");
    };
    const hasSequence = (position: number) =>
      currentQuestion.current?.position === position || preloaded.current?.position === position;
    const tick = (now: number) => {
      const currentElapsed = Math.max(
        previousElapsed,
        anchor.current.elapsed + now - anchor.current.clock,
      );
      // A stalled renderer cannot silently skip numbers and still qualify.
      if (missedFlashNumber(initial.windows, previousElapsed, currentElapsed)) {
        leave();
        return;
      }
      if (now - paint >= 25) {
        const displayed = flashWindowFrame(initial.windows, currentElapsed);
        if (displayed.phase === "SHOW_NUMBER" && !hasSequence(displayed.position)) {
          leave();
          return;
        }
        const next = initial.windows[displayed.position + 1];
        const request = sequenceRequest.current;
        if (next && currentElapsed >= flashSequenceReleaseAt(initial.windows, next.position)
          && !hasSequence(next.position)
          && (request?.position !== next.position || now >= request.retryAt)) {
          void preload(next.position);
        }
        setElapsed(currentElapsed);
        previousElapsed = currentElapsed;
        paint = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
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
  }, [ready, terminal, sync, preload, initial.windows]);
  const q = view.question?.position === frame.position ? view.question : null;
  const buffered = nextSequence?.position === frame.position ? nextSequence : null;
  const sequence = q ?? buffered;
  const receiptToken = q?.playbackToken ?? buffered?.playbackToken;
  const term = ready && frame.phase === "SHOW_NUMBER" ? sequence?.terms[frame.numberIndex] : undefined;
  useEffect(() => {
    if (!ready || terminal) return;
    if (frame.phase === "SHOW_NUMBER" && term !== undefined && receiptToken) {
      if (renderedRound.current?.position !== frame.position) {
        renderedRound.current = { position: frame.position, count: 0, token: receiptToken };
      }
      if (renderedRound.current.count === frame.numberIndex) renderedRound.current.count++;
    } else if (frame.phase === "ANSWER_PHASE" && renderedRound.current?.position === frame.position) {
      const expected = view.windows[frame.position];
      const { count, token } = renderedRound.current;
      if (count * expected.numberIntervalMs === expected.answerStart - expected.start) {
        pendingPlayback.current.set(frame.position, token);
      }
      renderedRound.current = null;
    }
  }, [ready, terminal, frame.phase, frame.position, frame.numberIndex, term, receiptToken, view.windows]);
  useEffect(() => {
    if (!ready || terminal || error) return;
    if (frame.phase === "COMPLETED" && !busy) {
      queueMicrotask(() => void sync());
      return;
    }
    const key = `${frame.position}:${frame.phase}`;
    if (!busy && checkedPhase.current !== key) {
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
      sequence &&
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
    sequence,
    busy,
  ]);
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
  const showingNumber = ready && frame.phase === "SHOW_NUMBER";
  const countingDown = ready && frame.phase === "COUNTDOWN";
  const answering = ready && frame.phase === "ANSWER_PHASE";
  const feedback = view.answerMode === "EACH" && (answering || tone === "gap")
    ? view.answers.find((answer) => answer.position === frame.position && answer.correctAnswer !== undefined)
    : undefined;
  const stageValue = !ready ? "Checking attempt…" : countingDown
    ? Math.ceil(frame.remaining / 1000) : showingNumber
      ? term === undefined ? "Loading…" : term >= 0 ? `+${term}` : String(term)
      : answering ? null : tone === "gap" ? hasNextQuestion ? "Next question" : "Finishing…" : "Saving result…";

  return (
    <div ref={presentation} className="flash-immersion">
      {terminal ? <FlashResultStudio view={view} /> : (
        <>
          <div className="flash-player-toolbar">
            <h1>{view.name}</h1>
            <div className="flash-player-controls">
              <Button type="button" variant="outline" className="flash-control" aria-pressed={sound}
                onClick={async () => {
                  audio.current ??= createFlashAudio();
                  if (sound) {
                    setSound(false);
                    setSoundMessage("");
                    return;
                  }
                  const activated = await audio.current.activate();
                  setSound(activated);
                  setSoundMessage(activated ? "" : "Sound is unavailable in this browser.");
                }}>
                {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
                {sound ? "Sound on" : "Sound off"}
              </Button>
              <Button type="button" variant="outline" className="flash-control"
                onClick={async () => {
                  try {
                    if (document.fullscreenElement) await document.exitFullscreen();
                    else if (presentation.current?.requestFullscreen) await presentation.current.requestFullscreen();
                    else throw new Error("Fullscreen unsupported");
                    setFullscreenMessage("");
                  } catch {
                    setFullscreenMessage("Fullscreen is unavailable in this browser.");
                  }
                }}>
                {fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
                {fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              </Button>
            </div>
          </div>
          {(fullscreenMessage || soundMessage) && <p role="status" className="flash-control-status">{fullscreenMessage || soundMessage}</p>}
          {error && <div className="flash-recovery" role="alert">
            <p>{error}</p>
            <Button className="flash-action" onClick={() => sync(ready ? undefined : "interrupt")} disabled={busy}>Retry saved state</Button>
          </div>}
          <section className="flash-stage flash-precision-stage" data-flash-phase={tone} aria-label="Student Flash playback">
            <header>
              <FlashPhaseBadge tone={tone}>{phaseLabel}</FlashPhaseBadge>
              <p className="flash-round">Question {frame.position + 1} / {view.windows.length}</p>
            </header>
            {answering ? (
              <div className="flash-writing">
                <p className="flash-answer-clock">{Math.ceil(frame.remaining / 1000)}s to lock your answer</p>
                <AnswerEntry key={frame.position} locked={q?.locked ?? true} disabled={busy || !!error}
                  submit={(answer) => void sync({ position: frame.position, answer })} />
              </div>
            ) : (
              <div className="flash-number-bed">
                <div
                  key={`${frame.position}:${frame.phase}:${frame.numberIndex}`}
                  className={showingNumber && term !== undefined || countingDown ? "flash-number flash-live-number" : "flash-number flash-stage-message"}
                  aria-label={countingDown ? `Starting in ${stageValue}` : undefined}
                  aria-live={countingDown ? "polite" : undefined}
                >
                  {stageValue}
                </div>
              </div>
            )}
            {feedback && <p className="flash-locked-feedback flash-revealed-answer" data-flash-phase="reveal" role="status">
              Question {feedback.position + 1} · Correct answer <strong>{feedback.correctAnswer}</strong> · Your answer <strong>{feedback.studentAnswer ?? "Blank"}</strong>
            </p>}
          </section>
        </>
      )}
    </div>
  );
}
