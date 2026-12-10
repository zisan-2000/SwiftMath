"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";

import {
  changePasswordAction,
  type ChangePasswordState,
} from "@/app/account/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { FormMessage } from "@/components/ui/form-message";

/** Lets the signed-in user change their own password (verifies the current one). */
export function ChangePasswordForm({ student = false }: { student?: boolean } = {}) {
  const [state, formAction, pending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePasswordAction, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      if (!student) toast.success("Password updated");
    }
  }, [state, student]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="currentPassword">Current password</Label>
        <PasswordInput
          id="currentPassword"
          name="currentPassword"
          autoComplete="current-password"
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="newPassword">New password</Label>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          minLength={8}
          aria-describedby={student ? "new-password-rule" : undefined}
          required
        />
        {student && <p id="new-password-rule" className="text-sm text-muted-foreground">Use at least 8 characters and a different password from your current one.</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </div>

      {state.error && <FormMessage variant="error">{state.error}</FormMessage>}
      {student && state.ok && <p className="v6-success-line" role="status">Password updated.</p>}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
