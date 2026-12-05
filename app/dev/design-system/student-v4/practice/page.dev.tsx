import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, CirclePlay, Flag, Timer, Zap } from "lucide-react";
import { MathArtwork } from "@/components/student/v4/illustrations";
import "@/components/student/v4/foundations/tokens.css";
import "./practice-study.css";

const concepts = [
  { id: "studio", label: "Mathematics Training Studio", artwork: "practice" },
  { id: "progression", label: "Skill Progression Arena", artwork: "journey" },
  { id: "workspace", label: "Focused Training Workspace", artwork: "mathematics" },
] as const;

export const metadata = {
  title: "Practice Center Composition Studies",
  robots: { index: false, follow: false },
};

export default async function PracticeStudies({ searchParams }: { searchParams: Promise<{ direction?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const direction = (await searchParams).direction;
  const concept = concepts.find(({ id }) => id === direction) ?? concepts[0];

  return (
    <main className="atelier-theme phase03-study">
      <header>
        <p>Mathematics Atelier · Synthetic preview</p>
        <h1>{concept.label}</h1>
        <nav aria-label="Practice Center composition studies">
          {concepts.map(({ id, label }) => (
            <Link key={id} href={`?direction=${id}`} aria-current={id === concept.id ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </header>
      <div className="phase03-study-layout" data-direction={concept.id}>
        <section className="phase03-study-feature">
          <div>
            <p>Academic Level 1 · Current practice level</p>
            <h2>Addition II</h2>
            <h3>Standard practice</h3>
            <p>Build accuracy and work toward the next level.</p>
            <a className="phase03-study-action" href="#study-alternatives"><CirclePlay size={18} aria-hidden="true" /> Start practice</a>
          </div>
          <MathArtwork artwork={concept.artwork} />
        </section>
        <section className="phase03-study-requirements">
          <h2><Timer size={17} aria-hidden="true" /> Standard set</h2>
          <dl><div><dt>Questions</dt><dd>10</dd></div><div><dt>Time</dt><dd>2 min</dd></div><div><dt>Pass target</dt><dd>75%</dd></div></dl>
        </section>
        <section className="phase03-study-alternatives" id="study-alternatives">
          <article><Zap aria-hidden="true" /><div><h2>Challenge mode</h2><p>1 min 30 s · 85% to pass · No level advancement</p></div></article>
          <article><BookOpen aria-hidden="true" /><div><h2>Review mode</h2><p>Untimed · 75% to pass · No level advancement</p></div></article>
        </section>
        <section className="phase03-study-path">
          <h2><Flag size={17} aria-hidden="true" /> Training progression</h2>
          <ol><li>First standard pass</li><li aria-current="step">Addition II</li><li>Next eligible level</li></ol>
        </section>
        <section className="phase03-study-history">
          <h2>Recent attempts</h2>
          <p><strong>Standard practice</strong><span>90% · Passed</span></p>
          <p><strong>Challenge mode</strong><span>80% · Not passed</span></p>
        </section>
      </div>
    </main>
  );
}
