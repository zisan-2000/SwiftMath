import type { Metadata } from "next";

import { listInstituteLevels } from "@/server/teacher";
import { listGroupScheduledExams } from "@/server/scheduled-exam";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { TeacherScheduledExams } from "@/components/teacher/teacher-scheduled-exams";
import { ScheduleExamForm } from "@/components/teacher/schedule-exam-form";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";

export const metadata: Metadata = {
  title: "Group exams",
};

export default async function GroupExamsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);

  const [levels, scheduledExams, maySchedule, mayCancel] = await Promise.all([
    listInstituteLevels(teacher.instituteId),
    listGroupScheduledExams(teacher, groupId),
    can(teacher, PERMISSIONS.EXAM_SCHEDULE),
    can(teacher, PERMISSIONS.EXAM_CANCEL),
  ]);

  const exams = scheduledExams.map((exam) => ({
    id: exam.id,
    title: exam.title,
    opensAt: exam.opensAt,
    closesAt: exam.closesAt,
    level: exam.level,
    attemptCount: exam._count.practiceSessions,
    paperQuestionCount: exam._count.paperQuestions,
  }));

  // eslint-disable-next-line react-hooks/purity -- request-time exam window status
  const nowMs = Date.now();

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Exams" subtitle={group.name}
    >
      <div className="tv7-workspace">
        {maySchedule && <a className="tv7-primary w-fit" href="#schedule-exam">Schedule exam</a>}
        <TeacherScheduledExams exams={exams} nowMs={nowMs} groupId={groupId} mayCancel={mayCancel} />
        {maySchedule && (
          <TeacherWorkspaceSection title="Schedule exam" id="schedule-exam">
            <div className="tv7-editor">
              <ScheduleExamForm groupId={group.id} levels={levels.map(({ id, orderIndex, name }) => ({ id, orderIndex, name }))} />
            </div>
          </TeacherWorkspaceSection>
        )}
      </div>
    </TeacherGroupShell>
  );
}
