import { Medal, Trophy } from "lucide-react";
import { formatPassDuration, type RankedLeaderboardRow } from "@/lib/ranking";
import { StudentRankArt } from "./student-illustrations";

type StudentStanding = RankedLeaderboardRow & { instituteName?: string };

export function StudentRankSummary({
  standing,
  total,
  step,
}: {
  standing: StudentStanding | undefined;
  total: number;
  step?: string;
}) {
  return (
    <section
      className={step ? "sv-rank-summary sv-rank-global" : "sv-rank-summary"}
      aria-labelledby="my-standing"
    >
      <div>
        <h2 id="my-standing">
          {step ? "Your global position" : "Your institute position"}
        </h2>
        {step && <p>{step}</p>}
        {standing ? (
          <>
            <p className="sv-rank-number">#{standing.rank}</p>
            <p>Out of {total} qualifying learners</p>
          </>
        ) : (
          <>
            <p className="sv-rank-unlisted">Not ranked yet</p>
            <p>
              {total > 0
                ? `${total} learners qualify in this view.`
                : "There are no qualifying scores in this view yet."}
            </p>
          </>
        )}
      </div>
      {step ? (
        <StudentRankArt />
      ) : (
        <Trophy className="sv-rank-trophy" aria-hidden="true" />
      )}
    </section>
  );
}

export function StudentStandings({
  rows,
  studentId,
  showInstitute = false,
}: {
  rows: StudentStanding[];
  studentId: string;
  showInstitute?: boolean;
}) {
  return (
    <section aria-labelledby="student-standings-title" className="sv-standings">
      <h2 id="student-standings-title">Standings</h2>
      <ol>
        {rows.map((row) => {
          const isMe = studentId === row.studentId;
          return (
            <li key={row.studentId} data-current={isMe}>
              <div className="sv-standing-place">
                {row.rank <= 3 && <Medal size={17} aria-hidden="true" />}
                <span className="sr-only">Rank </span>
                {row.rank}
              </div>
              <div className="sv-standing-name">
                <h3>
                  {row.name}
                  {isMe && <span>You</span>}
                </h3>
                <p>
                  {row.levelName ?? "Level not listed"}
                  {showInstitute && row.instituteName
                    ? ` · ${row.instituteName}`
                    : ""}
                </p>
              </div>
              <dl>
                <div>
                  <dt>Best time</dt>
                  <dd>
                    {row.fastestPassMs != null
                      ? formatPassDuration(row.fastestPassMs)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt>Passed</dt>
                  <dd>{row.passedCount}</dd>
                </div>
                <div>
                  <dt>Avg. accuracy</dt>
                  <dd>{row.avgAccuracy}%</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
