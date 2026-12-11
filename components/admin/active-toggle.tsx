"use client";

import { useActionState, useState } from "react";
import { setUserActiveAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormMessage } from "@/components/ui/form-message";

export function ActiveToggle({ userId, targetRole, isActive }: {
  userId: string;
  targetRole: "TEACHER" | "STUDENT";
  isActive: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async () => {
    const result = await setUserActiveAction(userId, targetRole, !isActive);
    if (result.ok) setOpen(false);
    return result;
  }, {});
  const label = isActive ? "Disable account" : "Enable account";

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!pending) setOpen(nextOpen); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11">{label}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label}?</DialogTitle>
          <DialogDescription>
            {isActive ? "This signs the user out and blocks sign-in until the account is enabled again." : "This restores access under the account’s current permissions."}
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-3">
          {state.error && <FormMessage variant="error">{state.error}</FormMessage>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>Cancel</Button>
            </DialogClose>
            <Button type="submit" disabled={pending} variant={isActive ? "destructive" : "default"}>
              {pending ? "Saving…" : label}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
      <span className="sr-only" role="status">
        {state.ok ? (isActive ? "Account enabled" : "Account disabled") : ""}
      </span>
    </Dialog>
  );
}
