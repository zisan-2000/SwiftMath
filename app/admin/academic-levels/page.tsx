import type { Metadata } from "next";
import { ChevronDown, Plus } from "lucide-react";
import { createAcademicLevelAction, updateAcademicLevelAction } from "@/app/admin/academic-levels/actions";
import { AcademicLevelEditor } from "@/components/admin/academic-level-editor";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { CurriculumSectionNav } from "@/components/admin/curriculum-section-nav";
import { BackLink } from "@/components/nav/back-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PERMISSIONS } from "@/lib/permissions";
import { loadAdminPageContext } from "@/server/admin-page";
import { listAcademicLevels } from "@/server/academic-levels";
import { can } from "@/server/permissions";

export const metadata: Metadata = { title: "Academic Levels" };

export default async function AcademicLevelsPage() {
  const { admin, institute } = await loadAdminPageContext();
  const [levels, mayManage] = await Promise.all([
    listAcademicLevels(admin.instituteId, true),
    can(admin, PERMISSIONS.ACADEMIC_LEVEL_MANAGE),
  ]);
  const nextOrder = levels.reduce((max, level) => Math.max(max, level.orderIndex), 0) + 1;
  return (
    <AdminPageShell user={admin} institute={institute} title="Academic Levels"
      subtitle="Main levels assigned to students by teachers and institute admins."
      actions={mayManage ? <Button asChild className="min-h-11"><a href="#add-academic-level"><Plus className="size-4" aria-hidden="true" />New Academic Level</a></Button> : undefined}
    >
      <BackLink href="/admin">Admin dashboard</BackLink>
      <CurriculumSectionNav current="academic" />
      <section aria-label="Academic Levels" className="space-y-3">
        {levels.length ? (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {levels.map((level) => {
              const label = (
                <>
                  <span className="min-w-0 flex-1 font-semibold wrap-anywhere"><span className="mr-2 text-sm tabular-nums text-muted-foreground">{level.orderIndex}.</span>{level.name}</span>
                  <Badge variant="outline">{level.isActive ? "Active" : "Inactive"}</Badge>
                  <span className="text-sm text-muted-foreground">{level._count.students} {level._count.students === 1 ? "student" : "students"}</span>
                </>
              );
              return (
                <li key={level.id}>
                  {mayManage ? (
                    <details className="group">
                      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-2 p-4 [&::-webkit-details-marker]:hidden">
                        {label}
                        <span className="inline-flex items-center gap-1 text-sm font-medium">
                          Edit<span className="sr-only"> {level.name}</span>
                          <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
                        </span>
                      </summary>
                      <div className="border-t border-border px-4 py-4">
                        <AcademicLevelEditor action={updateAcademicLevelAction.bind(null, level.id)}
                          level={{ name: level.name, orderIndex: level.orderIndex, isActive: level.isActive }} />
                      </div>
                    </details>
                  ) : <div className="flex min-h-14 flex-wrap items-center gap-2 p-4">{label}</div>}
                </li>
              );
            })}
          </ul>
        ) : <p className="rounded-xl border border-border bg-card p-4 text-sm">No academic levels yet.</p>}
      </section>
      {mayManage && <section id="add-academic-level" aria-labelledby="add-academic-heading" className="mt-6 scroll-mt-24 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="add-academic-heading" className="font-semibold">New Academic Level</h2>
        <AcademicLevelEditor action={createAcademicLevelAction} nextOrder={nextOrder} />
      </section>}
    </AdminPageShell>
  );
}
