"use client";

import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

export default function StudentError({ error, unstable_retry }: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <main className="sv-route-error" aria-labelledby="student-error-title">
      <CircleAlert size={26} aria-hidden="true" />
      <h1 id="student-error-title">This page couldn’t load</h1>
      <p>Check your connection and try again.</p>
      {error.digest && <p className="sv-error-reference">Reference {error.digest}</p>}
      <div>
        <Button type="button" disabled={pending} onClick={() => startTransition(unstable_retry)}>
          {pending ? "Retrying…" : "Try again"}
        </Button>
        <Button variant="outline" asChild><Link href="/student">Go to home</Link></Button>
      </div>
    </main>
  );
}
