"use client";

import { useFormStatus } from "react-dom";
import { ClipboardCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StartExamButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>
      {pending ? (
        <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
      ) : (
        <ClipboardCheck aria-hidden="true" />
      )}
      {pending ? "Opening exam…" : "Start exam"}
    </Button>
  );
}
