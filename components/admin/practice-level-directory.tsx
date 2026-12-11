"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { matchesStudentName } from "@/lib/student-search";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface PracticeLevelDirectoryEntry {
  id: string;
  name: string;
  orderIndex: number;
  operation: string;
  questions: number;
  seconds: number;
  passAccuracy: number;
  students: number;
  bankOnly: boolean;
  archived: boolean;
}

export function PracticeLevelDirectory({ levels }: { levels: PracticeLevelDirectoryEntry[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const results = levels.filter((level) =>
    (status === "all" || level.archived === (status === "archived")) &&
    (matchesStudentName(level.name, query) || matchesStudentName(level.operation, query)),
  );

  return (
    <section className="space-y-3" aria-label="Practice sub-level directory">
      <div className="flex flex-wrap gap-3">
        <div className="min-w-0 flex-[2_1_14rem] space-y-1.5">
          <Label htmlFor="sub-level-search">Search sub-levels</Label>
          <Input id="sub-level-search" type="search" className="h-11 text-base"
            value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" placeholder="Name or operation"
          />
        </div>
        <div className="min-w-0 flex-[1_1_9rem] space-y-1.5">
          <Label htmlFor="sub-level-status">Status</Label>
          <select id="sub-level-status" value={status} onChange={(event) => setStatus(event.target.value)}
            className="h-11 w-full rounded-md border border-input bg-background px-3 text-base"
          >
            <option value="all">All sub-levels</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>
      <p role="status" className="text-sm text-muted-foreground">{results.length} of {levels.length} sub-levels</p>
      {results.length === 0 ? <p className="rounded-lg border border-border bg-card p-4 text-sm">No matching practice sub-levels.</p> : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {results.map((level) => (
            <li key={level.id} className="grid min-w-0 gap-x-4 gap-y-2 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-x-2">
                  <Link href={`/admin/levels/${level.id}`} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm font-semibold hover:underline">
                    <span className="text-sm tabular-nums text-muted-foreground">{level.orderIndex}.</span>
                    <span className="min-w-0 wrap-anywhere">{level.name}</span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                  {level.archived && <Badge variant="outline">Archived</Badge>}
                  {level.bankOnly && <Badge variant="outline">Bank-only</Badge>}
                </h2>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span>{level.operation}</span><span>{level.questions} questions</span>
                  <span>{level.seconds}s</span><span>{level.passAccuracy}% pass accuracy</span>
                  <span>{level.students} {level.students === 1 ? "student" : "students"}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4">
                <Link href={`/admin/levels/${level.id}/questions`} className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium hover:underline">
                  Question bank<span className="sr-only"> for {level.name}</span>
                </Link>
                <Link href={`/admin/levels/${level.id}/settings`} className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium hover:underline">
                  Settings<span className="sr-only"> for {level.name}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
