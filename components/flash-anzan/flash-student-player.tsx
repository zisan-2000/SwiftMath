"use client";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Maximize, Minimize, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { flashSequenceAction, flashStateAction, startFlashAction } from "@/app/flash-anzan/actions";
import { flashReadyCue, flashSequenceReleaseAt, flashWindowFrame, missedFlashNumber, type FlashSequence } from "@/lib/flash-anzan";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { FlashStudentView } from "@/server/flash-anzan";
import {
  createFlashAudio,
  studentFlashAudio,
  updateFlashReadyAlert,
} from "@/components/flash-anzan/flash-audio";
import {
  FlashPhaseBadge,
  FlashReadyIndicator,
  type FlashStageTone,
} from "./flash-stage";
import { FlashResultStudio } from "./flash-result-studio";
import "./flash-student.css";

type FlashClock = { clock: number; elapsed: number };
const center = "/student/flash-anzan";

function serverClock(view: FlashStudentView, sent: number): FlashClock {
  const clock = performance.now();
  const processing = view.serverNow - view.serverReceivedAt;
  return { clock, elapsed: view.serverNow - view.startedAt + Math.max(0, clock - sent - processing) / 2 };
}

function warnBeforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = "";
}

export function PreparedFlashPlayer({
  recipientId,
  name,
  unavailable,
  lastAttemptId,
}: {
  recipientId: string;
  name: string;
  unavailable: boolean;
  lastAttemptId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [activeId, setActiveId] = useState<string>();
  const [started, setStarted] = useState<{ view: FlashStudentView; clock: FlashClock; left: boolean }>();
  const guard = useRef(false);
  useEffect(() => {
    if (lastAttemptId && location.hash === `#attempt=${lastAttemptId}`) router.replace(`${center}/${lastAttemptId}`);
  }, [lastAttemptId, router]);

  if (started)
    return <FlashStudentPlayer initial={started.view} startClock={started.clock} leftDuringStart={started.left} saveRoute />;

  return (
    <div className="flash-preparation-body">
      <h1 className="text-xl font-semibold">{name}</h1>
      <p id="flash-start-warning">Keep this tab and window open. Switching away, refreshing or leaving during playback can interrupt the exercise and use one of your allowed attempts.</p>
      {unavailable && <p role="status">This exercise cannot start right now. Check its availability in the Flash Anzan Center.</p>}
      <Button
        className="flash-action"
        disabled={unavailable || busy || !!activeId}
        aria-describedby="flash-start-warning"
        aria-busy={busy}
        onClick={async () => {
          if (guard.current || document.hidden) return;
          guard.current = true;
          setBusy(true);
          setError("");
          let left = false;
          const hide = () => { if (document.hidden) left = true; };
          document.addEventListener("visibilitychange", hide);
          window.addEventListener("beforeunload", warnBeforeUnload);
          try {
            void studentFlashAudio().activate();
            const sent = performance.now();
            const result = await startFlashAction(recipientId);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            if (!result.value.fresh) {
              setActiveId(result.value.id);
              setError("An attempt is already running. Keep its original tab open. Opening the saved attempt can interrupt it.");
              return;
            }
            setStarted({ view: result.value.initial, clock: serverClock(result.value.initial, sent), left });
            try {
              window.history.replaceState(window.history.state, "", `#attempt=${result.value.id}`);
            } catch {
              // The saved attempt remains accessible from the center if history is unavailable.
            }
          } catch {
            setError("Could not start. Check your connection and retry.");
          } finally {
            document.removeEventListener("visibilitychange", hide);
            window.removeEventListener("beforeunload", warnBeforeUnload);
            guard.current = false;
            setBusy(false);
          }
        }}
      >
        {busy ? "Starting…" : "Start practice"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {activeId && <Link className="flash-inline-link" href={`${center}/${activeId}`}>Check saved attempt</Link>}
      <Link className="flash-inline-link" href={center}>Back to Flash Anzan Center</Link>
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
export function FlashStudentPlayer({ initial, startClock, leftDuringStart, saveRoute }: {
  initial: FlashStudentView;
  startClock?: FlashClock;
  leftDuringStart?: boolean;
  saveRoute?: boolean;
}) {
  const router = useRouter();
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
    alerted = useRef(new Set<number>()),
    requestBusy = useRef(false),
    checkedPhase = useRef("");
  const initialized = useRef(false),
    pendingInterrupt = useRef(false);
  const presentation = useRef<HTMLDivElement>(null);
  const [fullscreenMessage, setFullscreenMessage] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [soundMessage, setSoundMessage] = useState("");
  const [exitOpen, setExitOpen] = useState(false);
  const [exitRequested, setExitRequested] = useState(false);
  const exitButton = useRef<HTMLButtonElement>(null);
  const [interruption, setInterruption] = useState("");
  const interrupted = useRef(false);
  const [fullscreenHost, setFullscreenHost] = useState<HTMLElement | null>(null);
  const frame = flashWindowFrame(view.windows, elapsed),
    terminal = view.status !== "IN_PROGRESS";
  const updateAlert = useEffectEvent((cue: ReturnType<typeof flashReadyCue>, now: number) => {
    updateFlashReadyAlert(audio.current, alerted.current, sound, cue, now);
  });
  useEffect(() => {
    const trackFullscreen = () => {
      const host = document.fullscreenElement === presentation.current ? presentation.current : null;
      setFullscreen(!!host);
      setFullscreenHost(host);
    };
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
  useEffect(() => {
    if (!terminal) return;
    if (exitRequested) router.replace(center);
    else if (saveRoute) router.replace(`${center}/${initial.id}`);
  }, [exitRequested, initial.id, router, saveRoute, terminal]);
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
        anchor.current = serverClock(result.value, start);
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
  const stop = useCallback((message: string) => {
    if (interrupted.current) return;
    interrupted.current = true;
    audio.current?.stopAlert();
    sequenceRequest.current = null;
    setReady(false);
    setInterruption(message);
    void sync("interrupt");
  }, [sync]);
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
    queueMicrotask(() => {
      if (interrupted.current) return;
      if (!startClock || leftDuringStart || document.hidden) {
        stop("This exercise was opened after playback started or the tab was left.");
        return;
      }
      const now = performance.now();
      const sinceStart = Math.max(0, startClock.elapsed + now - startClock.clock);
      if (missedFlashNumber(initial.windows, 0, sinceStart)) {
        stop("The start response arrived too late to show the first number. Check your connection before another attempt.");
        return;
      }
      anchor.current = { clock: now, elapsed: sinceStart };
      setElapsed(sinceStart);
      setSound(initial.soundEnabled && !!audio.current?.ready());
      setReady(true);
    });
  }, [initial.status, initial.windows, initial.soundEnabled, leftDuringStart, startClock, stop]);
  useEffect(() => {
    if (terminal) return;
    const route = location.pathname + location.search;
    const leave = () => stop("The attempt was interrupted because its page was left.");
    const pop = () => { if (location.pathname + location.search !== route) leave(); };
    const hide = () => { if (document.hidden) leave(); };
    window.addEventListener("beforeunload", warnBeforeUnload);
    window.addEventListener("pagehide", leave);
    window.addEventListener("popstate", pop);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("popstate", pop);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [stop, terminal]);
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
    let lastFrame = flashWindowFrame(initial.windows, previousElapsed);
    const hasSequence = (position: number) =>
      currentQuestion.current?.position === position || preloaded.current?.position === position;
    const tick = (now: number) => {
      const currentElapsed = Math.max(
        previousElapsed,
        anchor.current.elapsed + now - anchor.current.clock,
      );
      // A stalled renderer cannot silently skip numbers and still qualify.
      if (missedFlashNumber(initial.windows, previousElapsed, currentElapsed)) {
        stop("The device stalled and skipped a number.");
        return;
      }
      const displayed = flashWindowFrame(initial.windows, currentElapsed);
      if (now - paint >= 25 || displayed.phase !== lastFrame.phase || displayed.position !== lastFrame.position
        || displayed.numberIndex !== lastFrame.numberIndex || displayed.blank !== lastFrame.blank) {
        if (displayed.phase === "SHOW_NUMBER" && !hasSequence(displayed.position)) {
          stop("The next sequence did not arrive before playback.");
          return;
        }
        updateAlert(flashReadyCue(initial.windows, displayed.phase, displayed.position, currentElapsed), now);
        const next = initial.windows[displayed.position + 1];
        const request = sequenceRequest.current;
        if (next && currentElapsed >= flashSequenceReleaseAt(initial.windows, next.position)
          && !hasSequence(next.position)
          && (request?.position !== next.position || now >= request.retryAt)) {
          void preload(next.position);
        }
        setElapsed(currentElapsed);
        previousElapsed = currentElapsed;
        lastFrame = displayed;
        paint = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      audio.current?.stopAlert();
    };
  }, [ready, terminal, stop, preload, initial.windows]);
  const q = view.question?.position === frame.position ? view.question : null;
  const buffered = nextSequence?.position === frame.position ? nextSequence : null;
  const sequence = q ?? buffered;
  const receiptToken = q?.playbackToken ?? buffered?.playbackToken;
  const term = ready && frame.phase === "SHOW_NUMBER" && !frame.blank ? sequence?.terms[frame.numberIndex] : undefined;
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
  }, [
    frame.position,
    frame.phase,
    ready,
    terminal,
    error,
    sync,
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
  const cue = ready && !terminal ? flashReadyCue(view.windows, frame.phase, frame.position, elapsed) : null;
  const answering = ready && frame.phase === "ANSWER_PHASE";
  const feedback = view.answerMode === "EACH" && (answering || tone === "gap")
    ? view.answers.find((answer) => answer.position === frame.position && answer.correctAnswer !== undefined)
    : undefined;
  const stageValue = !ready ? "Checking attempt…" : countingDown
    ? Math.ceil(frame.remaining / 1000) : showingNumber
      ? frame.blank ? "\u00a0" : term === undefined ? "Loading…" : term >= 0 ? `+${term}` : String(term)
      : answering ? null : tone === "gap" ? hasNextQuestion ? "Next question" : "Finishing…" : "Saving result…";

  return (
    <div ref={presentation} className="flash-immersion">
      {terminal ? <FlashResultStudio view={view} /> : (
        <>
          <div className="flash-player-toolbar">
            <h1>{view.name}</h1>
            <div className="flash-player-controls">
              <Button ref={exitButton} type="button" variant="outline" className="flash-control" disabled={exitRequested} onClick={() => setExitOpen(true)}>
                Exit exercise
              </Button>
              <Button type="button" variant="outline" className="flash-control" aria-pressed={sound}
                onClick={async () => {
                  audio.current ??= createFlashAudio();
                  if (sound) {
                    audio.current.stopAlert();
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
          <Dialog open={exitOpen} onOpenChange={setExitOpen}>
            <DialogContent container={fullscreenHost} onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!interrupted.current) exitButton.current?.focus();
            }}>
              <DialogHeader>
                <DialogTitle>Exit this exercise?</DialogTitle>
                <DialogDescription>The timer keeps running. Exiting will interrupt this attempt and use one of your allowed attempts.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setExitOpen(false)}>Keep playing</Button>
                <Button type="button" variant="destructive" onClick={() => {
                  setExitOpen(false);
                  setExitRequested(true);
                  stop("Saving the interrupted attempt…");
                }}>Exit and interrupt</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          {interruption && <p role="status" className="flash-control-status">{interruption}</p>}
          {(fullscreenMessage || soundMessage) && <p role="status" className="flash-control-status">{fullscreenMessage || soundMessage}</p>}
          {error && <div className="flash-recovery" role="alert">
            <p>{error}</p>
            <Button className="flash-action" onClick={() => sync(ready ? undefined : "interrupt")} disabled={busy}>Retry saved state</Button>
          </div>}
          <section className="flash-stage flash-precision-stage" data-flash-phase={tone} aria-label="Student Flash playback">
            <header>
              <FlashPhaseBadge tone={tone}>{phaseLabel}</FlashPhaseBadge>
              <p className="flash-round">Question {frame.position + 1} / {view.windows.length}</p>
              {cue && <FlashReadyIndicator question={cue.question} />}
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
                  className={showingNumber && (term !== undefined || frame.blank) || countingDown ? "flash-number flash-live-number" : "flash-number flash-stage-message"}
                  aria-hidden={frame.blank || undefined}
                  data-number-gap={frame.blank || undefined}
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
