"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

import { formatElapsedTime } from "@/lib/homework-presentation";

export function HomeworkDeadline({ remainingMs }: { remainingMs: number }) {
  const [remaining, setRemaining] = useState(remainingMs);
  useEffect(() => {
    const mountedAt = performance.now();
    const update = () => setRemaining(remainingMs - (performance.now() - mountedAt));
    const interval = window.setInterval(update, 1000);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pageshow", update);
    };
  }, [remainingMs]);
  const minutes = Math.ceil(Math.max(0, remaining) / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const remainder = minutes % 60;
  return (
    <span className="hw-deadline-clock" data-urgent={remaining < 21600000 || undefined}>
      {remaining <= 0 ? "Due time passed" : remaining < 60000 ? "Less than a minute left"
        : `${days ? `${days}d ` : ""}${hours ? `${hours}h ` : ""}${remainder ? `${remainder}m ` : ""}left`}
    </span>
  );
}

export function HomeworkLiveTimer({
  startedAt,
  initialElapsedSeconds,
  timeLimitMinutes,
}: {
  startedAt: string;
  initialElapsedSeconds: number;
  timeLimitMinutes?: number;
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);

  useEffect(() => {
    const mountedAt = performance.now();
    const update = () => {
      const secondsSinceHydration = Math.floor((performance.now() - mountedAt) / 1_000);
      setElapsedSeconds(initialElapsedSeconds + secondsSinceHydration);
    };
    const interval = window.setInterval(update, 1_000);
    return () => window.clearInterval(interval);
  }, [initialElapsedSeconds, startedAt]);

  const timeLeft = timeLimitMinutes === undefined ? null : timeLimitMinutes * 60 - elapsedSeconds;
  return (
    <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
      <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Clock3 className="h-4 w-4" aria-hidden="true" />
        Elapsed Time
      </p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums" aria-live="off">
        {formatElapsedTime(elapsedSeconds)}
      </p>
      {timeLeft !== null && (
        <p className="mt-1 text-sm font-medium" aria-live="off">
          {formatElapsedTime(Math.abs(timeLeft))} {timeLeft < 0 ? "over the time limit" : "left within the time limit"}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        Final completion time is calculated from server timestamps.
      </p>
    </div>
  );
}
