import Link from "next/link";
import Form from "next/form";
import { DEFAULT_STARTER_LEVELS } from "@/lib/default-levels";

import {
  DEFAULT_GLOBAL_RANKING_STEP,
  globalRankingHref,
} from "@/lib/global-ranking";
import type { LeaderboardPeriod } from "@/lib/ranking";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export interface GlobalRankingFilterValues {
  period: LeaderboardPeriod;
  levelStep: number;
}

interface GlobalRankingFiltersProps {
  values: GlobalRankingFilterValues;
}

/** The applied step and time period are shareable URL filters. */
export function GlobalRankingFilters({ values }: GlobalRankingFiltersProps) {
  return (
    <Form
      action="/student/ranking/global"
      prefetch={false}
      className="ranking-filters"
      aria-label="Filter global standings"
    >
      <div>
        <Label htmlFor="global-ranking-step">Curriculum step</Label>
        <select id="global-ranking-step" name="step" defaultValue={String(values.levelStep)}>
          {DEFAULT_STARTER_LEVELS.map((level) => (
            <option key={level.orderIndex} value={level.orderIndex}>{level.name}</option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="global-ranking-period">Time period</Label>
        <select
          id="global-ranking-period"
          name="period"
          defaultValue={values.period}
        >
          <option value="all">All time</option>
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
        </select>
      </div>

      <div className="ranking-filter-actions">
        <Button type="submit" className="ranking-apply">
          Apply filters
        </Button>
        {values.period !== "all" && (
          <Button type="button" size="sm" variant="outline" asChild>
            <Link
              prefetch={false}
              href={globalRankingHref(
                values.levelStep,
                "all",
              )}
            >
              Reset period
            </Link>
          </Button>
        )}
      </div>
    </Form>
  );
}
