import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, GraduationCap } from "lucide-react";
import { DEFAULT_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { PERMISSIONS } from "@/lib/permissions";
import { listInstituteGroups, listInstituteStudents, listLevels } from "@/server/admin";
import { loadAdminPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { BackLink } from "@/components/nav/back-link";
import { AddStudentDialog } from "@/components/admin/add-student-dialog";
import { ExportStudentsButton } from "@/components/admin/export-students-button";
import { PeopleDirectoryFilters } from "@/components/admin/people-directory-filters";
import { PeopleSectionNav } from "@/components/admin/people-section-nav";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationNav, pageHref } from "@/components/ui/pagination-nav";

export const metadata: Metadata = { title: "Students" };
const LIST_PATH = "/admin/students";

export default async function AdminStudentsPage({ searchParams }: {
  searchParams: Promise<{ page?: string; q?: string | string[]; group?: string; status?: string }>;
}) {
  const { admin, institute } = await loadAdminPageContext();
  const [params, groups, mayCreate, mayExport] = await Promise.all([
    searchParams,
    listInstituteGroups(admin.instituteId),
    can(admin, PERMISSIONS.STUDENT_CREATE),
    can(admin, PERMISSIONS.STUDENT_EXPORT),
  ]);
  const page = parsePageParam(params.page);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "active" || params.status === "disabled" ? params.status : undefined;
  const group = params.group === "unassigned" || groups.some((item) => item.id === params.group)
    ? params.group
    : undefined;
  const [roster, levels] = await Promise.all([
    listInstituteStudents(admin.instituteId, page, q, DEFAULT_PAGE_SIZE, {
      active: status ? status === "active" : undefined,
      groupId: group === "unassigned" ? null : group,
    }),
    mayCreate ? listLevels(admin.instituteId) : [],
  ]);

  const query = { q: q || undefined, status, group };
  const filtered = Boolean(q || status || group);
  if (page > roster.totalPages) redirect(pageHref(LIST_PATH, roster.totalPages, query));

  return (
    <AdminPageShell
      user={admin}
      institute={institute}
      title="Students"
      subtitle="Find students, review progress, and manage accounts."
      actions={(mayCreate || mayExport) && (
        <div className="flex flex-wrap items-center gap-2">
          {mayCreate && <AddStudentDialog
            groups={groups.map((item) => ({
              id: item.id,
              name: item.name,
              teacherName: item.teacherAssignments.map(({ teacher }) => teacher.name).join(", ") || "Unassigned",
            }))}
            levels={levels.map(({ id, orderIndex, name }) => ({ id, orderIndex, name }))}
          />}
          {mayExport && <ExportStudentsButton />}
        </div>
      )}
    >
      <BackLink href="/admin">Admin dashboard</BackLink>
      <PeopleSectionNav current="students" />
      <section aria-label="Student directory" className="space-y-3">
        <PeopleDirectoryFilters
          basePath={LIST_PATH}
          values={query}
          searchLabel="Search by name or contact number"
          groups={groups.map(({ id, name }) => ({ id, name }))}
        />
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
          <p className="text-sm text-muted-foreground" role="status">{roster.total} {roster.total === 1 ? "student" : "students"}</p>
        </div>
        {roster.items.length ? (
          <div className="rounded-xl border border-border bg-card">
            <ul className="divide-y divide-border">
              {roster.items.map((student) => (
                <li key={student.id} className="grid gap-2 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <Link href={`/admin/students/${student.id}`} className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-sm font-semibold hover:underline">
                        <span className="min-w-0 wrap-anywhere">{student.name}</span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                      {!student.isActive && <Badge variant="muted">Disabled</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground wrap-anywhere">{student.email}</p>
                    {student.contactNumber && <p className="text-sm text-muted-foreground">{student.contactNumber}</p>}
                  </div>
                  <dl className="flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-sm">
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Group</dt>
                      <dd className="wrap-anywhere">{student.group
                        ? <Link href={`/admin/groups/${student.group.id}`} className="rounded-sm hover:underline">{student.group.name}</Link>
                        : "Unassigned"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Academic Level</dt>
                      <dd className="wrap-anywhere">{student.academicLevel?.name ?? "Unassigned"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Practice Sub-level</dt>
                      <dd className="wrap-anywhere">{student.currentLevel?.name ?? "Unassigned"}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
            <PaginationNav basePath={LIST_PATH} page={roster.page} pageSize={roster.pageSize} total={roster.total} totalPages={roster.totalPages} query={query} />
          </div>
        ) : (
          <EmptyState
            icon={GraduationCap}
            title={filtered ? "No matching students" : "No students yet"}
            description={filtered ? "Try a different search or clear the filters." : mayCreate ? "Add a student to an institute group." : "Your institute has no student accounts."}
          />
        )}
      </section>
    </AdminPageShell>
  );
}
