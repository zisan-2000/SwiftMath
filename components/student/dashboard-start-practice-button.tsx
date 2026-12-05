"use client";

import { useFormStatus } from "react-dom";
import { LoaderCircle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DashboardStartPracticeButton() {
  const { pending } = useFormStatus();
  const Icon = pending ? LoaderCircle : Play;
  return (
    <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
      <Icon aria-hidden="true" className={pending ? "motion-safe:animate-spin" : undefined} />
      {pending ? "Opening practice…" : "Start practice"}
    </Button>
  );
}
