import Link from "next/link";
import { cn } from "@/lib/utils";

const sections = [
  { id: "academic", href: "/admin/academic-levels", label: "Academic Levels" },
  { id: "practice", href: "/admin/levels", label: "Practice Sub-levels" },
] as const;

export function CurriculumSectionNav({ current }: { current: "academic" | "practice" }) {
  return (
    <nav aria-label="Curriculum sections" className="mb-5 flex flex-wrap gap-x-3 border-b border-border">
      {sections.map(({ id, href, label }) => (
        <Link key={id} href={href} aria-current={current === id ? "page" : undefined}
          className={cn("inline-flex min-h-11 items-center rounded-sm px-2 text-sm font-medium", current === id ? "border-b-2 border-current text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
