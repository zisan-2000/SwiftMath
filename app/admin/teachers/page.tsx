import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Users } from "lucide-react";
import { DEFAULT_PAGE_SIZE, parsePageParam } from "@/lib/pagination";
import { PERMISSIONS } from "@/lib/permissions";
import { listInstituteTeachers } from "@/server/admin";
import { loadAdminPageContext } from "@/server/admin-page";
import { can } from "@/server/permissions";
import { AdminPageShell } from "@/components/admin/admin-page-shell";
import { BackLink } from "@/components/nav/back-link";
import { AddTeacherDialog } from "@/components/admin/add-teacher-dialog";
import { PeopleDirectoryFilters } from "@/components/admin/people-directory-filters";
import { PeopleSectionNav } from "@/components/admin/people-section-nav";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationNav, pageHref } from "@/components/ui/pagination-nav";

export const metadata: Metadata = { title: "Teachers" };
const LIST_PATH = "/admin/teachers";

export default async function AdminTeachersPage({ searchParams }: {
  searchParams: Promise<{ page?: string; q?: string | string[]; status?: string }>;
}) {
  const { admin, institute } = await loadAdminPageContext();
  const params = await searchParams;
  const page = parsePageParam(params.page);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = params.status === "active" || params.status === "disabled" ? params.status : undefined;
  const [roster, mayCreate] = await Promise.all([
    listInstituteTeachers(admin.instituteId, page, DEFAULT_PAGE_SIZE, { search: q, active: status ? status === "active" : undefined }),
    can(admin, PERMISSIONS.TEACHER_CREATE),
  ]);
  const query = { q: q || undefined, status };
  const filtered = Boolean(q || status);
  if (page > roster.totalPages) redirect(pageHref(LIST_PATH, roster.totalPages, query));

  return (
    <AdminPageShell
      user={admin}
      institute={institute}
      title="Teachers"
      subtitle="Find teachers, view their groups, and manage account access."
      actions={mayCreate ? <AddTeacherDialog /> : undefined}
    >
      <BackLink href="/admin">Admin dashboard</BackLink>
      <PeopleSectionNav current="teachers" />
      <section aria-label="Teacher directory" className="space-y-3">
        <PeopleDirectoryFilters basePath={LIST_PATH} values={query} searchLabel="Search by name or email" />
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
          <p className="text-sm text-muted-foreground" role="status">{roster.total} {roster.total === 1 ? "teacher" : "teachers"}</p>
        </div>
        {roster.items.length ? (
          <div className="rounded-xl border border-border bg-card">
            <ul className="divide-y divide-border">
              {roster.items.map((teacher) => (
                <li key={teacher.id} className="grid items-center gap-2 p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <Link href={`/admin/teachers/${teacher.id}`} className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-sm font-semibold hover:underline">
                        <span className="min-w-0 wrap-anywhere">{teacher.name}</span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      </Link>
                      {!teacher.isActive && <Badge variant="muted">Disabled</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground wrap-anywhere">{teacher.email}</p>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {teacher._count.groupAssignments} assigned {teacher._count.groupAssignments === 1 ? "group" : "groups"}
                  </span>
                </li>
              ))}
            </ul>
            <PaginationNav basePath={LIST_PATH} page={roster.page} pageSize={roster.pageSize} total={roster.total} totalPages={roster.totalPages} query={query} />
          </div>
        ) : (
          <EmptyState icon={Users} title={filtered ? "No matching teachers" : "No teachers yet"} description={filtered ? "Try a different search or clear the filters." : mayCreate ? "Add a teacher account for your institute." : "Your institute has no teacher accounts."} />
        )}
      </section>
    </AdminPageShell>
  );
}
