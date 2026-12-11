import Link from "next/link";
import { Activity, ArrowRight, BookOpen, Boxes, GraduationCap, Layers, Users } from "lucide-react";
import type { InstitutePracticeAnalytics } from "@/server/analytics";
import type { AdminOnboardingStep } from "@/lib/admin-onboarding";
import { AdminOnboardingChecklist } from "@/components/admin/onboarding-checklist";
import { ManagementWorkspace } from "./management-workspace";
import { AdminPracticeInsights } from "./admin-practice-insights";
import { DashboardLink, DashboardNotice } from "./dashboard-primitives";
import styles from "./admin-dashboard.module.css";

export interface AdminDashboardProps {
  teachers: number;
  students: number;
  groups: number;
  levels: number;
  academicLevels: number;
  studentsWithoutGroup: number;
  groupsWithoutTeacher: number;
  practice: InstitutePracticeAnalytics | null;
  onboarding: AdminOnboardingStep[] | null;
  activity: { id: string; summary: string; actorName: string; createdAt: string }[] | null;
  canViewReports: boolean;
}

const numbers = new Intl.NumberFormat("en");
const activityTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
});

function CoverageRow({ label, covered, total, href, linkLabel }: {
  label: string;
  covered: number;
  total: number;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className={styles.coverageRow}>
      <div className={styles.coverageHeading}>
        <h3>{label}</h3>
        <span>{numbers.format(covered)} / {numbers.format(total)}</span>
      </div>
      {total > 0 && (
        <meter className={styles.meter} aria-label={label} min={0} max={total} value={covered} />
      )}
      <DashboardLink href={href}>{linkLabel}</DashboardLink>
    </div>
  );
}

export function AdminDashboard({
  teachers,
  students,
  groups,
  levels,
  academicLevels,
  studentsWithoutGroup,
  groupsWithoutTeacher,
  practice,
  onboarding,
  activity,
  canViewReports,
}: AdminDashboardProps) {
  const people = [
    { href: "/admin/students", label: "Students", value: students, Icon: GraduationCap },
    { href: "/admin/teachers", label: "Teachers", value: teachers, Icon: Users },
    { href: "/admin/groups", label: "Groups", value: groups, Icon: Boxes },
  ];
  return (
    <div className={styles.dashboard} data-dashboard="admin">
      <section aria-label="Institute totals">
        <ul className={styles.people}>
          {people.map(({ href, label, value, Icon }) => (
            <li key={href}>
              <Link className={styles.metric} href={href}>
                <Icon aria-hidden="true" className={styles.metricIcon} />
                <span className={styles.metricLabel}>{label}</span>
                <strong>{numbers.format(value)}</strong>
                <ArrowRight aria-hidden="true" className={styles.arrow} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {onboarding && <AdminOnboardingChecklist steps={onboarding} />}

      <div className={styles.analysis}>
        {practice && <AdminPracticeInsights practice={practice} canViewReports={canViewReports} />}
        <section className={styles.panel} aria-labelledby="admin-coverage-heading">
          <h2 id="admin-coverage-heading">Assignment coverage</h2>
          <CoverageRow
            label="Students in groups"
            covered={Math.max(0, students - studentsWithoutGroup)}
            total={students}
            href="/admin/students"
            linkLabel="Manage students"
          />
          <CoverageRow
            label="Groups with a teacher"
            covered={Math.max(0, groups - groupsWithoutTeacher)}
            total={groups}
            href={groupsWithoutTeacher > 0 ? "/admin/groups?assignment=unassigned" : "/admin/groups"}
            linkLabel={groupsWithoutTeacher > 0 ? "View unassigned groups" : "Manage groups"}
          />
          <div className={styles.curriculum} aria-label="Curriculum">
            <Link href="/admin/academic-levels"><BookOpen aria-hidden="true" /><span>Active academic levels</span><strong>{numbers.format(academicLevels)}</strong></Link>
            <Link href="/admin/levels"><Layers aria-hidden="true" /><span>Practice sub-levels</span><strong>{numbers.format(levels)}</strong></Link>
          </div>
        </section>
      </div>

      <div className={styles.operations}>
        <section className={styles.panel} aria-labelledby="admin-workspace-heading">
          <h2 id="admin-workspace-heading">Management tools</h2>
          <ManagementWorkspace canViewReports={canViewReports} />
        </section>

        {activity && (
          <section className={styles.panel} aria-labelledby="admin-activity-heading">
            <div className={styles.sectionHeader}>
              <h2 id="admin-activity-heading">Recent activity</h2>
              <DashboardLink href="/admin/activity">Full activity log</DashboardLink>
            </div>
            {activity.length > 0 ? (
              <ol className={styles.timeline}>
                {activity.map((event) => (
                  <li key={event.id}>
                    <p>{event.summary}</p>
                    <p className={styles.eventMeta}>
                      <span>{event.actorName}</span>
                      <time dateTime={event.createdAt}>{activityTime.format(new Date(event.createdAt))} BST</time>
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <DashboardNotice title="No recent activity" icon={Activity}>
                Recorded institute changes will appear here.
              </DashboardNotice>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
