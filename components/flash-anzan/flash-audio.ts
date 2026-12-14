import { FLASH_READY_LEAD_MS, type flashReadyCue } from "@/lib/flash-anzan";

const alertDurationMs = 200;

/** Audio is activated only by an explicit user gesture. */
export function createFlashAudio() {
  let context: AudioContext | undefined;
  let alert: OscillatorNode | undefined;

  function stopAlert() {
    alert?.stop();
    alert = undefined;
  }

  return {
    ready() {
      return context?.state === "running";
    },
    async activate() {
      try {
        context ??= new AudioContext();
        await context.resume();
        return context.state === "running";
      } catch {
        return false;
      }
    },
    playAlert() {
      if (!context || context.state !== "running") return;
      stopAlert();
      const start = context.currentTime;
      const end = start + alertDurationMs / 1000;
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.frequency.setValueAtTime(660, start);
      oscillator.frequency.setValueAtTime(990, start + 0.09);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.09);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, end);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.onended = () => {
        if (alert === oscillator) alert = undefined;
        oscillator.disconnect();
        gain.disconnect();
      };
      alert = oscillator;
      oscillator.start(start);
      oscillator.stop(end);
    },
    stopAlert,
    close() {
      stopAlert();
      void context?.close().catch(() => {});
      context = undefined;
    },
  };
}

/** Allow enough time for the full alert to finish before any number appears. */
export function updateFlashReadyAlert(
  audio: ReturnType<typeof createFlashAudio> | null,
  alerted: Set<number>,
  enabled: boolean,
  cue: ReturnType<typeof flashReadyCue>,
  frameTime: number,
) {
  if (!cue || !enabled) {
    audio?.stopAlert();
    return;
  }
  const remainingMs = cue.remainingMs - Math.max(0, performance.now() - frameTime);
  if (remainingMs > FLASH_READY_LEAD_MS || remainingMs < alertDurationMs + 50 || alerted.has(cue.question)) return;
  alerted.add(cue.question);
  audio?.playAlert();
}

// Preserve the browser's audio activation between Start and student playback.
let studentAudio: ReturnType<typeof createFlashAudio> | undefined;
export function studentFlashAudio() {
  return (studentAudio ??= createFlashAudio());
}
