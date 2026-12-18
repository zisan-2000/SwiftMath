"use client";

import { useEffect, useRef, useState } from "react";
import type { PersonalSound } from "@/lib/flash-sound";

// Only user edits write. Serialize consecutive saves so a slow response cannot undo a newer mute.
export function useFlashPreference(initial?: PersonalSound) {
  const [preference, setPreference] = useState(initial ?? { muted: false, volume: 100 });
  const [failed, setFailed] = useState(false);
  const pending = useRef<PersonalSound | null>(null);
  const saving = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  async function flush() {
    window.clearTimeout(timer.current);
    if (saving.current) return;
    saving.current = true;
    while (pending.current) {
      const data = pending.current;
      pending.current = null;
      try {
        const response = await fetch("/api/flash-anzan/preferences", {
          method: "PUT", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data), keepalive: true, signal: AbortSignal.timeout?.(5000),
        });
        setFailed(!response.ok);
      } catch {
        setFailed(true);
      }
    }
    saving.current = false;
  }

  function change(next: PersonalSound) {
    setPreference(next);
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, next.muted !== preference.muted ? 0 : 350);
  }
  useEffect(() => {
    function save() { void flush(); }
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, []);
  return { preference, change, failed };
}
