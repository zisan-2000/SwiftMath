"use client";

import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  StudentSearch,
  useStudentSearch,
} from "@/components/ui/student-search";

interface AdminGroupStudent {
  id: string;
  name: string;
  email: string;
  contactNumber: string | null;
  isActive: boolean;
  academicLevel: { name: string } | null;
  currentLevel: { name: string } | null;
}

export function AdminGroupStudentsList({
  students,
}: {
  students: AdminGroupStudent[];
}) {
  const { query, setQuery, filteredStudents } = useStudentSearch(students);

  if (students.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          icon={Users}
          title="No students yet"
          description="Add students from the institute roster and assign them to this group."
          action={
            <Button asChild>
              <Link href="/admin/students">Go to institute roster</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <>
      <div className="border-b border-border p-4">
        <StudentSearch
          id="admin-group-students-search"
          query={query}
          onQueryChange={setQuery}
          resultCount={filteredStudents.length}
          totalCount={students.length}
        />
      </div>
      {filteredStudents.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-muted-foreground">
          No students match “{query.trim()}”.
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {filteredStudents.map((student) => (
            <li
              key={student.id}
              className="grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:px-5"
            >
              <div className="min-w-0">
                <Link
                  href={`/admin/students/${student.id}`}
                  className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm font-medium text-foreground hover:underline"
                >
                  <span className="min-w-0 wrap-anywhere">{student.name}</span>
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                </Link>
                <p className="text-sm text-muted-foreground wrap-anywhere">
                  {student.email}
                </p>
                {student.contactNumber ? (
                  <p className="text-sm text-muted-foreground wrap-anywhere">
                    {student.contactNumber}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <dl className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Academic Level</dt>
                    <dd className="wrap-anywhere">{student.academicLevel?.name ?? "Unassigned"}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Practice Sub-level</dt>
                    <dd className="wrap-anywhere">{student.currentLevel?.name ?? "Unassigned"}</dd>
                  </div>
                </dl>
                {!student.isActive && <Badge variant="muted">Inactive</Badge>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
