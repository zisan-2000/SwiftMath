import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

export function TeacherWorkspaceSection({
  title, description, action, children, id,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="tv7-work-section" id={id}>
      <header>
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function TeacherWorkspaceLink({ href, title, detail, icon: Icon }: {
  href: string; title: string; detail?: ReactNode; icon?: LucideIcon;
}) {
  return (
    <Link href={href} className="tv7-work-link">
      {Icon && <span className="tv7-work-icon"><Icon aria-hidden="true" /></span>}
      <span><strong dir="auto">{title}</strong>{detail && <small>{detail}</small>}</span>
      <ChevronRight className="tv7-work-chevron" aria-hidden="true" />
    </Link>
  );
}

export function TeacherFacts({ facts }: { facts: { label: string; value: ReactNode; detail?: string }[] }) {
  return (
    <dl className="tv7-facts">
      {facts.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt><dd>{value}{detail && <small>{detail}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}
