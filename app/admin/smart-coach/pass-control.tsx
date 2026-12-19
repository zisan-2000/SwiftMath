"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { access } from "./actions";

export function PassControl({
  students,
}: {
  students: { id: string; name: string; email: string }[];
}) {
  const [answer, action, busy] = useActionState(access, "");
  return (
    <form className="grid gap-4" action={action}>
      <p>
        Verify the guardian’s identity and relationship using institute records
        before issuing a code. Give it privately to that adult. A new code
        cancels earlier access.
      </p>
      <label>
        Student
        <select
          name="student"
          required
          className="block w-full rounded-lg border bg-background p-2"
        >
          <option value="">Choose a student</option>
          {students.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {a.email}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input type="checkbox" name="verified" /> I verified this guardian and
        student.
      </label>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} type="submit" name="action" value="issue">
          Issue code
        </Button>
        <Button
          disabled={busy}
          type="submit"
          variant="outline"
          name="action"
          value="revoke"
        >
          Revoke access
        </Button>
      </div>
      <div role="status">
        {busy ? (
          "Updating…"
        ) : answer === "revoked" ? (
          "Access revoked."
        ) : answer === "verify" ? (
          "Confirm verification first."
        ) : answer === "error" ? (
          "Check the student and policy."
        ) : answer ? (
          <p>
            Enter at /guardian within 15 minutes. Read-only access lasts 24
            hours.
            <code className="block break-all rounded bg-muted p-3">
              {answer}
            </code>
          </p>
        ) : null}
      </div>
    </form>
  );
}
