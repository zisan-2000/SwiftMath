import type { Metadata } from "next";
import Link from "next/link";
import { Boxes } from "lucide-react";

import { listTeacherGroups, listTeacherScheduledExams } from "@/server/teacher";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { TeacherScheduledExams } from "@/components/teacher/teacher-scheduled-exams";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { TeacherWorkspaceLink } from "@/components/teacher/v7/workspace";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = {
  title: "Exams",
};

export default async function TeacherExamsPage() {
  const { teacher, institute } = await loadTeacherPageContext();

  const [exams, groups, maySchedule, mayCancel] = await Promise.all([
    listTeacherScheduledExams(teacher),
    listTeacherGroups(teacher),
    can(teacher, PERMISSIONS.EXAM_SCHEDULE),
    can(teacher, PERMISSIONS.EXAM_CANCEL),
  ]);

  const mapped = exams.map((exam) => ({
    id: exam.id,
    title: exam.title,
    opensAt: exam.opensAt,
    closesAt: exam.closesAt,
    level: exam.level,
    group: exam.group,
    attemptCount: exam._count.practiceSessions,
    paperQuestionCount: exam._count.paperQuestions,
  }));

  // eslint-disable-next-line react-hooks/purity -- request-time exam window status
  const nowMs = Date.now();

  return (
    <TeacherPageShell
      user={teacher}
      institute={institute}
      title="Exams"
      subtitle="Scheduled exam windows across all your groups."
      actions={
        maySchedule && groups.length === 1 ? (
          <Button asChild>
            <Link href={`/teacher/groups/${groups[0]!.id}/exams#schedule-exam`}>
              Schedule exam
            </Link>
          </Button>
        ) : undefined
      }
    >
      {groups.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="Create a group first"
          description="Exams are scheduled per group. Create a group, then open its Exams tab."
          action={
            <Button asChild>
              <Link href="/teacher/groups">Go to groups</Link>
            </Button>
          }
        />
      ) : (
        <div className="tv7-workspace">
          {maySchedule && groups.length > 1 && (
            <details className="tv7-disclosure">
              <summary>Schedule exam by group</summary>
              <div className="tv7-ledger">{groups.map((group) => <TeacherWorkspaceLink key={group.id} href={`/teacher/groups/${group.id}/exams#schedule-exam`} title={group.name} />)}</div>
            </details>
          )}
          <TeacherScheduledExams exams={mapped} nowMs={nowMs} mayCancel={mayCancel} />
        </div>
      )}
    </TeacherPageShell>
  );
}
