import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen } from "lucide-react";

import { listInstituteLevels } from "@/server/teacher";
import { listGroupQuestionOverrides } from "@/server/question-bank";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { GroupQuestionOverrides } from "@/components/teacher/group-question-overrides";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ groupId: string }>;
}): Promise<Metadata> {
  const { groupId } = await params;
  const { group } = await loadTeacherGroupPageContext(groupId);
  return { title: `${group.name} — Questions` };
}

export default async function GroupQuestionBankPage({
  params,
  searchParams,
}: {
  params: Promise<{ groupId: string }>;
  searchParams: Promise<{ levelId?: string }>;
}) {
  const { groupId } = await params;
  const { levelId: levelIdParam } = await searchParams;
  const { teacher, institute, group } = await loadTeacherGroupPageContext(groupId);
  const [levels, mayEdit] = await Promise.all([
    listInstituteLevels(teacher.instituteId),
    can(teacher, PERMISSIONS.GROUP_QUESTION_OVERRIDE),
  ]);

  const levelId =
    levelIdParam && levels.some((l) => l.id === levelIdParam)
      ? levelIdParam
      : levels[0]?.id;

  const overrides =
    levelId != null
      ? await listGroupQuestionOverrides(teacher, groupId, levelId)
      : null;

  if (levelId && overrides == null) {
    notFound();
  }

  return (
    <TeacherGroupShell
      user={teacher}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      title="Question overrides"
      subtitle={group.name}
    >
      {levels.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No levels yet"
          description="Ask your admin to create levels and bank questions before setting overrides."
        />
      ) : (
        <>
          <nav className="tv7-review-actions" aria-label="Practice levels">
            {levels.map((level) => (
              <Button
                key={level.id}
                asChild
                variant={level.id === levelId ? "default" : "outline"}
                size="sm"
              >
                <Link
                  aria-current={level.id === levelId ? "page" : undefined}
                  href={`/teacher/groups/${group.id}/questions?levelId=${level.id}`}
                >
                  {level.orderIndex}. {level.name}
                </Link>
              </Button>
            ))}
          </nav>

          <Card className="tv7-editor mt-4">
            <CardHeader className="border-b border-border">
              <CardTitle className="text-base">Group overrides</CardTitle>
              <p className="text-sm text-muted-foreground">
                Disabled questions are skipped for students in this group.
                Remaining slots use dynamic generation.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {levelId && overrides && (
                <GroupQuestionOverrides
                  groupId={group.id}
                  levelId={levelId}
                  rows={overrides}
                  mayEdit={mayEdit}
                />
              )}
            </CardContent>
          </Card>
        </>
      )}
    </TeacherGroupShell>
  );
}
