"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  calculateFlashAnswer,
  flashReadyCue,
  flashWindowFrame,
  flashWindows,
  missedFlashNumber,
  type FlashSetInput,
} from "@/lib/flash-anzan";
import { legacyMix, type SoundMix } from "@/lib/flash-sound";
import { createFlashAudio, createSoundController } from "@/components/flash-anzan/flash-audio";
import { FlashStage, type FlashStageTone } from "./flash-stage";

export function FlashPresentation({
  set,
  mix = legacyMix,
  exitHref,
  onExit,
}: {
  set: FlashSetInput;
  mix?: SoundMix;
  exitHref?: string;
  onExit?: () => void;
}) {
  const permitted = useMemo(() => Object.values(mix).some(event => event.enabled), [mix]);
  const [running, setRunning] = useState(false),
    [paused, setPaused] = useState(false),
    [sound, setSound] = useState(set.soundEnabled && permitted),
    [showAnswers, setShowAnswers] = useState(false);
  const [elapsed, setElapsed] = useState(0),
    [notice, setNotice] = useState("");
  const clock = useRef({ anchor: 0, accumulated: 0 });
  const audio = useRef<ReturnType<typeof createFlashAudio> | null>(null);
  const [controller, setController] = useState(createSoundController);
  const container = useRef<HTMLDivElement>(null);
  const windows = useMemo(() => flashWindows(set), [set]);
  const frame = flashWindowFrame(windows, elapsed),
    question = set.questions[frame.position];
  useLayoutEffect(() => {
    const engine = audio.current;
    if (!running || paused || !engine) return;
    const volume = sound ? 100 : 0;
    if (frame.phase === "COMPLETED") {
      controller.finish(engine, mix, volume, { status: "COMPLETED", qualified: false });
      return;
    }
    const currentTime = clock.current.accumulated + performance.now() - clock.current.anchor;
    controller.frame(engine, mix, volume, windows, frame, Math.max(currentTime, elapsed), true);
  }, [controller, elapsed, frame, mix, paused, running, sound, windows]);
  useEffect(() => {
    if (!running || paused) return;
    let raf = 0,
      lastPaint = 0;
    let lastElapsed = clock.current.accumulated;
    let lastFrame = flashWindowFrame(windows, lastElapsed);
    const tick = (now: number) => {
      const nextElapsed = clock.current.accumulated + now - clock.current.anchor;
      const nextFrame = flashWindowFrame(windows, nextElapsed);
      if (now - lastPaint >= 25 || nextFrame.phase !== lastFrame.phase || nextFrame.position !== lastFrame.position
        || nextFrame.numberIndex !== lastFrame.numberIndex || nextFrame.blank !== lastFrame.blank) {
        if (missedFlashNumber(windows, lastElapsed, nextElapsed)) {
          audio.current?.stop();
          clock.current.accumulated = lastElapsed;
          setPaused(true);
          setNotice(
            "Playback paused because the device stalled. Resume to continue without skipping numbers.",
          );
          return;
        }
        lastElapsed = nextElapsed;
        lastFrame = nextFrame;
        setElapsed(nextElapsed);
        lastPaint = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const hide = () => {
      if (document.hidden) {
        audio.current?.stop();
        clock.current.accumulated = lastElapsed;
        setPaused(true);
        setNotice("Presentation paused while this tab was hidden.");
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [running, paused, windows]);
  useEffect(() => () => audio.current?.close(), []);
  function start() {
    audio.current ??= createFlashAudio();
    audio.current.stop();
    setNotice("");
    if (sound) void audio.current.activate().then(activated => {
      if (!activated) setNotice("Sound could not be activated. Playback will continue silently.");
    });
    clock.current = { anchor: performance.now(), accumulated: 0 };
    setController(createSoundController());
    setElapsed(0);
    setShowAnswers(false);
    setPaused(false);
    setRunning(true);
  }
  function pause() {
    if (paused) {
      clock.current.anchor = performance.now();
      setPaused(false);
    } else {
      audio.current?.stop();
      clock.current.accumulated = elapsed;
      setPaused(true);
    }
  }
  const tone: FlashStageTone =
    !running || paused
      ? "ready"
      : frame.phase === "SHOW_NUMBER"
        ? "numbers"
        : frame.phase === "ANSWER_PHASE"
          ? "writing"
          : frame.phase === "QUESTION_GAP"
            ? set.answerMode === "EACH"
              ? "reveal"
              : "gap"
            : frame.phase === "COMPLETED"
              ? "complete"
              : "ready";
  const hasNextQuestion = frame.position + 1 < set.questions.length;
  const cue = running && !paused ? flashReadyCue(windows, frame.phase, frame.position, elapsed) : null;
  const blank = running && !paused && frame.phase === "SHOW_NUMBER" && frame.blank;
  const label = !running
    ? "Ready to begin"
    : paused
      ? "Presentation paused"
      : frame.phase === "COUNTDOWN"
        ? "Countdown"
        : tone === "numbers"
          ? "Number display"
          : tone === "writing"
            ? "Answer writing"
            : tone === "reveal"
              ? "Correct answer"
              : tone === "gap"
                ? "Question transition"
                : "Presentation complete";
  const hint = !running
    ? "Gather your class, then start when everyone is ready."
    : paused
      ? "Resume whenever your class is ready to continue."
      : tone === "numbers"
        ? "Watch each number. Keep the running total in mind."
        : tone === "writing"
          ? "Write your total before the answer window closes."
          : tone === "reveal"
            ? "Compare the correct total with your answer."
            : tone === "gap"
              ? hasNextQuestion
                ? "A short pause before the next sequence."
                : "Bringing this presentation to a close."
              : tone === "complete"
                ? "Well done. Review the answers or replay at your own pace."
                : "Eyes on the centre. Your first sequence is about to begin.";
  return (
    <div ref={container} className="flash-player space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flash-eyebrow">
            Classroom presentation · no student score
          </p>
          <h2 className="text-xl font-semibold">{set.name}</h2>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              if (sound) {
                audio.current?.stop();
                setSound(false);
                return;
              }
              audio.current ??= createFlashAudio();
              const activated = await audio.current.activate();
              setSound(activated);
              setNotice(activated ? "" : "Sound is unavailable in this browser.");
            }}
            aria-pressed={sound}
            disabled={!permitted}
          >
            {sound ? "Sound on" : "Sound off"}
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await container.current?.requestFullscreen();
              } catch {
                setNotice("Fullscreen is unavailable on this browser.");
              }
            }}
          >
            Fullscreen
          </Button>
        </div>
      </div>
      <FlashStage
        tone={tone}
        label={label}
        hint={hint}
        paused={paused}
        ariaLabel="Flash presentation"
        readyQuestion={cue?.question}
        progress={
          <>
            Question {frame.position + 1} / {set.questions.length}
            {running &&
              frame.phase === "SHOW_NUMBER" &&
              ` · Number ${frame.numberIndex + 1} / ${question.terms.length}`}
          </>
        }
        timer={
          running && !paused && frame.phase !== "COMPLETED" ? (
            <>{(frame.remaining / 1000).toFixed(1)}s remaining</>
          ) : undefined
        }
      >
        <div
          key={`${frame.position}:${frame.phase}:${frame.numberIndex}`}
          className={`flash-number ${running && !paused && (frame.phase === "SHOW_NUMBER" || frame.phase === "COUNTDOWN") ? "" : "flash-stage-message"}`}
          aria-hidden={blank || undefined}
          data-number-gap={blank || undefined}
        >
          {!running
            ? "Ready?"
            : paused
              ? "Paused"
              : frame.phase === "COUNTDOWN"
                ? Math.ceil(frame.remaining / 1000)
                : frame.phase === "SHOW_NUMBER"
                  ? blank ? "\u00a0" : `${question.terms[frame.numberIndex] >= 0 ? "+" : ""}${question.terms[frame.numberIndex]}`
                  : frame.phase === "ANSWER_PHASE"
                    ? "Write your answer"
                    : frame.phase === "QUESTION_GAP"
                      ? set.answerMode === "EACH"
                        ? `Answer: ${calculateFlashAnswer(question.terms)}`
                        : hasNextQuestion
                          ? "Next question…"
                          : "Finishing…"
                      : "Complete"}
        </div>
      </FlashStage>
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button onClick={start}>
          {running ? "Replay" : "Start presentation"}
        </Button>
        {running && frame.phase !== "COMPLETED" && (
          <Button variant="outline" onClick={pause}>
            {paused ? "Resume" : "Pause"}
          </Button>
        )}
        {running && frame.phase === "COMPLETED" && (
          <Button
            variant="outline"
            onClick={() => setShowAnswers(!showAnswers)}
          >
            {showAnswers ? "Hide" : "Show"} final answers
          </Button>
        )}
        {onExit ? (
          <Button variant="outline" onClick={onExit}>
            Exit preview
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href={exitHref!}>Exit presentation</Link>
          </Button>
        )}
      </div>
      {running &&
        frame.phase === "COMPLETED" &&
        (showAnswers || set.answerMode === "END") && (
          <ol
            className="flash-panel flash-phase-surface flash-answer-list space-y-2"
            data-flash-phase="reveal"
            aria-label="Final answers"
          >
            {set.questions.map((q, i) => (
              <li key={i}>
                {i + 1}. <strong>{calculateFlashAnswer(q.terms)}</strong>
              </li>
            ))}
          </ol>
        )}
    </div>
  );
}
