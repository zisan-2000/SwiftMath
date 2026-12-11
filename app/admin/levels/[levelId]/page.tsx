import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getLevelBankStats } from "@/server/question-bank";
import { loadAdminLevelPageContext } from "@/server/admin-page";
import { AdminLevelShell } from "@/components/admin/admin-level-shell";
import { LevelBankCoverageBanner } from "@/components/admin/level-bank-coverage-banner";
import { Badge } from "@/components/ui/badge";

export async function generateMetadata({ params }: { params: Promise<{ levelId: string }> }): Promise<Metadata> {
  const { level } = await loadAdminLevelPageContext((await params).levelId);
  return { title: level.archivedAt ? `${level.name} (archived)` : level.name };
}

export default async function AdminLevelOverviewPage({ params }: { params: Promise<{ levelId: string }> }) {
  const { levelId } = await params;
  const { admin, institute, level } = await loadAdminLevelPageContext(levelId);
  const bank = await getLevelBankStats(admin, levelId);
  if (!bank) notFound();

  const metrics = [
    ["Assigned students", level._count.studentsOnLevel],
    ["Questions per session", level.questionCount],
    ["Time limit", `${level.timeLimitSeconds}s`],
    ["Pass accuracy", `${level.passAccuracy}%`],
  ] as const;
  const rules = [
    ["Operation", level.operation[0] + level.operation.slice(1).toLowerCase()],
    ["Progression order", level.orderIndex],
    ["Number range", `${level.minNumber}–${level.maxNumber} · ${level.termsPerQuestion} terms`],
    ["Entry", level.orderIndex > 1 && level.requiresPreviousPass ? "Previous sub-level pass required" : "Open entry"],
    ["Question source", level.bankOnly ? "Bank-only" : "Bank and generated questions"],
  ] as const;

  return (
    <AdminLevelShell user={admin} institute={institute} levelId={levelId} levelName={level.name} subtitle="Practice Sub-level overview">
      <div className="space-y-4">
        {level.archivedAt && <Badge variant="outline">Archived</Badge>}
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4">
          {metrics.map(([label, value]) => <div key={label} className="min-w-0 bg-card p-4">
            <dt className="text-sm text-muted-foreground wrap-anywhere">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums wrap-anywhere">{value}</dd>
          </div>)}
        </dl>
        <section aria-labelledby="bank-coverage" className="space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <h2 id="bank-coverage" className="font-semibold">Question bank coverage</h2>
            <Link href={`/admin/levels/${levelId}/questions`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium hover:underline">
              Open question bank <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <LevelBankCoverageBanner sessionQuestionCount={level.questionCount} totalBankCount={bank.totalBankCount}
            activeBankCount={bank.activeBankCount} bankOnly={level.bankOnly} />
        </section>
        <section aria-labelledby="rules-heading" className="space-y-3 rounded-xl border border-border bg-card p-4">
          <h2 id="rules-heading" className="font-semibold">Session rules</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {rules.map(([label, value]) => <div key={label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>)}
          </dl>
        </section>
      </div>
    </AdminLevelShell>
  );
}
