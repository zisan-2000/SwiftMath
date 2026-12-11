import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { QuestionStatus } from "@/lib/generated/prisma/enums";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";
import { listLevelQuestions } from "@/server/question-bank";
import { getLevelQuestionAnalytics } from "@/server/question-analytics";
import { getActiveCurriculumVersion } from "@/server/curriculum-version";
import { loadAdminLevelPageContext } from "@/server/admin-page";
import { AdminLevelShell } from "@/components/admin/admin-level-shell";
import { AddLevelQuestionForm } from "@/components/admin/add-level-question-form";
import { ImportLevelQuestionsForm } from "@/components/admin/import-level-questions-form";
import { LevelQuestionsList } from "@/components/admin/level-questions-list";
import { LevelBankCoverageBanner } from "@/components/admin/level-bank-coverage-banner";
import { ActiveCurriculumVersionBanner } from "@/components/admin/curriculum-version-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ levelId: string }>;
}): Promise<Metadata> {
  const { levelId } = await params;
  const { level } = await loadAdminLevelPageContext(levelId);
  return { title: `${level.name} — Question bank` };
}

export default async function LevelQuestionsPage({
  params,
}: {
  params: Promise<{ levelId: string }>;
}) {
  const { levelId } = await params;
  const { admin, institute, level } = await loadAdminLevelPageContext(levelId);

  const [questions, activeVersion, questionAnalytics, manage, publish] = await Promise.all([
    listLevelQuestions(admin, levelId),
    getActiveCurriculumVersion(admin.instituteId),
    getLevelQuestionAnalytics(admin, levelId),
    can(admin, PERMISSIONS.QUESTION_MANAGE),
    can(admin, PERMISSIONS.QUESTION_PUBLISH),
  ]);

  if (!activeVersion) {
    notFound();
  }

  const activeBankCount = questions.filter(
    (q) =>
      q.status === QuestionStatus.PUBLISHED &&
      q.isActive &&
      q.curriculumVersion?.versionNumber === activeVersion.versionNumber,
  ).length;
  const draftBankCount = questions.filter(
    (q) => q.status === QuestionStatus.DRAFT,
  ).length;
  const mayManage = !level.archivedAt && manage;
  const mayPublish = !level.archivedAt && publish;

  return (
    <AdminLevelShell
      user={admin}
      institute={institute}
      levelId={levelId}
      levelName={level.name}
      subtitle="Question bank · Practice Sub-level"
    >
      <div className="grid gap-3 md:grid-cols-2">
      <ActiveCurriculumVersionBanner
        active={{
          versionNumber: activeVersion.versionNumber,
          label: activeVersion.label,
          publishedAt: activeVersion.publishedAt,
          liveQuestionCount: activeVersion._count.levelQuestions,
        }}
      />

      <LevelBankCoverageBanner
        sessionQuestionCount={level.questionCount}
        totalBankCount={questions.length}
        activeBankCount={activeBankCount}
        bankOnly={level.bankOnly}
      />
      </div>

      {draftBankCount > 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          {draftBankCount} draft question{draftBankCount === 1 ? "" : "s"} not
          used in sessions until published.
        </p>
      )}

      {mayManage && <nav aria-label="Question bank actions" className="mt-3 flex flex-wrap gap-x-5">
        <a href="#add-question" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Add question</a>
        <a href="#import-questions" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">Import CSV</a>
      </nav>}
      {level.archivedAt && <p className="mt-3 rounded-lg border border-border bg-card p-3 text-sm">This bank is read-only while the sub-level is archived. Restore the sub-level from Settings to edit questions.</p>}
      <Card id="bank-questions" className="mt-4 scroll-mt-24">
        <CardHeader className="px-4 py-3.5 sm:px-5">
          <CardTitle className="text-base">
            Bank questions ({questions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <LevelQuestionsList
            levelId={level.id}
            activeVersionNumber={activeVersion.versionNumber}
            questions={questions.map((q) => ({
              id: q.id,
              prompt: q.prompt,
              correctAnswer: q.correctAnswer,
              category: q.category,
              difficulty: q.difficulty,
              status: q.status,
              isActive: q.isActive,
              orderIndex: q.orderIndex,
              curriculumVersionNumber: q.curriculumVersion?.versionNumber ?? null,
              analytics: questionAnalytics.get(q.id),
            }))}
            mayManage={mayManage}
            mayPublish={mayPublish}
          />
        </CardContent>
      </Card>

      {mayManage && (
        <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
          <Card id="add-question" className="min-w-0 scroll-mt-24">
            <CardHeader><CardTitle className="text-base">Add question</CardTitle></CardHeader>
            <CardContent><AddLevelQuestionForm levelId={level.id} /></CardContent>
          </Card>
          <Card id="import-questions" className="min-w-0 scroll-mt-24">
            <CardHeader>
              <CardTitle className="text-base">Import from CSV</CardTitle>
              <p className="text-sm text-muted-foreground">
                Bulk-add questions from a spreadsheet export.
              </p>
            </CardHeader>
            <CardContent>
              <ImportLevelQuestionsForm levelId={level.id} />
            </CardContent>
          </Card>

        </div>
      )}
    </AdminLevelShell>
  );
}
