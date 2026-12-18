import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/nav/brand";
import { HeaderActions } from "@/components/nav/header-actions";
import { StudentConnectionStatus } from "@/components/student/v5/student-connection-status";
import { TeacherDock, TeacherSectionSwitch, TeacherSidebar, type TeacherNavigationAccess } from "./navigation";

export function TeacherAppShell({
  user, instituteName, instituteLogoUrl, title, subtitle, actions, subNav, backHref, backLabel,
  access, wide, children,
}: {
  user: { id: string; name: string; role: "TEACHER"; instituteId: string };
  instituteName: string;
  instituteLogoUrl?: string | null;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  subNav?: ReactNode;
  backHref?: string;
  backLabel?: string;
  access: TeacherNavigationAccess;
  wide: boolean;
  children: ReactNode;
}) {
  return (
    <div className="tv7 tv7-shell" data-workspace="teacher">
      <a className="sr-only focus:not-sr-only tv7-skip" href="#main-content">Skip to main content</a>
      <aside className="tv7-sidebar">
        <Brand instituteName={instituteName} role="TEACHER" logoUrl={instituteLogoUrl} />
        <TeacherSidebar access={access} />
      </aside>
      <div className="tv7-shell-body">
        <header className="workspace-topbar tv7-topbar">
          {backHref && <Link className="tv7-top-back" href={backHref} aria-label={backLabel ?? "Back"}><ArrowLeft aria-hidden="true" /></Link>}
          <Brand className="tv7-top-brand" instituteName={instituteName} role="TEACHER" logoUrl={instituteLogoUrl} />
          <HeaderActions user={user} compactAccount />
        </header>
        <div id="app-update-notice" className="print:hidden" />
        <StudentConnectionStatus />
        <main id="main-content" className="tv7-main" data-wide={wide || undefined} tabIndex={-1}>
          <div className="tv7-page-head" data-actions={actions ? "" : undefined}>
            <div>
              {backHref && <Link className="tv7-desktop-back" href={backHref}><ArrowLeft aria-hidden="true" />{backLabel ?? "Back"}</Link>}
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="tv7-page-actions">{actions}</div>}
          </div>
          {!backHref && <TeacherSectionSwitch access={access} />}
          {subNav}
          {children}
        </main>
      </div>
      <TeacherDock access={access} />
    </div>
  );
}
