import type { Metadata } from "next";
import Link from "next/link";

import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { Button } from "@/components/ui/button";
import { BookMarked, ClipboardCheck } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { TeacherWorkspaceLink, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { listTeacherGroups } from "@/server/teacher";
import { loadTeacherPageContext } from "@/server/teacher-page";

export const metadata: Metadata = { title: "Homework" };

export default async function TeacherHomeworkIndexPage() {
  const { teacher, institute } = await loadTeacherPageContext();
  const [groups, mayReview] = await Promise.all([listTeacherGroups(teacher), can(teacher, PERMISSIONS.HOMEWORK_MANAGE)]);
  return (
    <TeacherPageShell user={teacher} institute={institute} title="Homework" actions={<Button asChild variant="outline"><Link href="/teacher/homework/history">History</Link></Button>}>
      <div className="tv7-workspace">
        {mayReview && <div className="tv7-ledger tv7-kpi-highlight">
          <TeacherWorkspaceLink href="/teacher/homework/history?status=SUBMITTED" title="Awaiting review" detail="Open submitted work across your groups" icon={ClipboardCheck} />
        </div>}
        <TeacherWorkspaceSection title="Assignments by group">
          {groups.length ? <ul className="tv7-ledger">
            {groups.map((group) => <li key={group.id}><TeacherWorkspaceLink href={`/teacher/groups/${group.id}/homework`} title={group.name} detail={`${group._count.students} enrolled`} icon={BookMarked} /></li>)}
          </ul> : <EmptyState title="No assigned groups" description="Your classrooms will appear once assigned." />}
        </TeacherWorkspaceSection>
      </div>
    </TeacherPageShell>
  );
}
