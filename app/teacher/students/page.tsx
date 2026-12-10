import type { Metadata } from "next";
import Link from "next/link";
import { Boxes } from "lucide-react";

import { listTeacherGroups, listTeacherStudents } from "@/server/teacher";
import { loadTeacherPageContext } from "@/server/teacher-page";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { TeacherStudentDirectory } from "@/components/teacher/teacher-students-table";
import { ShareInstallPanelLoader } from "@/components/pwa/share-install-panel-loader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

export const metadata: Metadata = {
  title: "Students",
};

export default async function TeacherStudentsPage() {
  const { teacher, institute } = await loadTeacherPageContext();

  const [students, groups, canAdd] = await Promise.all([
    listTeacherStudents(teacher),
    listTeacherGroups(teacher),
    can(teacher, PERMISSIONS.STUDENT_CREATE),
  ]);

  return (
    <TeacherPageShell
      user={teacher}
      institute={institute}
      title="Students"
      actions={
        canAdd && groups.length > 0 ? (
          <Button asChild>
            <Link href={groups.length === 1 ? `/teacher/groups/${groups[0]!.id}/students` : "/teacher/groups"}>
              Add student
            </Link>
          </Button>
        ) : undefined
      }
    >
      {groups.length === 0 ? (
        <EmptyState
          icon={Boxes}
          title="No assigned groups yet"
          description="Open groups to check your classroom assignments."
          action={
            <Button asChild>
              <Link href="/teacher/groups">Go to groups</Link>
            </Button>
          }
        />
      ) : (
        <TeacherStudentDirectory
          groups={groups}
          students={students.filter(
            (student): student is typeof student & {
              group: { id: string; name: string };
            } => student.group != null,
          )}
        />
      )}
      <details className="tv7-disclosure tv7-invite">
        <summary>Share the student app</summary>
        <ShareInstallPanelLoader appName={institute?.name} />
      </details>
    </TeacherPageShell>
  );
}
