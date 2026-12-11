"use client";

import Link from "next/link";

import type { ClassPerformanceRankingRow } from "@/lib/class-performance";
import {
  StudentSearch,
  useStudentSearch,
} from "@/components/ui/student-search";

export function ClassPerformanceRankingTable({
  groupId,
  rows,
}: {
  groupId: string;
  rows: ClassPerformanceRankingRow[];
}) {
  const { query, setQuery, filteredStudents } = useStudentSearch(rows);

  return (
    <>
      <div className="border-b border-border p-4">
        <StudentSearch
          id="class-performance-ranking-search"
          query={query}
          onQueryChange={setQuery}
          resultCount={filteredStudents.length}
          totalCount={rows.length}
        />
      </div>
      <ol className="tv7-ledger" aria-label="Class ranking">
        {filteredStudents.map((row) => (
          <li key={row.studentId} className="tv7-work-row">
            <div className="tv7-workspace-summary">
              <Link href={`/teacher/groups/${groupId}/students/${row.studentId}`} className="inline-flex min-h-12 items-center font-semibold">#{row.rank} · {row.name}</Link>
              <strong className="tv7-status" aria-label={`${row.percentage}% class performance`}>{row.percentage}%</strong>
            </div>
            <p className="tv7-number">{row.totalMark}/{row.totalMaximumMark} marks · {row.classCount} classes · {row.presentCount} present · {row.absentCount} absent</p>
          </li>
        ))}
      </ol>
      {filteredStudents.length === 0 && <p className="tv7-empty">No students match your search.</p>}
    </>
  );
}
