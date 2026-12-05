import Link from "next/link";
import { notFound } from "next/navigation";
import "@/components/student/v4/foundations/tokens.css";
import "./player-studies.css";

const concepts = {
  precision: "Precision Mathematics Workspace",
  studio: "Interactive Practice Studio",
  editorial: "Editorial Focus Workspace",
};
const questions = ["48 + 27 − 16", "17 − 34 + 5", "138 + 72", "144 ÷ 12", "12 × 7", "124 − 38 + 11"];

export const metadata = {
  title: "Practice Player Composition Studies",
  robots: { index: false, follow: false },
};

export default async function PracticePlayerStudies({
  searchParams,
}: {
  searchParams: Promise<{ direction?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const selection = (await searchParams).direction;
  const direction = selection === "studio" || selection === "editorial" ? selection : "precision";
  return (
    <main className="atelier-theme player-study" data-direction={direction}>
      <header>
        <p>Mathematics Atelier · Synthetic preview</p>
        <h1>{concepts[direction]}</h1>
        <nav aria-label="Player composition studies">
          {Object.entries(concepts).map(([id, title]) => (
            <Link key={id} href={`?direction=${id}`} aria-current={direction === id ? "page" : undefined}>{title}</Link>
          ))}
        </nav>
      </header>
      <div className="player-study-sheet">
        <div className="player-study-meter">
          <div><strong>Mental arithmetic</strong><p>3 of 6 answered</p></div>
          <div><span>Time left</span><strong>1:42</strong></div>
        </div>
        <nav aria-label="Sample question navigation" className="player-study-nav">
          {questions.map((_, index) => <a key={index} href={`#sample-${index}`} data-answered={index < 3} aria-label={`Question ${index + 1}`}>{index + 1}</a>)}
        </nav>
        <ol className="player-study-questions">
          {questions.map((prompt, index) => (
            <li key={prompt} id={`sample-${index}`}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{prompt}</strong>
              <div><input aria-label={`Sample answer ${index + 1}`} inputMode="numeric" defaultValue={[59, -12, 210][index]} /><span aria-hidden="true">±</span></div>
            </li>
          ))}
        </ol>
        {direction === "editorial" && <aside className="player-study-result"><strong>Results preview</strong><b>83%</b><p>5 of 6 correct</p><a href="#sample-0">Review answers</a></aside>}
      </div>
    </main>
  );
}
