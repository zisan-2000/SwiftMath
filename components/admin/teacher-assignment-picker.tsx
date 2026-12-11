"use client";
import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface TeacherOption {
  id: string;
  name: string;
  email: string;
  isActive?: boolean;
}

/** Search is local and immediate. Hidden fields submit the complete selection,
 * including teachers currently hidden by the search filter. */
export function TeacherAssignmentPicker({
  teachers,
  defaultTeacherIds = [],
  readOnly = false,
}: {
  teachers: TeacherOption[];
  defaultTeacherIds?: string[];
  readOnly?: boolean;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set(defaultTeacherIds));
  const selectedTeachers = teachers.filter((teacher) => selected.has(teacher.id));
  const search = query.trim().toLocaleLowerCase();
  const visible = teachers.filter(
    (t) =>
      t.name.toLocaleLowerCase().includes(search) ||
      t.email.toLocaleLowerCase().startsWith(search),
  );
  function toggle(teacherId: string) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(teacherId)) next.delete(teacherId);
      else next.add(teacherId);
      return next;
    });
  }
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <label htmlFor={id} className="text-sm font-medium">Search teachers</label>
        {!readOnly && (
          <Button type="button" variant="ghost" className="min-h-11" disabled={!selected.size} onClick={() => setSelected(new Set())}>
            Clear all
          </Button>
        )}
      </div>
      <Input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoComplete="off"
        className="h-11 text-base"
        placeholder="Search teachers by name or email…"
      />
      {[...selected].map((teacherId) => (
        <input
          key={teacherId}
          type="hidden"
          name="teacherIds"
          value={teacherId}
        />
      ))}
      <div className="rounded-lg bg-muted/50 p-2.5">
        <p className="text-sm font-medium" role="status">{selected.size} selected</p>
        {!!selectedTeachers.length && (
          <ul aria-label="Selected teachers" className="mt-1 flex flex-wrap gap-1.5">
            {selectedTeachers.map((teacher) => (
              <li className="min-w-0 rounded-md border border-border bg-card px-2 py-1 text-sm wrap-anywhere" key={teacher.id}>
                {teacher.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div
        className="max-h-52 space-y-1 overflow-y-auto rounded-md border p-2"
        role="group"
        aria-label="Teachers available for assignment"
      >
        {visible.map((teacher) => (
          <label
            key={teacher.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-accent"
          >
            <input
              type="checkbox"
              checked={selected.has(teacher.id)}
              disabled={
                readOnly ||
                (teacher.isActive === false && !selected.has(teacher.id))
              }
              onChange={() => toggle(teacher.id)}
              className="size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 text-sm">
              <span className="block font-medium wrap-anywhere">
                {teacher.name}
                {teacher.isActive === false ? " (disabled)" : ""}
              </span>
              <span className="block text-xs text-muted-foreground wrap-anywhere">
                {teacher.email}
              </span>
            </span>
          </label>
        ))}
        {!visible.length && (
          <p className="p-3 text-sm text-muted-foreground">
            {teachers.length ? "No matching teachers." : "No teachers available."}
          </p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{readOnly
        ? "Teacher assignments are read-only for your account."
        : "Removing a teacher revokes their current group access. A group can be left unassigned."}</p>
    </div>
  );
}
