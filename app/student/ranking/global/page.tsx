import type { Metadata } from "next";
import { redirect } from "next/navigation";

import {
  getGlobalRankingLevelName,
  formatCanonicalLevelRules,
  formatGlobalRankingCompositionPolicy,
  globalRankingHref,
  parseGlobalRankingLevelStep,
} from "@/lib/global-ranking";
import { parseLeaderboardPeriod, formatStrictHundredPolicy } from "@/lib/ranking";
import { getGlobalLeaderboard } from "@/server/ranking";
import { loadStudentPageContext } from "@/server/student-page";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { GlobalRankingFilters } from "@/components/student/global-ranking-filters";
import { StudentRankingWorkspace } from "@/components/student/student-standings";

export const metadata: Metadata = { title: "Global elite ranking" };

export default async function StudentGlobalRankingPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; step?: string; page?: string }>;
}) {
  const [{ student, institute }, params] = await Promise.all([loadStudentPageContext(), searchParams]);
  const period = parseLeaderboardPeriod(params.period);
  const levelStep = parseGlobalRankingLevelStep(params.step);

  if (params.step !== String(levelStep)) {
    redirect(globalRankingHref(levelStep, period));
  }

  const stepName = getGlobalRankingLevelName(levelStep);
  const canonicalRules = formatCanonicalLevelRules(levelStep);
  const leaderboard = await getGlobalLeaderboard({ period, levelOrderIndex: levelStep });
  const periodLabel = period === "week" ? "Last 7 days" : period === "month" ? "Last 30 days" : "All time";

  return (
    <StudentPageShell
      user={student}
      institute={institute}
      title="Global Elite Ranking"
      subtitle="Compare qualifying results across institutes at the same curriculum step."
    >
      <StudentRankingWorkspace
        scope="global"
        context={`Step ${levelStep} · ${stepName}`}
        period={periodLabel}
        criteria={<>
          {canonicalRules && <p className="ranking-step-rules">{canonicalRules}</p>}
          <p><strong>One in-time 100% Standard Practice pass.</strong> This board uses the platform curriculum and {formatGlobalRankingCompositionPolicy()}.</p>
          <p>{formatStrictHundredPolicy(period)} for eligible Standard Practice. Fastest qualifying time leads.</p>
        </>}
        filters={<GlobalRankingFilters key={`${levelStep}:${period}`} values={{ period, levelStep }} />}
        rows={leaderboard}
        studentId={student.id}
        pageParam={params.page}
        pageHref={(page) => `${globalRankingHref(levelStep, period)}&page=${page}`}
      />
    </StudentPageShell>
  );
}
