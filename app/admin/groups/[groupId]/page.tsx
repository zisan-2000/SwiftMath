import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { loadAdminGroupPageContext } from "@/server/admin-page";
import { AdminGroupShell } from "@/components/admin/admin-group-shell";

export async function generateMetadata({ params }: {
  params: Promise<{ groupId: string }>;
}): Promise<Metadata> {
  const { groupId } = await params;
  const { group } = await loadAdminGroupPageContext(groupId);
  return { title: group.name };
}

export default async function AdminGroupOverviewPage({ params }: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  const { admin, institute, group } = await loadAdminGroupPageContext(groupId);
  const base = `/admin/groups/${groupId}`;
  const activeStudents = group.students.filter((student) => student.isActive).length;
  const totals = [
    ["Students", group._count.students],
    ["Active students", activeStudents],
    ["Assigned teachers", group.teacherAssignments.length],
  ] as const;

  return (
    <AdminGroupShell
      user={admin}
      institute={institute}
      groupId={groupId}
      groupName={group.name}
      subtitle="Group overview"
    >
      <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card">
        {totals.map(([label, value]) => (
          <div className="min-w-0 p-3.5 sm:p-5" key={label}>
            <dt className="text-sm text-muted-foreground wrap-anywhere">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums wrap-anywhere">{value.toLocaleString("en")}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <section aria-labelledby="group-teachers" className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="group-teachers" className="font-semibold">Assigned teachers</h2>
            <Link className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium hover:underline" href={base + "/settings"}>
              Group settings
            </Link>
          </div>
          {group.teacherAssignments.length ? (
            <ul className="divide-y divide-border">
              {group.teacherAssignments.map(({ teacher }) => (
                <li key={teacher.id}>
                  <Link
                    href={`/admin/teachers/${teacher.id}`}
                    className="flex min-h-11 items-center gap-2 rounded-sm py-1 text-sm hover:underline"
                  >
                    <span className="min-w-0 flex-1 wrap-anywhere">{teacher.name}</span>
                    {!teacher.isActive && <span className="text-muted-foreground">Inactive</span>}
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">No teacher assigned.</p>}
        </section>
        <section aria-labelledby="group-roster" className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h2 id="group-roster" className="font-semibold">Student roster</h2>
            <Link className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium hover:underline" href={base + "/students"}>
              View all students
            </Link>
          </div>
          {group.students.length ? (
            <ul className="divide-y divide-border">
              {group.students.slice(0, 3).map((student) => (
                <li key={student.id}>
                  <Link className="flex min-h-11 items-center gap-2 rounded-sm py-1 text-sm hover:underline" href={`/admin/students/${student.id}`}>
                    <span className="min-w-0 flex-1 wrap-anywhere">{student.name}</span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted-foreground">No students in this group.</p>}
        </section>
      </div>
    </AdminGroupShell>
  );
}
