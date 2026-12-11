import type { Metadata } from "next";
import { listInstituteLevels } from "@/server/teacher";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { AddStudentDialog } from "@/components/teacher/add-student-dialog";
import { GroupStudentsList } from "@/components/teacher/group-students-list";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

export const metadata: Metadata = {
  title: "Group students",
};

export default async function GroupStudentsPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);
  const [levels, mayAdd, mayAssign, mayReset] = await Promise.all([
    listInstituteLevels(teacher.instituteId),
    can(teacher, PERMISSIONS.STUDENT_CREATE),
    can(teacher, PERMISSIONS.STUDENT_ASSIGN_LEVEL),
    can(teacher, PERMISSIONS.STUDENT_RESET_PASSWORD),
  ]);

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Students"
      subtitle={group.name}
      actions={mayAdd && group.students.length > 0 && <AddStudentDialog groupId={group.id} />}
    >
      {levels.length === 0 && (
        <p className="tv7-status mb-3" data-tone="warning">Your institute has no practice levels yet.</p>
      )}

          <GroupStudentsList
            groupId={group.id}
            students={group.students.map(({ id, name, contactNumber, currentLevelId, currentLevel, academicLevel }) =>
              ({ id, name, contactNumber, currentLevelId, currentLevel, academicLevel }))}
            levels={levels}
            mayAdd={mayAdd}
            mayAssign={mayAssign}
            mayReset={mayReset}
          />
    </TeacherGroupShell>
  );
}
