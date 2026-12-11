"use client";

import { useActionState, useState } from "react";
import { assignAdminAcademicLevelAction } from "@/app/admin/students/[studentId]/actions";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Label } from "@/components/ui/label";

export function AdminAcademicLevelForm({ studentId, level, levels }: {
  studentId: string;
  level: { id: string; name: string } | null;
  levels: { id: string; name: string; orderIndex: number }[];
}) {
  const [selection, setSelection] = useState(level?.id ?? "");
  const [state, action, pending] = useActionState(assignAdminAcademicLevelAction.bind(null, studentId), {});
  const inactive = level !== null && !levels.some((item) => item.id === level.id);
  return (
    <form action={action} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="academicLevelId">Academic Level</Label>
        <select id="academicLevelId" name="academicLevelId" value={selection} onChange={(event) => setSelection(event.target.value)} disabled={pending} className="h-11 w-full rounded-md border border-input bg-background px-3 text-base">
          <option value="">Unassigned</option>
          {inactive && <option value={level.id} disabled>{level.name} (inactive)</option>}
          {levels.map((item) => <option key={item.id} value={item.id}>{item.orderIndex}. {item.name}</option>)}
        </select>
      </div>
      <Button type="submit" variant="outline" disabled={pending || (inactive && selection === level.id)} className="min-h-11">
        {pending ? "Saving…" : "Save Academic Level"}
      </Button>
      {state.error && <FormMessage variant="error">{state.error}</FormMessage>}
      {state.ok && !pending && <p className="text-sm text-muted-foreground" role="status">Academic Level saved.</p>}
    </form>
  );
}
