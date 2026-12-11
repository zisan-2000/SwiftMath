"use client";

import Link from "next/link";
import { Users } from "lucide-react";

import { resetStudentPasswordAction } from "@/app/teacher/groups/[groupId]/actions";
import { AddStudentDialog } from "@/components/teacher/add-student-dialog";
import { AssignLevelForm } from "@/components/teacher/assign-level-form";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { EmptyState } from "@/components/ui/empty-state";
import {
  StudentSearch,
  useStudentSearch,
} from "@/components/ui/student-search";

interface GroupStudent {
  id: string;
  name: string;
  contactNumber: string | null;
  currentLevelId: string | null;
  currentLevel: { name: string } | null;
  academicLevel: { name: string } | null;
}

interface LevelOption {
  id: string;
  orderIndex: number;
  name: string;
}

export function GroupStudentsList({
  groupId,
  students,
  levels,
  mayAdd,
  mayAssign,
  mayReset,
}: {
  groupId: string;
  students: GroupStudent[];
  levels: LevelOption[];
  mayAdd: boolean;
  mayAssign: boolean;
  mayReset: boolean;
}) {
  const { query, setQuery, filteredStudents } = useStudentSearch(students);

  if (students.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          icon={Users}
          title="No students yet"
          description={mayAdd ? "Add a student to start your roster." : "Students will appear once enrolled."}
          action={mayAdd ? <AddStudentDialog groupId={groupId} /> : undefined}
        />
      </div>
    );
  }

  return (
    <div className="tv7-directory">
      <div className="tv7-directory-tools">
        <StudentSearch
          id="teacher-group-students-search"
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
        <ul className="tv7-ledger">
          {filteredStudents.map((student) => (
            <li
              key={student.id}
              className="tv7-work-row"
            >
              <div className="min-w-0">
                <Link
                  href={`/teacher/groups/${groupId}/students/${student.id}`}
                  className="inline-flex min-h-12 items-center font-semibold hover:underline underline-offset-4"
                  dir="auto"
                >
                  {student.name}
                </Link>
                {student.currentLevel ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Practice level: {student.currentLevel.name}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted-foreground">
                  Academic Level: {student.academicLevel?.name ?? "Unassigned"}
                </p>
              </div>

              {(mayAssign || mayReset) && <details className="tv7-disclosure mt-2">
                <summary>Manage {student.name}</summary>
                <div className="tv7-work-stack">
                {mayAssign && <AssignLevelForm
                  groupId={groupId}
                  studentId={student.id}
                  currentLevelId={student.currentLevelId}
                  levels={levels}
                />}
                {mayReset && <ResetPasswordForm
                  action={resetStudentPasswordAction.bind(null, student.id)}
                />}
                </div>
              </details>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
