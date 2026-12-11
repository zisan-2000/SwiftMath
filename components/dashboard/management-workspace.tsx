"use client";

import { useState } from "react";
import {
  Bell,
  BookMarked,
  Boxes,
  GraduationCap,
  Layers,
  Search,
  ScrollText,
  Users,
} from "lucide-react";
import { ActionWorkspace, type WorkspaceAction } from "./dashboard-primitives";

const categories = [
  { id: "all", label: "All tools" },
  { id: "people", label: "People" },
  { id: "curriculum", label: "Curriculum" },
  { id: "operations", label: "Operations" },
] as const;

/** Filter tools, not student records: all destinations keep their existing guards. */
export function ManagementWorkspace({
  canViewReports,
}: { canViewReports: boolean }) {
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const actions: (WorkspaceAction & { category: string; keywords: string })[] =
    [
      {
        href: "/admin/teachers",
        label: "Teaching team",
        description: "Teacher accounts and permissions",
        icon: Users,
        category: "people",
        keywords: "teachers staff",
      },
      {
        href: "/admin/students",
        label: "Students",
        description: "Accounts, groups & academic levels",
        icon: GraduationCap,
        category: "people",
        keywords: "learners",
      },
      {
        href: "/admin/groups",
        label: "Groups",
        description: "Classes & teacher assignments",
        icon: Boxes,
        category: "people",
        keywords: "classes",
      },
      {
        href: "/admin/levels",
        label: "Practice curriculum",
        description: "Sub-levels & question banks",
        icon: Layers,
        category: "curriculum",
        keywords: "levels questions",
      },
      {
        href: "/admin/academic-levels",
        label: "Academic levels",
        description: "Teacher-controlled main levels",
        icon: BookMarked,
        category: "curriculum",
        keywords: "main level",
      },
      {
        href: "/admin/notifications",
        label: "Notifications",
        description: "Institute updates",
        icon: Bell,
        category: "operations",
        keywords: "updates alerts",
      },
      ...(canViewReports
        ? [
            {
              href: "/admin/reports",
              label: "Reports",
              description: "Filter, compare & export",
              icon: ScrollText,
              category: "operations",
              keywords: "pdf print analytics",
            },
          ]
        : []),
    ];
  const search = query.trim().toLowerCase();
  const filtered = actions.filter(
    (action) =>
      (category === "all" || action.category === category) &&
      `${action.label} ${action.description} ${action.keywords}`
        .toLowerCase()
        .includes(search),
  );
  return (
    <div>
      <div className="mb-3 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filter management tools"
        >
          {categories.map((item) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={category === item.id}
              onClick={() => setCategory(item.id)}
              className={`min-h-11 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${category === item.id ? "border-primary/20 bg-primary/10 text-primary" : "border-transparent text-muted-foreground hover:bg-accent"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="relative block min-w-0 xl:w-56">
          <span className="sr-only">Find a management tool</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a tool…"
            className="h-11 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {filtered.length} management tools available
      </p>
      {filtered.length ? (
        <ActionWorkspace actions={filtered} />
      ) : (
        <div className="dashboard-panel">
          <p className="text-sm font-medium">No matching tools</p>
          <p className="dashboard-description">
            Try another name or clear your filters.
          </p>
          <button
            type="button"
            className="dashboard-text-link mt-3 min-h-9"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
