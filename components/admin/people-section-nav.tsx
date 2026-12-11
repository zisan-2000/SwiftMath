import Link from "next/link";

export function PeopleSectionNav({ current }: { current: "students" | "teachers" }) {
  return (
    <nav aria-label="People sections" className="mb-4 flex flex-wrap gap-x-3 border-b border-border">
      {(["students", "teachers"] as const).map((section) => (
        <Link key={section} href={`/admin/${section}`} aria-current={section === current ? "page" : undefined}
          className="inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium capitalize text-muted-foreground aria-[current=page]:border-b-2 aria-[current=page]:border-current aria-[current=page]:text-foreground">
          {section}
        </Link>
      ))}
    </nav>
  );
}
