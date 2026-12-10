import type { ReactNode } from "react";
import Link from "next/link";
import { Bell, ChevronRight, LockKeyhole, Paintbrush, Smartphone, UserRound, type LucideIcon } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import type { NotificationPreferenceView } from "@/lib/notifications";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { GetAppPanel } from "@/components/account/get-app-panel";
import { NotificationPreferencesPanel } from "@/components/account/notification-preferences-panel";
import { NotificationSoundPanel } from "@/components/account/notification-sound-panel";
import { PushNotificationPanel } from "@/components/account/push-notification-panel";
import { StudentAppearance, StudentSignOut } from "./student-account-controls";
import "./personal.css";

function SettingsGroup({ id, title, Icon, children }: { id: string; title: string; Icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="v6-settings-group" id={id} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}><Icon aria-hidden="true" /> {title}</h2>
      {children}
    </section>
  );
}

export function StudentAccount({ name, email, instituteName, preferences }: {
  name: string; email: string; instituteName?: string; preferences: NotificationPreferenceView[];
}) {
  return (
    <div className="student-v6 v6-personal v6-account">
      <section className="v6-profile" aria-label="Student profile">
        <span className="v6-icon-tile"><UserRound aria-hidden="true" /></span>
        <div><h2>{name}</h2><p>{instituteName ? `Student · ${instituteName}` : "Student"}</p><p>{email}</p></div>
      </section>
      <div className="v6-account-grid">
        <SettingsGroup id="student-appearance" title="Appearance" Icon={Paintbrush}><StudentAppearance /></SettingsGroup>
        <SettingsGroup id="student-security" title="Security" Icon={LockKeyhole}>
          <details className="v6-settings-disclosure">
            <summary>Change password</summary>
            <div><ChangePasswordForm student /></div>
          </details>
        </SettingsGroup>
        <SettingsGroup id="student-alerts" title="Notifications" Icon={Bell}>
          <div className="v6-account-panel"><NotificationSoundPanel student /></div>
          <div id="browser-push" className="v6-account-panel"><PushNotificationPanel /></div>
          {preferences.length > 0 && <details className="v6-settings-disclosure">
            <summary>In-app notification preferences</summary>
            <div><NotificationPreferencesPanel preferences={preferences} student /></div>
          </details>}
          <Link className="v6-settings-link" href="/student/notifications">Open inbox <ChevronRight aria-hidden="true" /></Link>
        </SettingsGroup>
        <SettingsGroup id="student-app" title="Mobile app" Icon={Smartphone}>
          <div className="v6-account-panel"><GetAppPanel appName={instituteName ?? APP_NAME} /></div>
        </SettingsGroup>
      </div>
      <StudentSignOut />
    </div>
  );
}
