import { useEffect, useRef, useState } from "react";
import { createFlashAudio } from "@/components/flash-anzan/flash-audio";

export function useCoachAudio(scope: string, voice: boolean) {
  const [audio] = useState(() => createFlashAudio());
  const [level, setLevel] = useState(45);
  const [missing, setMissing] = useState(false);
  const previous = useRef(45);
  const generation = useRef(0);
  const key = "coach-audio-" + scope;
  function stop() {
    generation.current++;
    audio.stop();
    try {
      window.speechSynthesis?.cancel();
    } catch {}
  }
  useEffect(() => {
    try {
      const before = Number(localStorage.getItem(key + "-last"));
      if (before > 0 && before <= 100) previous.current = before;
      const saved = localStorage.getItem(key);
      if (saved !== null && Number(saved) >= 0 && Number(saved) <= 100)
        queueMicrotask(() => setLevel(Number(saved)));
    } catch {}
    function interrupt() {
      generation.current++;
      audio.stop();
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    }
    document.addEventListener("visibilitychange", interrupt);
    window.addEventListener("pagehide", interrupt);
    return () => {
      document.removeEventListener("visibilitychange", interrupt);
      window.removeEventListener("pagehide", interrupt);
      interrupt();
      audio.close();
    };
  }, [audio, key]);
  function volume(n: number) {
    stop();
    if (n > 0) previous.current = n;
    else if (level) previous.current = level;
    setLevel(n);
    try {
      localStorage.setItem(key, String(n));
      localStorage.setItem(key + "-last", String(previous.current));
    } catch {}
  }
  function speak(text: string) {
    if (!voice || !level || document.hidden) return;
    stop();
    try {
      const synth = window.speechSynthesis;
      const local = synth
        .getVoices()
        .find((v) => v.localService && /^bn[-_]|^bn$/i.test(v.lang));
      if (!local) {
        setMissing(true);
        return;
      }
      const line = new SpeechSynthesisUtterance(
        text
          .replaceAll("+", " যোগ ")
          .replaceAll("−", " বিয়োগ ")
          .replace("= ?", "সমান কত?"),
      );
      const ticket = generation.current;
      line.lang = local.lang;
      line.voice = local;
      line.rate = 0.9;
      line.volume = level / 100;
      line.onerror = (e) => {
        if (
          ticket === generation.current &&
          !["interrupted", "canceled"].includes(e.error)
        )
          setMissing(true);
      };
      setMissing(false);
      synth.speak(line);
    } catch {
      setMissing(true);
    }
  }
  function cue(
    event: "move" | "start" | "next" | "correct" | "complete" | "milestone",
  ) {
    if (!level || document.hidden) return;
    if (!audio.ready()) {
      const ticket = generation.current;
      void audio.activate().then((ok) => {
        if (ok && ticket === generation.current && audio.ready()) cue(event);
      });
      return;
    }
    const type = (
      {
        move: "Pop",
        start: "Welcome",
        next: "Tick",
        correct: "Rise",
        complete: "Celebrate",
        milestone: "Celebrate",
      } as const
    )[event];
    audio.play(
      {
        type,
        volume: 26,
        frequency: event === "move" ? 480 : event === "milestone" ? 720 : 610,
        duration: {
          move: 48,
          start: 240,
          next: 95,
          correct: 190,
          complete: 380,
          milestone: 580,
        }[event],
      },
      level,
    );
  }
  async function start() {
    const ticket = generation.current;
    if (level && (await audio.activate()) && ticket === generation.current)
      cue("start");
  }
  function toggle() {
    if (!level) void audio.activate();
    volume(level ? 0 : previous.current);
  }
  return { volume, level, cue, stop, speak, missing, start, toggle };
}
