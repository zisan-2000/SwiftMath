"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DirectoryFields = { q?: string; status?: string; group?: string };

export function PeopleDirectoryFilters({ basePath, values, searchLabel, groups }: {
  basePath: string;
  values: DirectoryFields;
  searchLabel: string;
  groups?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    function restore() {
      clearTimeout(timer.current);
      const query = new URLSearchParams(window.location.search);
      for (const name of ["q", "status", "group"]) {
        const field = form.current?.elements.namedItem(name);
        if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
          field.value = query.get(name) ?? "";
        }
      }
    }

    window.addEventListener("popstate", restore);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  function navigate(method: "push" | "replace") {
    clearTimeout(timer.current);
    if (!form.current) return;
    const fields = new FormData(form.current);
    const params = new URLSearchParams();
    for (const [name, value] of fields) {
      if (typeof value === "string" && value.trim()) params.set(name, value.trim());
    }
    const query = params.toString();
    startTransition(() => router[method](query ? basePath + "?" + query : basePath, { scroll: false }));
  }

  return (
    <form
      action={basePath}
      ref={form}
      onSubmit={(event) => { event.preventDefault(); navigate("push"); }}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="min-w-0 flex-[2_1_16rem] space-y-1.5">
        <Label htmlFor="people-search">{searchLabel}</Label>
        <div className="relative">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="people-search"
            name="q"
            type="search"
            autoComplete="off"
            defaultValue={values.q ?? ""}
            maxLength={100}
            className="h-11 pl-9 text-base"
            onChange={() => {
              clearTimeout(timer.current);
              timer.current = setTimeout(() => navigate("replace"), 250);
            }}
          />
        </div>
      </div>
      {groups && (
        <div className="min-w-0 flex-[1_1_10rem] space-y-1.5">
          <Label htmlFor="people-group">Group</Label>
          <select id="people-group" name="group" defaultValue={values.group ?? ""} className="h-11 w-full rounded-md border border-input bg-background px-2.5 text-base">
            <option value="">All groups</option>
            <option value="unassigned">Unassigned</option>
            {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
          </select>
        </div>
      )}
      <div className="min-w-0 flex-[1_1_8rem] space-y-1.5">
        <Label htmlFor="people-status">Account status</Label>
        <select id="people-status" name="status" defaultValue={values.status ?? ""} className="h-11 w-full rounded-md border border-input bg-background px-2.5 text-base">
          <option value="">All accounts</option>
          <option value="active">Active</option>
          <option value="disabled">Disabled</option>
        </select>
      </div>
      <Button type="submit" variant="outline" className="min-h-11">Apply filters</Button>
      {(values.q || values.status || values.group) && (
        <Button type="button" variant="ghost" className="min-h-11" onClick={() => {
          clearTimeout(timer.current);
          for (const field of Array.from(form.current?.elements ?? [])) {
            if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = "";
          }
          startTransition(() => router.push(basePath, { scroll: false }));
        }}>
          Clear filters
        </Button>
      )}
      <span role="status" className="sr-only">{pending ? "Updating directory" : ""}</span>
    </form>
  );
}
