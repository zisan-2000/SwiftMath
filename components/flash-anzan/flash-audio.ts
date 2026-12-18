import { FLASH_READY_LEAD_MS, flashNumberGapMs, flashReadyCue, type flashWindowFrame, type flashWindows } from "@/lib/flash-anzan";
import type { SoundEvent, SoundMix, Tone } from "@/lib/flash-sound";

const melodies: Record<Tone["type"], number[]> = {
  Tick: [1], Pop: [1], Chime: [1], Rise: [1, 1.5],
  Welcome: [1, 1.25, 1.5], Celebrate: [1, 1.25, 1.5, 2], Reward: [1, 1.5, 2, 1.5, 2],
};

export function createFlashAudio() {
  let context: AudioContext | undefined;
  let active: { node: OscillatorNode; gain: GainNode; end: number } | undefined;

  function stop() {
    const current = active;
    active = undefined;
    if (!current) return;
    try {
      current.node.stop();
    } catch {
      // A suspended or closed context can already have released the node.
    }
    try {
      current.node.disconnect();
      current.gain.disconnect();
    } catch {
      // Teardown can race with the browser closing the audio context.
    }
  }

  function play(tone: Tone & { volume: number }, scale: number, limitMs = Infinity) {
    const duration = Math.min(tone.duration, limitMs) / 1000;
    if (!context || context.state !== "running" || duration < 0.015 || !tone.volume || !scale) return;
    try {
      stop();
      const start = context.currentTime;
      const end = start + duration;
      const node = context.createOscillator();
      const gain = context.createGain();
      active = { node, gain, end };
      const amplitude = 0.225 * tone.volume / 100 * scale / 100;
      const pitches = melodies[tone.type];
      node.type = tone.type === "Tick" ? "triangle" : "sine";
      pitches.forEach((ratio, index) => {
        // Preserve the original Ready chime's pitch change at 90 ms of a 200 ms cue.
        const rise = tone.type === "Rise";
        const at = start + duration * (rise ? index * 0.45 : index / pitches.length);
        const length = rise ? duration * (index === 0 ? 0.45 : 0.55) : duration / pitches.length;
        node.frequency.setValueAtTime(tone.frequency * ratio, at);
        if (tone.type === "Pop") node.frequency.exponentialRampToValueAtTime(tone.frequency * 0.72, end);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(amplitude, at + Math.min(0.015, length * 0.18));
        // At very low personal volume a fixed decay target can exceed the peak.
        gain.gain.exponentialRampToValueAtTime(Math.min(0.001, amplitude * 0.1), at + length * 0.96);
        gain.gain.linearRampToValueAtTime(0, at + length);
      });
      node.connect(gain);
      gain.connect(context.destination);
      node.onended = () => {
        if (active?.node === node) active = undefined;
        node.disconnect();
        gain.disconnect();
      };
      node.start(start);
      node.stop(end);
    } catch {
      stop();
    }
  }

  return {
    ready: () => context?.state === "running",
    async activate() {
      try {
        const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return false;
        if (!context || context.state === "closed") {
          const created = new Audio();
          context = created;
          created.onstatechange = () => {
            if (context === created && created.state !== "running") stop();
          };
        }
        await context.resume();
        return context?.state === "running";
      } catch {
        return false;
      }
    },
    play,
    stop,
    playing: () => !!active && !!context && active.end > context.currentTime,
    close() {
      stop();
      if (context) context.onstatechange = null;
      void context?.close().catch(() => {});
      context = undefined;
    },
  };
}
export type FlashAudio = ReturnType<typeof createFlashAudio>;
let studentAudio: FlashAudio | undefined;
export function studentFlashAudio() {
  return (studentAudio ??= createFlashAudio());
}

type PlaybackFrame = ReturnType<typeof flashWindowFrame>;
type Windows = ReturnType<typeof flashWindows>;
type Result = { status: string; qualified: boolean };

