"use client";

import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { matchesStudentName } from "@/lib/student-search";

type AssignmentFilter = "all" | "unassigned";

export interface AdminGroupDirectoryEntry {
  id: string;
  name: string;
  teachers: string[];
  students: number;
}

export function AdminGroupDirectory({ groups, initialFilter }: {
  groups: AdminGroupDirectoryEntry[];
  initialFilter: AssignmentFilter;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(initialFilter);
  const unassigned = groups.filter((group) => group.teachers.length === 0).length;
  const results = groups.filter((group) =>
    (filter === "all" || !group.teachers.length) &&
    (matchesStudentName(group.name, query) || group.teachers.some((teacher) => matchesStudentName(teacher, query))),
  );

  return (
    <section className="mt-5 space-y-4" aria-label="Group directory">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[2_1_15rem] space-y-1.5">
          <Label htmlFor="group-directory-search">Search groups</Label>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="group-directory-search" type="search" autoComplete="off" placeholder="Group or teacher name" className="h-11 pl-9 text-base" value={query} onChange={(event) => setQuery(event.target.value)} />
          </div>
        </div>
        <div className="min-w-0 flex-[1_1_12rem] space-y-1.5">
          <Label htmlFor="group-assignment-filter">Teacher assignment</Label>
          <select
            id="group-assignment-filter"
            className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base"
            value={filter}
            onChange={(event) => setFilter(event.target.value === "unassigned" ? "unassigned" : "all")}
          >
            <option value="all">All groups ({groups.length})</option>
            <option value="unassigned">No teacher assigned ({unassigned})</option>
          </select>
        </div>
      </div>
      <p className="text-sm text-muted-foreground" role="status">
        {results.length === groups.length ? `${groups.length} groups` : `${results.length} of ${groups.length} groups shown`}
      </p>
      {results.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {results.map((group) => (
            <li key={group.id} className="grid min-w-0 gap-x-6 p-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">
                  <Link href={`/admin/groups/${group.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-sm break-words hover:underline">
                    <span className="min-w-0 wrap-anywhere">{group.name}</span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </h2>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {group.teachers.join(", ") || "No teacher assigned"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:justify-end">
                <Link href={`/admin/groups/${group.id}/students`} className="inline-flex min-h-11 items-center rounded-sm font-medium hover:underline">
                  {group.students} {group.students === 1 ? "student" : "students"}
                </Link>
                <Link href={`/admin/groups/${group.id}/settings`} className="inline-flex min-h-11 items-center rounded-sm font-medium hover:underline">
                  Settings<span className="sr-only"> for {group.name}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-sm">{query.trim() ? "No groups match your search." : "Every group has a teacher assigned."}</p>
          <button
            type="button"
            className="mt-1 min-h-11 rounded-sm text-sm font-medium underline underline-offset-4"
            onClick={() => { setQuery(""); setFilter("all"); }}
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
