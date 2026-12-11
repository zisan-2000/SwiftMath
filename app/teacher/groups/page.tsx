import type { Metadata } from "next";
import { Boxes, ClipboardCheck, GraduationCap } from "lucide-react";
import { listTeacherGroups } from "@/server/teacher";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { CreateGroupDialog } from "@/components/teacher/create-group-dialog";
import { TeacherFacts, TeacherWorkspaceLink, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Groups" };

export default async function TeacherGroupsPage() {
  const { teacher, institute } = await loadTeacherPageContext();
  const [groups, mayCreate] = await Promise.all([listTeacherGroups(teacher), can(teacher, PERMISSIONS.GROUP_MANAGE)]);
  const total = groups.reduce((count, group) => count + group._count.students, 0);
  return (
    <TeacherPageShell user={teacher} institute={institute} title="Groups" actions={mayCreate && <CreateGroupDialog />}>
      {groups.length === 0 ? (
        <EmptyState icon={Boxes} title="No assigned groups" description={mayCreate ? "Create a group to start adding students." : "Your institute can assign you to a classroom."} />
      ) : (
        <div className="tv7-workspace">
          <TeacherFacts facts={[{ label: "Assigned groups", value: groups.length }, { label: "Enrolled students", value: total }]} />
          <TeacherWorkspaceSection title="Your classrooms">
            <ul className="tv7-ledger">
              {groups.map((group) => (
                <li key={group.id}>
                  <TeacherWorkspaceLink href={`/teacher/groups/${group.id}`} title={group.name} detail={`${group._count.students} enrolled`} icon={GraduationCap} />
                </li>
              ))}
            </ul>
          </TeacherWorkspaceSection>
          <TeacherWorkspaceSection title="Across your groups">
            <div className="tv7-ledger"><TeacherWorkspaceLink href="/teacher/exams" title="Exam windows" detail="View upcoming, open and closed exams" icon={ClipboardCheck} /></div>
          </TeacherWorkspaceSection>
        </div>
      )}
    </TeacherPageShell>
  );
}
