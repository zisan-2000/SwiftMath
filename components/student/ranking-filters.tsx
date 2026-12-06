import Link from "next/link";
import Form from "next/form";

import type { LeaderboardPeriod } from "@/lib/ranking";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export interface RankingFilterValues {
  period: LeaderboardPeriod;
  scope: "all" | "group";
  levelId: string;
}

interface RankingFiltersProps {
  values: RankingFilterValues;
  levels: { id: string; name: string }[];
  groupName: string | null;
}

/** GET form that drives `/student/ranking` filters via search params. */
export function RankingFilters({
  values,
  levels,
  groupName,
}: RankingFiltersProps) {
  return (
    <Form
      action="/student/ranking"
      prefetch={false}
      className="ranking-filters"
      aria-label="Filter institute standings"
    >
      <div>
        <Label htmlFor="ranking-period">Time period</Label>
        <select
          id="ranking-period"
          name="period"
          defaultValue={values.period}
        >
          <option value="all">All time</option>
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
        </select>
      </div>

      <div>
        <Label htmlFor="ranking-scope">Students</Label>
        <select
          id="ranking-scope"
          name="scope"
          defaultValue={values.scope}
          disabled={!groupName}
        >
          <option value="all">Whole institute</option>
          <option value="group">
            {groupName ? `My group (${groupName})` : "My group"}
          </option>
        </select>
      </div>

      <div>
        <Label htmlFor="ranking-level">Practice level</Label>
        <select
          id="ranking-level"
          name="level"
          defaultValue={values.levelId}
        >
          <option value="all">All levels</option>
          {levels.map((level) => (
            <option key={level.id} value={level.id}>
              {level.name}
            </option>
          ))}
        </select>
      </div>

      <div className="ranking-filter-actions">
        <Button type="submit" className="ranking-apply">
          Apply filters
        </Button>
        {(values.period !== "all" ||
          values.scope !== "all" ||
          values.levelId !== "all") && (
          <Button type="button" size="sm" variant="outline" asChild>
            <Link href="/student/ranking" prefetch={false}>Reset</Link>
          </Button>
        )}
      </div>
    </Form>
  );
}
