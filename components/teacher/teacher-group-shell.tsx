import type { ReactNode } from "react";

import type { Role } from "@/lib/generated/prisma/enums";
import { AppShell } from "@/components/app-shell";
import { TeacherGroupSubNav } from "@/components/teacher/teacher-group-sub-nav";
import type { InstituteBranding } from "@/server/teacher-page";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

interface TeacherGroupShellProps {
  user: { id: string; name: string; role: Role; instituteId: string };
  institute: InstituteBranding | null;
  groupId: string;
  groupName: string;
  /** Override AppShell title (e.g. student name on progress page). */
  title?: string;
  subtitle: string;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  focused?: boolean;
  children: ReactNode;
}

/** AppShell + group tab bar + back link for `/teacher/groups/[groupId]/*`. */
export async function TeacherGroupShell({
  user,
  institute,
  groupId,
  groupName,
  title,
  subtitle,
  actions,
  backHref = "/teacher/groups",
  backLabel = "All groups",
  focused = false,
  children,
}: TeacherGroupShellProps) {
  const analytics = !focused && await can(user, PERMISSIONS.ANALYTICS_VIEW);
  return (
    <AppShell
      teacherPortal
      user={user}
      instituteName={institute?.name ?? "Institute"}
      instituteLogoUrl={institute?.logoUrl}
      title={title ?? groupName}
      subtitle={subtitle}
      actions={actions}
      backHref={backHref}
      backLabel={backLabel}
      subNav={!focused && <TeacherGroupSubNav groupId={groupId} analytics={analytics} />}
    >
      <div className={focused ? undefined : "mt-6"}>{children}</div>
    </AppShell>
  );
}
