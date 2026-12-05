import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, CalendarDays, Check, CirclePlay, Flag, Layers } from "lucide-react";
import { MathArtwork } from "@/components/student/v4/illustrations";
import "@/components/student/v4/foundations/tokens.css";
import "./dashboard-study.css";

const studies = [
  { id: "editorial", name: "Editorial Learning Hub", artwork: "studio" },
  { id: "journey", name: "Interactive Learning Journey", artwork: "journey" },
  { id: "bento", name: "Mathematical Bento Studio", artwork: "mathematics" },
] as const;

export const metadata = {
  title: "Student Dashboard Composition Studies",
  robots: { index: false, follow: false },
};

export default async function DashboardStudies({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const direction = (await searchParams).direction;
  const study = studies.find((option) => option.id === direction) ?? studies[0];
  return (
    <main className="atelier-theme phase02-study">
      <header>
        <p>Mathematics Atelier · Synthetic preview</p>
        <h1>{study.name}</h1>
        <nav aria-label="Dashboard composition studies">
          {studies.map((option) => (
            <Link
              key={option.id}
              href={`?direction=${option.id}`}
              aria-current={study.id === option.id ? "page" : undefined}
            >
              {option.name}
            </Link>
          ))}
        </nav>
      </header>
      <div className="phase02-study-grid" data-direction={study.id}>
        <section className="phase02-study-start">
          <p>Academic Level 1 · Friday Explorers</p>
          <h2>Welcome back, Rafi.</h2>
          <h3>Continue Addition II</h3>
          <a href="#study-path"><CirclePlay size={18} aria-hidden="true" /> Start practice</a>
        </section>
        <div className="phase02-study-art"><MathArtwork artwork={study.artwork} /></div>
        <section className="phase02-study-task">
          <CalendarDays aria-hidden="true" />
          <div><h3>Homework due tomorrow</h3><p>Mental addition · Workbook 12</p></div>
        </section>
        <section className="phase02-study-path" id="study-path">
          <h3>Your learning path</h3>
          <ol>
            <li><Check aria-hidden="true" /> First pass</li>
            <li><Layers aria-hidden="true" /> Addition II</li>
            <li><Flag aria-hidden="true" /> Perfect score</li>
          </ol>
        </section>
        <section className="phase02-study-week">
          <BookOpen aria-hidden="true" />
          <div><h3>Practice this week</h3><p><strong>8</strong> sessions · <strong>5</strong> active days</p></div>
        </section>
      </div>
    </main>
  );
}
