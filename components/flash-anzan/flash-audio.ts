/** One short, quiet beep. Audio is activated only by an explicit user gesture. */
export function createFlashAudio() {
  let context: AudioContext | undefined;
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
    beep() {
      if (!context || context.state !== "running") return;
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.frequency.value = 740;
      gain.gain.setValueAtTime(0.06, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.1);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    },
    close() {
      void context?.close().catch(() => {});
      context = undefined;
    },
  };
}

// Shared across the client-side Start → Player navigation, preserving the
// browser's user-gesture audio activation. Never used in server rendering.
let studentAudio: ReturnType<typeof createFlashAudio> | undefined;
export function studentFlashAudio() {
  return (studentAudio ??= createFlashAudio());
}
