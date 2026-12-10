import type { Role } from "@/lib/generated/prisma/enums";
import { roleHasNotificationInbox } from "@/lib/notifications";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/nav/user-menu";
import { NotificationBellMenu } from "@/components/nav/notification-bell-menu";

interface HeaderActionsProps {
  user: {
    id: string;
    name: string;
    role: Role;
    instituteId: string;
  };
  compactAccount?: boolean;
}

/** Sticky header controls: notifications (inbox roles), theme, account menu. */
export function HeaderActions({ user, compactAccount }: HeaderActionsProps) {
  const showBell = roleHasNotificationInbox(user.role);

  return (
    <div className="ml-auto flex items-center gap-2">
      {showBell && <NotificationBellMenu role={user.role} />}
      <ThemeToggle />
      <UserMenu user={user} compact={compactAccount} />
    </div>
  );
}
