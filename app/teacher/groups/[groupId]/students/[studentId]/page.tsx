import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getStudentProgress, listTeacherGroups } from "@/server/teacher";
import { getStudentClassPerformanceForTeacher } from "@/server/class-performance";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { StudentProgressPanel } from "@/components/student-progress-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { moveStudentAction } from "./actions";
import { assignAcademicLevelAction } from "./actions";
import { getTeacherStudentAcademicLevel, listAcademicLevels } from "@/server/academic-levels";
import { StudentContactForm } from "@/components/student-contact-form";
import { updateStudentContactAction } from "./actions";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { TeacherFacts, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";

export const metadata: Metadata = {
  title: "Student progress",
};

const SELECT_CLASS =
  "h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default async function StudentProgressPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string; studentId: string }>;
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { groupId, studentId } = await params;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);

  const [progress, groups, classPerformance, academicLevels, academicAssignment, query] = await Promise.all([
    getStudentProgress(teacher, groupId, studentId),
    listTeacherGroups(teacher),
    getStudentClassPerformanceForTeacher(teacher, groupId, studentId),
    listAcademicLevels(teacher.instituteId),
    getTeacherStudentAcademicLevel({ id: teacher.id, instituteId: teacher.instituteId, role: teacher.role }, groupId, studentId),
    searchParams,
  ]);

  if (!progress) {
    notFound();
  }

  const { student } = progress;
  const otherGroups = groups.filter((g) => g.id !== groupId);
  const [mayEditContact, mayAssignAcademic, mayMove] = await Promise.all([
    can(teacher, PERMISSIONS.STUDENT_CREATE),
    can(teacher, PERMISSIONS.STUDENT_ASSIGN_ACADEMIC_LEVEL),
    can(teacher, PERMISSIONS.STUDENT_ASSIGN_GROUP),
  ]);
  const academicName = academicLevels.find((level) => level.id === academicAssignment?.academicLevelId)?.name;

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title={student.name}
      subtitle={group.name}
      backHref={`/teacher/groups/${groupId}/students`}
      backLabel="Back to students"
      focused
    >
      <div className="tv7-workspace">
      <TeacherWorkspaceSection title="Learning overview">
        <TeacherFacts facts={[
          { label: "Academic level", value: academicName ?? "Unassigned" },
          { label: "Practice level", value: student.currentLevel?.name ?? "Unassigned" },
          { label: "Finished attempts", value: progress.stats.completed },
          { label: "Average accuracy", value: progress.stats.completed ? `${progress.stats.avgAccuracy}%` : "—" },
        ]} />
      </TeacherWorkspaceSection>

      <details className="tv7-disclosure">
        <summary>Practice progress and attempts</summary>
        <StudentProgressPanel progress={progress} />
      </details>

      {classPerformance && (
        <details className="tv7-disclosure">
          <summary>Class performance · {classPerformance.classCount} saved classes</summary>
          <div className="tv7-work-stack">
            <TeacherFacts facts={[
              { label: "Overall marks", value: classPerformance.classCount ? `${classPerformance.overallPercentage}%` : "—" },
              { label: "Absent", value: classPerformance.absentCount, detail: "Counted as zero" },
            ]} />
            {classPerformance.rows.length ? <ul className="tv7-ledger">
              {classPerformance.rows.map((row) => (
                <li key={`${row.date}:${row.groupName}`} className="tv7-work-row">
                  <h3>{row.label}</h3>
                  <p>{row.groupName} · {row.status === "ABSENT" ? "Absent" : "Present"}</p>
                  <p className="tv7-number">{row.mark}/{row.maximumMark} marks · {row.percentage}%</p>
                </li>
              ))}
            </ul> : <p className="tv7-empty">No class marks recorded yet.</p>}
          </div>
        </details>
      )}

      <details className="tv7-disclosure" open={query.error || query.success ? true : undefined}>
        <summary>Student details and settings</summary>
        <div className="tv7-work-stack">
      <Card className="tv7-editor">
        <CardHeader>
          <CardTitle className="text-base">Contact information</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-2 break-all text-sm">{student.email}</p>
          {mayEditContact ? <StudentContactForm
            action={updateStudentContactAction.bind(null, studentId, groupId)}
            contactNumber={student.contactNumber ?? null}
          /> : student.contactNumber && <p className="text-sm">{student.contactNumber}</p>}
        </CardContent>
      </Card>

      {mayAssignAcademic && <Card className="tv7-editor">
        <CardHeader>
          <CardTitle className="text-base">Academic Level</CardTitle>
          <p className="text-sm text-muted-foreground">Teacher-controlled main/offline level. This does not change the student&apos;s Practice/Exam level.</p>
        </CardHeader>
        <CardContent>
          <form action={assignAcademicLevelAction} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="groupId" value={groupId} />
            <input type="hidden" name="studentId" value={studentId} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Label htmlFor="academic-level">Academic Level</Label>
              <select id="academic-level" name="academicLevelId" defaultValue={academicAssignment?.academicLevelId ?? ""} className={SELECT_CLASS}>
                <option value="">— Unassigned —</option>
                {academicLevels.map((level) => <option key={level.id} value={level.id}>{level.orderIndex}. {level.name}</option>)}
              </select>
            </div>
            <Button type="submit" variant="outline">Save Academic Level</Button>
          </form>
        </CardContent>
      </Card>}

      {mayMove && otherGroups.length > 0 && (
        <Card className="tv7-editor">
          <CardHeader>
            <CardTitle className="text-base">Move to another group</CardTitle>
            <p className="text-sm text-muted-foreground">
              Reassign this student to one of your other groups. Their level and
              history are kept.
            </p>
          </CardHeader>
          <CardContent>
            <form
              action={moveStudentAction}
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
            >
              <input type="hidden" name="studentId" value={student.id} />
              <input type="hidden" name="currentGroupId" value={groupId} />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Label htmlFor="target-group">Target group</Label>
                <select
                  id="target-group"
                  name="targetGroupId"
                  defaultValue=""
                  required
                  className={SELECT_CLASS}
                >
                  <option value="" disabled>
                    Choose a group…
                  </option>
                  {otherGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button type="submit" variant="outline">
                Move student
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
      {(query.error || query.success) && <p role={query.error ? "alert" : "status"} className={`text-sm ${query.error ? "text-destructive" : "text-success"}`}>{query.error ?? query.success}</p>}
        </div>
      </details>
      </div>
    </TeacherGroupShell>
  );
}
