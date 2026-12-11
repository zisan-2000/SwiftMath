import type { Metadata } from "next";
import Link from "next/link";
import { Layers, Plus } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import { listLevels } from "@/server/admin";
import { loadAdminPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { BackLink } from "@/components/nav/back-link";
import { CurriculumSectionNav } from "@/components/admin/curriculum-section-nav";
import { PracticeLevelDirectory } from "@/components/admin/practice-level-directory";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Practice Sub-levels" };

export default async function AdminLevelsPage() {
  const { admin, institute } = await loadAdminPageContext();
  const [levels, mayManage] = await Promise.all([
    listLevels(admin.instituteId, { includeArchived: true }),
    can(admin, PERMISSIONS.LEVEL_MANAGE),
  ]);

  return (
    <AdminPageShell user={admin} institute={institute} title="Practice Sub-levels"
      subtitle="Manage progression, attempt rules, and fixed questions for practice and exams."
      actions={mayManage ? <Button asChild className="min-h-11"><Link href="/admin/levels/new"><Plus aria-hidden="true" className="size-4" />Add sub-level</Link></Button> : undefined}
    >
      <BackLink href="/admin">Admin dashboard</BackLink>
      <CurriculumSectionNav current="practice" />
      {levels.length ? <PracticeLevelDirectory levels={levels.map((level) => ({
        id: level.id,
        name: level.name,
        orderIndex: level.orderIndex,
        operation: level.operation[0] + level.operation.slice(1).toLowerCase(),
        questions: level.questionCount,
        seconds: level.timeLimitSeconds,
        passAccuracy: level.passAccuracy,
        students: level._count.studentsOnLevel,
        bankOnly: level.bankOnly,
        archived: level.archivedAt !== null,
      }))} /> : <EmptyState icon={Layers} title="No practice sub-levels yet"
        description={mayManage ? "Add a sub-level to define practice rules and build its question bank." : "Your institute has no practice sub-levels."}
      />}
    </AdminPageShell>
  );
}
