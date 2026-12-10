"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { markAllNotificationsReadAction } from "@/app/notifications/actions";
import { Button } from "@/components/ui/button";

/** Mark every unread notification read. */
export function MarkAllReadButton({
  disabled,
  student = false,
}: {
  disabled?: boolean;
  student?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      try {
        await markAllNotificationsReadAction();
        if (student) toast.success("All notifications marked as read");
        router.refresh();
      } catch {
        toast.error("Couldn’t update notifications. Try again.");
      }
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || pending}
      onClick={handleClick}
    >
      {pending ? "Marking…" : "Mark all read"}
    </Button>
  );
}
