"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, GraduationCap } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { StudentSearch, useStudentSearch } from "@/components/ui/student-search";

interface TeacherStudentRow {
  id: string;
  name: string;
  contactNumber: string | null;
  currentLevel: { name: string } | null;
  academicLevel: { id: string; name: string } | null;
  group: { id: string; name: string };
}

export function TeacherStudentDirectory({ students, groups }: {
  students: TeacherStudentRow[];
  groups: { id: string; name: string }[];
}) {
  const [group, setGroup] = useState("");
  const [level, setLevel] = useState("");
  const levels = useMemo(() =>
    [...new Map(students.flatMap(({ academicLevel }) => academicLevel ? [[academicLevel.id, academicLevel] as const] : [])).values()]
      .sort((a, b) => a.name.localeCompare(b.name)),
  [students]);
  const matches = useMemo(() =>
    students.filter((student) =>
      (!group || student.group.id === group) &&
      (!level || (student.academicLevel?.id ?? "unassigned") === level)),
  [students, group, level],
  );
  const { query, setQuery, filteredStudents } = useStudentSearch(matches);

  if (!students.length) {
    return <EmptyState icon={GraduationCap} title="No students yet" description="Open an assigned group to add students." />;
  }

  function clear() {
    setQuery("");
    setGroup("");
    setLevel("");
  }

  return (
    <section className="tv7-directory" aria-label="Student directory">
      <div className="tv7-directory-tools">
        <StudentSearch id="teacher-students-search" query={query} onQueryChange={setQuery} resultCount={filteredStudents.length} totalCount={matches.length} placeholder="Name or contact number" />
        <div className="tv7-filter-fields">
          <label>Group
            <select data-filtered={group ? "" : undefined} value={group} onChange={(event) => setGroup(event.target.value)}>
              <option value="">All groups</option>
              {groups.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>Academic level
            <select data-filtered={level ? "" : undefined} value={level} onChange={(event) => setLevel(event.target.value)}>
              <option value="">All levels</option>
              {levels.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              <option value="unassigned">Unassigned</option>
            </select>
          </label>
        </div>
      </div>
      {filteredStudents.length ? (
        <ul className="tv7-student-list">
          {filteredStudents.map((student) => (
            <li key={student.id}>
              <Link className="tv7-student-link" href={`/teacher/groups/${student.group.id}/students/${student.id}`}>
                <span className="tv7-initials" aria-hidden="true">
                  {student.name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase()}
                </span>
                <span className="tv7-student-name"><strong dir="auto">{student.name}</strong><small dir="auto">{student.group.name}</small></span>
                <span className="tv7-student-level">
                  <strong>{student.academicLevel?.name ?? "Academic level unassigned"}</strong>
                  {student.currentLevel && <small>Practice · {student.currentLevel.name}</small>}
                </span>
                <ChevronRight aria-hidden="true" />
                <span className="sr-only">View progress</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <div className="tv7-empty"><p>No students match these filters.</p><button type="button" className="tv7-secondary" onClick={clear}>Clear filters</button></div>}
    </section>
  );
}
