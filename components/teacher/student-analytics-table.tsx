"use client";

import Link from "next/link";

import type { GroupStudentPracticeSummary } from "@/lib/group-analytics";
import { formatSpeedDuration } from "@/lib/practice-speed";
import {
  StudentSearch,
  useStudentSearch,
} from "@/components/ui/student-search";

export function StudentAnalyticsTable({
  groupId,
  rows,
}: {
  groupId: string;
  rows: GroupStudentPracticeSummary[];
}) {
  const { query, setQuery, filteredStudents } = useStudentSearch(rows);

  return (
    <div className="tv7-directory">
      <div className="tv7-directory-tools">
        <StudentSearch id="student-analytics-search" query={query} onQueryChange={setQuery}
          resultCount={filteredStudents.length} totalCount={rows.length} />
      </div>
      <ul className="tv7-ledger">
        {filteredStudents.map((row) => (
          <li key={row.studentId} className="tv7-work-row tv7-number">
            <Link href={`/teacher/groups/${groupId}/students/${row.studentId}`} className="inline-flex min-h-12 items-center text-base font-semibold">{row.name}</Link>
            <p>{row.sessions} finished · {row.retries} retries</p>
            <p>Pass rate {row.sessions ? `${row.passRate}%` : "—"} · Accuracy {row.sessions ? `${row.avgAccuracy}%` : "—"}</p>
            <p>Fastest {formatSpeedDuration(row.fastestPassMs)} · Average {formatSpeedDuration(row.avgPassMs)}</p>
          </li>
        ))}
      </ul>
      {!filteredStudents.length && <p className="tv7-empty">No students match your search.</p>}
    </div>
  );
}
