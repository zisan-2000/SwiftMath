"use client";

import { useActionState, useId, useState } from "react";
import { toast } from "sonner";
import type { AcademicLevelFormState } from "@/app/admin/academic-levels/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/ui/form-message";

export function AcademicLevelEditor({ action, level, nextOrder }: {
  action: (previous: AcademicLevelFormState, data: FormData) => Promise<AcademicLevelFormState>;
  level?: { name: string; orderIndex: number; isActive: boolean };
  nextOrder?: number;
}) {
  const id = useId();
  const [name, setName] = useState(level?.name ?? "");
  const [order, setOrder] = useState<string | null>(null);
  const [active, setActive] = useState(level?.isActive ?? true);
  const [state, performSave, pending] = useActionState(async (previous: AcademicLevelFormState, data: FormData) => {
    const result = await action(previous, data);
    if (result.ok) {
      if (!level) {
        setName("");
        setOrder(null);
      }
      toast.success(level ? "Academic Level saved." : "Academic Level created.");
    }
    return result;
  }, {});
  return (
    <form action={performSave} className="space-y-3">
      <fieldset disabled={pending} className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[2_1_12rem] space-y-1.5">
          <Label htmlFor={id + "-name"}>Name</Label>
          <Input id={id + "-name"} name="name" value={name} onChange={(event) => setName(event.target.value)} className="h-11 text-base" required />
        </div>
        <div className="max-w-40 flex-1 space-y-1.5">
          <Label htmlFor={id + "-order"}>Display order</Label>
          <Input id={id + "-order"} name="orderIndex" type="number" min={1} value={order ?? level?.orderIndex ?? nextOrder ?? 1}
            onChange={(event) => setOrder(event.target.value)} className="h-11 text-base" required />
        </div>
        {level && <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" checked={active} onChange={(event) => setActive(event.target.checked)} className="size-4" /> Active
        </label>}
        <Button type="submit" className="min-h-11">{pending ? "Saving…" : level ? "Save changes" : "Add Academic Level"}</Button>
      </fieldset>
      {state.error && <FormMessage variant="error" className="text-foreground">{state.error}</FormMessage>}
    </form>
  );
}
