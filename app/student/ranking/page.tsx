import type { Metadata } from "next";

import { prisma } from "@/lib/prisma";
import { ACTIVE_LEVEL_FILTER } from "@/lib/active-levels";
import {
  parseLeaderboardPeriod,
  formatStrictHundredPolicy,
} from "@/lib/ranking";
import { getInstituteLeaderboard } from "@/server/ranking";
import { loadStudentPageContext } from "@/server/student-page";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { RankingFilters } from "@/components/student/ranking-filters";
import { StudentRankingWorkspace } from "@/components/student/student-standings";

export const metadata: Metadata = {
  title: "Ranking",
};

export default async function StudentRankingPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; scope?: string; level?: string; page?: string }>;
}) {
  const { student, institute } = await loadStudentPageContext();
  const params = await searchParams;

  const period = parseLeaderboardPeriod(params.period);
  const scope = params.scope === "group" ? "group" : "all";
  const levelParam =
    params.level && params.level !== "all" ? params.level : "all";

  const [studentRow, levels] = await Promise.all([
    prisma.user.findUnique({
      where: { id: student.id },
      select: {
        groupId: true,
        group: { select: { name: true } },
      },
    }),
    prisma.level.findMany({
      where: { instituteId: student.instituteId, ...ACTIVE_LEVEL_FILTER },
      orderBy: { orderIndex: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const groupName = studentRow?.group?.name ?? null;
  const useGroupScope = scope === "group" && studentRow?.groupId;

  const validLevelId =
    levelParam !== "all" && levels.some((l) => l.id === levelParam)
      ? levelParam
      : undefined;

  const leaderboard = await getInstituteLeaderboard(student.instituteId, {
    period,
    ...(useGroupScope && { groupId: studentRow!.groupId! }),
    ...(validLevelId && { levelId: validLevelId }),
  });

  const selectedLevelName =
    validLevelId != null
      ? (levels.find((l) => l.id === validLevelId)?.name ?? null)
      : null;

  const filterValues = {
    period,
    scope: useGroupScope ? ("group" as const) : ("all" as const),
    levelId: validLevelId ?? "all",
  };
  const context = useGroupScope && groupName
    ? `${institute?.name ?? "Your institute"} · ${groupName}`
    : institute?.name ?? "Your institute";
  const periodLabel = period === "week" ? "Last 7 days" : period === "month" ? "Last 30 days" : "All time";

  return (
    <StudentPageShell
      user={student}
      institute={institute}
      title="Institute Ranking"
      subtitle="Standings from Standard Practice in your institute."
    >
      <StudentRankingWorkspace
        scope="institute"
        context={context}
        period={selectedLevelName ? `${selectedLevelName} · ${periodLabel}` : periodLabel}
        criteria={<>
          <p>Record at least one in-time Standard Practice pass at 100% accuracy.</p>
          <p>{formatStrictHundredPolicy(period)} for Standard Practice in this selection. Fastest qualifying time leads.</p>
        </>}
        filters={<RankingFilters key={JSON.stringify(filterValues)} values={filterValues} levels={levels} groupName={groupName} />}
        rows={leaderboard}
        studentId={student.id}
        pageParam={params.page}
        pageHref={(page) => `/student/ranking?${new URLSearchParams({
          period,
          scope: filterValues.scope,
          level: filterValues.levelId,
          page: String(page),
        })}`}
      />
    </StudentPageShell>
  );
}