// One controller per mounted playback. A new run starts a fresh set of event identities.
export function createSoundController() {
  const heard = new Set<string>();
  let lastPhase = "";
  let lastNumber = "";
  let lastAnswer = -1;

  function playOnce(audio: FlashAudio, mix: SoundMix, volume: number, event: SoundEvent, id: string, limitMs?: number) {
    const key = event + ":" + id;
    if (heard.has(key)) return;
    heard.add(key);
    if (mix[event].enabled && volume > 0) audio.play(mix[event], volume, limitMs);
  }

  return {
    frame(audio: FlashAudio, mix: SoundMix, volume: number, windows: Windows, frame: PlaybackFrame,
      elapsed: number, displayed: boolean, feedback?: boolean) {
      const { phase, position, numberIndex } = frame;
      const id = String(position);
      const w = windows[position];
      if (!w) return;
      if (phase !== lastPhase) {
        audio.stop();
        lastPhase = phase;
      }
      if (phase === "SHOW_NUMBER") {
        const number = position + ":" + numberIndex;
        if (frame.blank || !displayed) {
          audio.stop();
          return;
        }
        if (lastNumber === number) return;
        lastNumber = number;
        const age = elapsed - w.start - numberIndex * w.numberIntervalMs;
        const gap = w.start + (numberIndex + 1) * w.numberIntervalMs < w.answerStart
          ? flashNumberGapMs(w.numberIntervalMs) : 0;
        const budget = Math.min(w.numberIntervalMs * 0.3, w.numberIntervalMs - age - gap - 8);
        if (budget >= 15) playOnce(audio, mix, volume, "number", number, budget);
        return;
      }
      if (phase === "COUNTDOWN") {
        const remaining = w.start - elapsed;
        const count = Math.ceil(remaining / 1000);
        if (elapsed < 500 && audio.ready()) playOnce(audio, mix, volume, "start", id);
        // The welcome melody owns the first beat when enabled.
        if (count > 0 && count * 1000 - remaining < 100 && !(count === 3 && mix.start.enabled))
          playOnce(audio, mix, volume, "countdown", String(count));
      }
      if (phase === "ANSWER_PHASE" && lastAnswer !== position) {
        lastAnswer = position;
        if (elapsed - w.answerStart < 150) playOnce(audio, mix, volume, "answer", id);
      }
      const cue = flashReadyCue(windows, phase, position, elapsed);
      if (cue && cue.remainingMs <= FLASH_READY_LEAD_MS && cue.remainingMs >= mix.ready.duration + 50) {
        if (volume > 0) playOnce(audio, mix, volume, "ready", String(cue.question));
        return;
      }
      if (feedback !== undefined && !audio.playing() && (phase === "ANSWER_PHASE" || phase === "QUESTION_GAP")) {
        const event = feedback ? "correct" : "incorrect";
        const deadline = windows[position + 1] ? w.end - FLASH_READY_LEAD_MS : w.end;
        if (elapsed + mix[event].duration < deadline) playOnce(audio, mix, volume, event, id);
      }
    },
    submitted(audio: FlashAudio, mix: SoundMix, volume: number, position: number) {
      playOnce(audio, mix, volume, "submit", String(position));
    },
    finish(audio: FlashAudio, mix: SoundMix, volume: number, result: Result) {
      if (result.status !== "COMPLETED") return;
      const event = result.qualified && mix.achievement.enabled ? "achievement" : "complete";
      playOnce(audio, mix, volume, event, "result");
    },
  };
}

// Only a live, server-confirmed transition may sound on the saved result route.
let resultCue: { id: string; mix: SoundMix; volume: number; at: number } | undefined;
export function prepareResultCue(id: string, mix: SoundMix, volume: number) {
  resultCue = { id, mix, volume, at: performance.now() };
}
export function takeResultCue(id: string) {
  const cue = resultCue;
  resultCue = undefined;
  return cue?.id === id && performance.now() - cue.at < 2500 ? cue : undefined;
}
