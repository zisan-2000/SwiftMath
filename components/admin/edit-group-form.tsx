"use client";

import { useActionState, useState } from "react";

import {
  updateGroupAction,
  type EditGroupState,
} from "@/app/admin/groups/[groupId]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormMessage } from "@/components/ui/form-message";

import {
  TeacherAssignmentPicker,
  type TeacherOption,
} from "@/components/admin/teacher-assignment-picker";

/** Form for an admin to rename a group or change its teacher. */
export function EditGroupForm({
  groupId,
  defaultName,
  defaultTeacherIds,
  defaultRevision,
  canAssign = true,
  canManage = true,
  teachers,
}: {
  groupId: string;
  defaultName: string;
  defaultTeacherIds: string[];
  defaultRevision: number;
  canAssign?: boolean;
  canManage?: boolean;
  teachers: TeacherOption[];
}) {
  const [name, setName] = useState(defaultName);
  const [state, formAction, pending] = useActionState<EditGroupState, FormData>(
    updateGroupAction.bind(null, groupId),
    { revision: defaultRevision },
  );

  return (
    <form action={formAction}>
      <fieldset
        disabled={pending}
        className="flex flex-col gap-4"
      >
        <input
          type="hidden"
          name="revision"
          value={state.revision ?? defaultRevision}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="edit-group-name">Group name</Label>
          <Input
            id="edit-group-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            readOnly={!canManage}
            className="h-11 text-base"
            required
          />
        </div>

        <TeacherAssignmentPicker
          teachers={teachers}
          defaultTeacherIds={defaultTeacherIds}
          readOnly={!canAssign || !canManage}
        />

        {state.ok && !pending && <div role="status"><FormMessage variant="success">Group updated</FormMessage></div>}
        {state.error && (
          <>
            <FormMessage variant="error">{state.error}</FormMessage>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.location.reload()}
            >
              Reload latest group
            </Button>
          </>
        )}

        {canManage && <Button type="submit" disabled={pending} className="min-h-11 self-start">
          {pending ? "Saving…" : "Save changes"}
        </Button>}
      </fieldset>
    </form>
  );
}
