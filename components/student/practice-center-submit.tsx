"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, LoaderCircle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

const modeLabels = {
  standard: "Start practice",
  challenge: "Start challenge",
  review: "Review without timer",
};

export function PracticeCenterSubmit({ mode, retry = false }: { mode: keyof typeof modeLabels; retry?: boolean }) {
  const { pending, data } = useFormStatus();
  const opening = pending && data?.get("mode") === mode;
  const label = opening ? "Opening session…" : retry ? "Try again" : modeLabels[mode];
  const Icon = opening ? LoaderCircle : mode === "standard" ? Play : ArrowRight;

  return (
    <>
      <Button
        type="submit"
        name="mode"
        value={mode}
        variant={mode === "standard" ? "default" : "outline"}
        className="atelier-training-button"
        data-primary={mode === "standard"}
        disabled={pending}
        aria-busy={opening}
      >
        <Icon aria-hidden="true" className={opening ? "motion-safe:animate-spin" : undefined} />
        {label}
      </Button>
      <span role="status" className="sr-only">{opening ? "Opening your practice session." : ""}</span>
    </>
  );
}
