"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";

import { setGroupLevelTimeAction } from "@/app/teacher/groups/[groupId]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface GroupLevelTimeRuleRow {
  levelId: string;
  name: string;
  orderIndex: number;
  defaultSeconds: number;
  overrideSeconds: number | null;
  effectiveSeconds: number;
}

function SaveButton({ dirty }: { dirty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending || !dirty}>
      {pending ? "Saving…" : "Save"}
    </Button>
  );
}

function ResetButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" size="sm" disabled={pending}>
      Use default
    </Button>
  );
}

function GroupLevelTimeRow({
  groupId,
  rule,
  mayEdit,
}: {
  groupId: string;
  rule: GroupLevelTimeRuleRow;
  mayEdit: boolean;
}) {
  const inputId = `time-${rule.levelId}`;
  const [saved, setSaved] = useState(rule.overrideSeconds?.toString() ?? "");
  const [draft, setDraft] = useState(saved);
  const dirty = saved !== draft;

  return (
    <li className="tv7-work-row">
      <div>
        <span className="font-medium text-foreground">
          {rule.orderIndex}. {rule.name}
        </span>
      </div>
      <div>
        Institute default: {rule.defaultSeconds}s
      </div>
      <div>
        In use: {rule.effectiveSeconds}s
        {rule.overrideSeconds != null && (
          <span className="ml-2 text-xs text-muted-foreground">(override)</span>
        )}
      </div>
      {mayEdit && <div>
        <form
          action={async (formData) => {
            const result = await setGroupLevelTimeAction(formData);
            if (result.error) {
              toast.error(result.error);
              return;
            }
            const submitted = String(formData.get("timeLimitSeconds") ?? "");
            const nextValue = submitted.trim() ? String(Number(submitted)) : "";
            setSaved(nextValue);
            setDraft(nextValue);
            toast.success("Time limit updated");
          }}
          className="flex flex-wrap items-end gap-2"
        >
          <input type="hidden" name="groupId" value={groupId} />
          <input type="hidden" name="levelId" value={rule.levelId} />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={inputId} className="sr-only">
              Override seconds for {rule.name}
            </Label>
            <Input
              id={inputId}
              name="timeLimitSeconds"
              type="number"
              inputMode="numeric"
              min={1}
              max={3600}
              step={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={`${rule.defaultSeconds}`}
              className="h-9 w-24 tabular-nums"
              aria-label={`Override seconds for ${rule.name}`}
            />
          </div>
          <SaveButton dirty={dirty} />
        </form>
        {dirty && <p role="status">Unsaved time limit</p>}
      </div>}
      {mayEdit && rule.overrideSeconds != null && <div>
          <form
            action={async (formData) => {
              const result = await setGroupLevelTimeAction(formData);
              if (result.error) {
                toast.error(result.error);
                return;
              }
              setSaved("");
              setDraft("");
              toast.success("Using level default");
            }}
          >
            <input type="hidden" name="groupId" value={groupId} />
            <input type="hidden" name="levelId" value={rule.levelId} />
            <input type="hidden" name="useDefault" value="true" />
            <ResetButton />
          </form>
      </div>}
    </li>
  );
}

/** Per-level timed practice overrides for students in this group. */
export function GroupLevelTimeRules({
  groupId,
  rules,
  mayEdit,
}: {
  groupId: string;
  rules: GroupLevelTimeRuleRow[];
  mayEdit: boolean;
}) {
  if (rules.length === 0) return null;

  return (
    <ul className="tv7-ledger">
      {rules.map((rule) => <GroupLevelTimeRow key={`${rule.levelId}:${rule.overrideSeconds}`} groupId={groupId} rule={rule} mayEdit={mayEdit} />)}
    </ul>
  );
}
