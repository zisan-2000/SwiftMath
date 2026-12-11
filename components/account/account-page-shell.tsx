import type { ReactNode } from "react";

import { Role } from "@/lib/generated/prisma/enums";
import { AppShell } from "@/components/app-shell";
import { StudentPageShell } from "@/components/student/student-page-shell";
import type { InstituteBranding } from "@/server/institute-branding";

interface AccountPageShellProps {
  user: { id: string; name: string; role: Role; instituteId: string };
  institute: InstituteBranding | null;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

/** AppShell wrapper for `/account` — Platform chrome for Super Admin. */
export function AccountPageShell({
  user,
  institute,
  title = "Account",
  subtitle = "Manage your sign-in details and notification preferences.",
  actions,
  children,
}: AccountPageShellProps) {
  if (user.role === Role.STUDENT) {
    return (
      <div className="student-portal" data-student-v5>
        <StudentPageShell
          user={user}
          institute={institute}
          title={title}
          subtitle={subtitle}
          actions={actions}
        >
          {children}
        </StudentPageShell>
      </div>
    );
  }
  const isSuper = user.role === Role.SUPER_ADMIN;

  return (
    <AppShell
      user={user}
      teacherPortal={user.role === Role.TEACHER}
      backHref={user.role === Role.TEACHER ? "/teacher" : undefined}
      backLabel={user.role === Role.TEACHER ? "Back to teaching desk" : undefined}
      instituteName={isSuper ? "Platform" : (institute?.name ?? "Institute")}
      instituteLogoUrl={isSuper ? null : institute?.logoUrl}
      title={title}
      subtitle={subtitle}
      actions={actions}
    >
      {children}
    </AppShell>
  );
}
