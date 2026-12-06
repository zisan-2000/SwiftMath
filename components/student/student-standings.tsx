import Link from "next/link";
import { ArrowDown, ChevronDown, ChevronLeft, ChevronRight, Globe2, Landmark } from "lucide-react";
import { formatPassDuration, type RankedLeaderboardRow } from "@/lib/ranking";
import { studentRankingPage } from "@/lib/student-ranking-view";
import { RankingTabs } from "./ranking-tabs";

type Standing = RankedLeaderboardRow & { instituteName?: string };

export function StudentRankingWorkspace({
  scope,
  context,
  period,
  criteria,
  filters,
  rows,
  studentId,
  pageParam,
  pageHref,
}: {
  scope: "institute" | "global";
  context: string;
  period: string;
  criteria: React.ReactNode;
  filters: React.ReactNode;
  rows: Standing[];
  studentId: string;
  pageParam?: string;
  pageHref: (page: number) => string;
}) {
  const ownIndex = rows.findIndex((row) => row.studentId === studentId);
  const own = rows[ownIndex];
  const { page, pageCount, visible, start, ownPage } = studentRankingPage(rows, pageParam, ownIndex);
  const global = scope === "global";
  const ScopeIcon = global ? Globe2 : Landmark;

  return (
    <div className="ranking-workspace" data-ranking-scope={scope}>
      <RankingTabs active={scope} />
      <div className="ranking-overview">
        <section className="ranking-personal" aria-labelledby="ranking-personal-title">
          <div className="ranking-scope-label"><ScopeIcon size={18} aria-hidden="true" /><span>{context}</span></div>
          <h2 id="ranking-personal-title">Your {scope} position</h2>
          {own && own.fastestPassMs !== null ? (
            <>
              <p className="ranking-position"><span className="sr-only">Rank </span><span aria-hidden="true">#</span>{own.rank}</p>
              <p>Out of {rows.length} qualifying {rows.length === 1 ? "learner" : "learners"}</p>
              <p className="ranking-own-time">Best qualifying time <strong>{formatPassDuration(own.fastestPassMs)}</strong></p>
              <Link prefetch={false} className="ranking-text-link" href={pageHref(ownPage ?? page) + "#your-ranking-row"}>
                {ownPage === page ? "Find your row" : `Find your row on page ${ownPage}`} <ArrowDown size={16} aria-hidden="true" />
              </Link>
            </>
          ) : (
            <>
              <p className="ranking-unranked">Not ranked in this view</p>
              <p>{rows.length > 0 ? `${rows.length} ${rows.length === 1 ? "learner qualifies" : "learners qualify"} for these filters.` : "No eligible results match this view yet."}</p>
            </>
          )}
          <div className="ranking-beads" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        </section>
        <details className="ranking-criteria" open={!own || undefined}>
          <summary>
            <span>How to qualify<small>100% in-time pass · Fastest time leads</small></span>
            <ChevronDown size={17} aria-hidden="true" />
          </summary>
          <div className="ranking-criteria-detail">{criteria}</div>
        </details>
      </div>
      {filters}
      <section className="ranking-standings" aria-labelledby="rank-standings">
        <header>
          <div><h2 id="rank-standings">Standings</h2><p>{context} · {period}</p></div>
          <p className="ranking-page-count" role="status">
            {visible.length > 0 ? `${start + 1}–${start + visible.length} of ${rows.length}` : "0 qualifying results"}
          </p>
        </header>
        {visible.length === 0 ? (
          <div className="ranking-empty">
            <h3>No qualifying scores in this view</h3>
            <p>Try a different filter or return after your next eligible practice.</p>
          </div>
        ) : (
          <table className="ranking-table" role="table" aria-labelledby="rank-standings">
            <thead role="rowgroup"><tr role="row">
              <th scope="col" role="columnheader">Rank</th>
              <th scope="col" role="columnheader">Student</th>
              <th scope="col" role="columnheader">Best time</th>
              <th scope="col" role="columnheader">Passes</th>
              <th scope="col" role="columnheader">Avg. accuracy</th>
            </tr></thead>
            <tbody role="rowgroup">
              {visible.map((row) => {
                const isMe = row.studentId === studentId;
                return (
                  <tr role="row" key={row.rank} id={isMe ? "your-ranking-row" : undefined} data-self={isMe || undefined}>
                    <td role="cell" className="ranking-row-rank"><span data-leading={row.rank <= 3 || undefined}>{row.rank}</span></td>
                    <th scope="row" role="rowheader" className="ranking-row-name">
                      <strong>{row.name}</strong>
                      {isMe && <span className="ranking-you">You</span>}
                      {(global ? row.instituteName : row.levelName) && <small>{global ? row.instituteName : row.levelName}</small>}
                    </th>
                    <td role="cell"><span className="ranking-mobile-label" aria-hidden="true">Best time</span><strong>{row.fastestPassMs === null ? "—" : formatPassDuration(row.fastestPassMs)}</strong></td>
                    <td role="cell"><span className="ranking-mobile-label" aria-hidden="true">Passes</span>{row.passedCount}</td>
                    <td role="cell"><span className="ranking-mobile-label" aria-hidden="true">Avg. accuracy</span>{row.avgAccuracy}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {pageCount > 1 && <nav className="ranking-pagination" aria-label="Standings pages">
          {page > 1 && <Link prefetch={false} href={pageHref(page - 1) + "#rank-standings"}><ChevronLeft size={17} aria-hidden="true" /> Previous</Link>}
          <span>Page {page} of {pageCount}</span>
          {page < pageCount && <Link prefetch={false} href={pageHref(page + 1) + "#rank-standings"}>Next <ChevronRight size={17} aria-hidden="true" /></Link>}
        </nav>}
      </section>
    </div>
  );
}
