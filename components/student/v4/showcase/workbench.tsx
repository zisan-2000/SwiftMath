"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Accessibility, BookOpen, Box, Brain, ClipboardCheck, FlaskConical, LayoutTemplate, Medal, Moon, Palette, PanelsTopLeft, Smartphone, SquareDashed, Sun, Waypoints } from "lucide-react";
import { brandPalettes, concepts, type Brand, type Concept } from "../foundations/model";
import { MathArtwork, type Artwork } from "../illustrations";
import { VBadge, VButton, VField, VProgress } from "../primitives";
import { DashboardStudy, LearningSamples, LockedLesson } from "../learning";
import { ExamSamples, MockCountdown } from "../examination";
import { FlashSamples, HomeworkSamples, NavigationSamples, RankingSamples } from "../patterns";
import { BlueprintSamples, CoreSamples, StateExample, states, type LabState } from "./catalog";
import "../foundations/foundations.css";
import "./workbench.css";

const sections = [
  ["overview", "Overview", PanelsTopLeft],
  ["concepts", "Concept studies", LayoutTemplate],
  ["foundations", "Foundations", Palette],
  ["core", "Core components", Box],
  ["learning", "Learning", BookOpen],
  ["exam", "Practice & exams", ClipboardCheck],
  ["flash", "Flash Anzan", Brain],
  ["homework", "Homework", SquareDashed],
  ["ranking", "Ranking", Medal],
  ["navigation", "Navigation", Waypoints],
  ["states", "Motion & states", FlaskConical],
  ["blueprints", "Page blueprints", LayoutTemplate],
  ["accessibility", "Accessibility", Accessibility],
] as const;
type Section = typeof sections[number][0];

const swatches = [
  ["Canvas", "--v4-canvas"], ["Surface", "--v4-surface"], ["Ink", "--v4-ink"],
  ["Secondary", "--v4-muted"], ["Line", "--v4-line"], ["Action", "--v4-action"],
  ["Learning", "--v4-mint"], ["Achievement", "--v4-gold"], ["Error", "--v4-danger"],
] as const;

export function BrandMark({ children }: { children?: ReactNode }) {
  return <span className="v4-brand-mark" aria-hidden="true">{children ?? (
    <svg viewBox="0 0 32 32" fill="none">
      <path d="M5 8h22M5 16h22M5 24h22" stroke="currentColor" strokeWidth="1.2" opacity=".65" />
      <rect x="8" y="5" width="9" height="6" rx="3" fill="currentColor" /><rect x="16" y="13" width="9" height="6" rx="3" fill="currentColor" /><rect x="10" y="21" width="9" height="6" rx="3" fill="currentColor" />
    </svg>
  )}</span>;
}

function Foundations({ concept }: { concept: Concept }) {
  const [typeScale, setTypeScale] = useState("Display");
  const art: [string, Artwork][] = [
    ["Welcome", "studio"], ["Practice", "practice"], ["Flash", "flash"],
    ["Homework", "homework"], ["Achievement", "achievement"], ["Ranking", "ranking"],
    ["Empty", "empty"], ["Success", "success"], ["Install", "install"],
  ];
  return (
    <div className="v4-stack">
      <section className="v4-card"><h3>Semantic colours</h3>
        <div className="v4-swatches">{swatches.map(([label, token]) => (
          <div key={token}><span style={{background: `var(${token})`}} /><strong>{label}</strong><code>{token}</code></div>
        ))}</div>
      </section>
      <section className="v4-card v4-stack"><h3>Typography</h3>
        <div className="v4-row">
          <label className="v4-field">Type specimen<select className="v4-input" value={typeScale} onChange={e => setTypeScale(e.target.value)}>{["Display","Heading","Body","Label","Numbers"].map(option => <option key={option}>{option}</option>)}</select></label>
          <p>{concepts[concept].typography}</p>
        </div>
        <p className="v4-type-preview" data-scale={typeScale}>{typeScale === "Numbers" ? "01:28 · 87%" : "Patterns make numbers easier to see."}</p>
        <p lang="bn">নিয়মিত অনুশীলনে গণিত আরও সহজ হয়।</p>
      </section>
      <section className="v4-card"><h3>Spacing and layout</h3>
        <div className="v4-space-scale">{[4,8,12,16,20,24,32,40,48,64,80,96].map(n => <div key={n}><span style={{height:n}} /><small>{n}</small></div>)}</div>
        <p>Fluid gutters, a narrow focus column and a wider learning layout. The mobile preview uses a 390px content frame.</p>
      </section>
      <section className="v4-card"><h3>Icons</h3>
        <div className="v4-row">{[[BookOpen, "Practice"], [Brain, "Flash"], [Medal, "Achievement"], [ClipboardCheck, "Exam"], [Accessibility, "Access"]].map(([Symbol, label]) => {
          const Icon = Symbol as typeof BookOpen;
          return <span className="v4-icon-study" key={String(label)}><Icon aria-hidden="true" />{String(label)}</span>;
        })}</div>
      </section>
      <section className="v4-card"><h3>Illustration library</h3>
        <div className="v4-art-grid">{art.map(([label, artwork]) => <figure key={label}><MathArtwork artwork={artwork} /><figcaption>{label}</figcaption></figure>)}</div>
      </section>
      <section className="v4-card"><h3>Design tokens</h3>
        <dl className="v4-token-list">
          <div><dt>Colour roles</dt><dd>Canvas, surface, action, text, semantics and illustration</dd></div>
          <div><dt>Focus ring</dt><dd>2px outline and 3px offset</dd></div>
          <div><dt>Hit area</dt><dd>44px minimum for standalone controls</dd></div>
          <div><dt>Motion</dt><dd>120ms press · 180ms feedback · 240ms surface · 480ms progress · 700ms reward</dd></div>
        </dl>
      </section>
    </div>
  );
}

function MotionStates({ state, onState }: { state: LabState; onState: (state: LabState) => void }) {
  const [progress, setProgress] = useState(48);
  const [celebration, setCelebration] = useState(0);
  return (
    <div className="v4-sample-grid">
      <article className="v4-card v4-stack"><h3>System states</h3>
        <div className="v4-state-options" role="group" aria-label="System state examples">{states.map(name => <button type="button" aria-pressed={state === name} key={name} onClick={() => onState(name)}>{name}</button>)}</div>
        <StateExample state={state} key={`${state}-${celebration}`} celebrate={celebration > 0} />
      </article>
      <article className="v4-card v4-stack"><h3>Motion studies</h3>
        <div className="v4-row"><VProgress label="Sample progress" value={progress} circular /><VButton kind="secondary" onClick={() => setProgress(progress === 88 ? 48 : 88)}>Advance progress</VButton></div>
        <VButton kind="secondary" onClick={() => { setCelebration(i => i + 1); onState("Success"); }}>Celebrate completion</VButton>
        <details><summary>Expand motion notes</summary><p>Short transitions show the next state. Timed assessment displays stay stable while the clock runs.</p></details>
        <MockCountdown />
      </article>
    </div>
  );
}

export function Workbench() {
  const [section, setSection] = useState<Section>("overview");
  const [concept, setConcept] = useState<Concept>("studio");
  const [theme, setTheme] = useState("light");
  const [brand, setBrand] = useState<Brand>("concept");
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [state, setState] = useState<LabState>("Ready");
  const heading = useRef<HTMLHeadingElement>(null);
  const current = concepts[concept];
  const brandValue = brandPalettes[brand].value || current.base;

  function go(next: Section) {
    setSection(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <div className="v4-root atelier-theme" data-concept={concept} data-v4-theme={theme}
      data-v4-reduced={reduced || undefined} style={{ "--v4-brand": brandValue } as CSSProperties}>
      <a href="#v4-content" className="sr-only focus:not-sr-only v4-skip">Skip to showcase</a>
      <div className="v4-shell">
        <aside className="v4-sidebar">
          <button type="button" className="v4-brand-button" onClick={() => go("overview")}>
            <BrandMark /><span><strong>SwiftMath</strong><small>Design workbench</small></span>
          </button>
          <nav aria-label="Design workbench sections">
            {sections.map(([id, label, Icon], i) => <div key={id}>
              {(i === 0 || i === 3 || i === 9) && <p className="v4-nav-label">{i === 0 ? "Design direction" : i === 3 ? "Component library" : "Patterns & guidance"}</p>}
              <button type="button" aria-current={section === id ? "page" : undefined} onClick={() => go(id)}><Icon size={18} aria-hidden="true" />{label}</button>
            </div>)}
          </nav>
        </aside>
        <main id="v4-content" tabIndex={-1} className="v4-main">
          <div className="v4-topbar">
            <p>Student Portal <span aria-hidden="true">/</span> <strong>V4 Workbench</strong></p>
            <VBadge tone="neutral">Local preview</VBadge>
          </div>
          <div className="v4-controls" aria-label="Preview controls">
            <label className="v4-field"><span id="v4-concept-label">Concept</span><select className="v4-input" aria-labelledby="v4-concept-label" value={concept} onChange={e => { setConcept(e.target.value as Concept); if (section === "overview") setSection("concepts"); }}>{Object.entries(concepts).map(([id,c]) => <option key={id} value={id}>{c.name}</option>)}</select></label>
            <label className="v4-field">Institute palette<select className="v4-input" value={brand} onChange={e => setBrand(e.target.value as Brand)}>{Object.entries(brandPalettes).map(([id,palette]) => <option key={id} value={id}>{palette.name}</option>)}</select></label>
            <div className="v4-controls-buttons">
              <VButton kind="secondary" aria-label="Dark mode" aria-pressed={theme === "dark"} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "dark" ? <Moon /> : <Sun />}</VButton>
              <VButton kind="secondary" aria-label="Mobile preview" aria-pressed={mobile} onClick={() => setMobile(!mobile)}><Smartphone /></VButton>
              <label className="v4-choice"><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /> Reduce motion</label>
            </div>
          </div>
          <div className="v4-preview" data-mobile={mobile || undefined}>
            {section === "overview" ? <>
              <section className="v4-hero">
                <div>
                  <p className="v4-kicker">Student Portal V4</p>
                  <h1 ref={heading} tabIndex={-1}>Room to think.</h1>
                  <p>Three design studies for a calmer, more confident mathematics experience.</p>
                  <VButton onClick={() => go("concepts")}>Explore concept studies</VButton>
                </div>
                <MathArtwork artwork="studio" />
              </section>
              <section className="v4-overview-next">
                <div><p className="v4-kicker">Recommended direction</p><h2>Mathematics Atelier</h2><p>Precise numerals, purposeful illustrations and visible progress. Timed practice keeps its own quiet workspace.</p></div>
                <div className="v4-overview-progress"><VProgress value={80} label="Sample accuracy" circular /><div><strong>8 of 10 correct</strong><p>Example progress specimen</p></div></div>
              </section>
              <div className="v4-overview-links">
                <button type="button" onClick={() => go("foundations")}><Palette aria-hidden="true" /> <span><strong>Foundations</strong><small>Colour, type, layout and illustration</small></span></button>
                <button type="button" onClick={() => go("core")}><Box aria-hidden="true" /> <span><strong>Component library</strong><small>Try form controls, overlays and states</small></span></button>
                <button type="button" onClick={() => go("blueprints")}><Waypoints aria-hidden="true" /> <span><strong>Page blueprints</strong><small>Preview each future learning screen</small></span></button>
              </div>
            </> : <>
              <header className="v4-section-heading"><h1 ref={heading} tabIndex={-1}>{sections.find(([id]) => id === section)?.[1]}</h1><p>Interactive examples use synthetic data.</p></header>
              {section === "concepts" && <div className="v4-stack">
                <div className="v4-toggle v4-concept-switch" role="group" aria-label="Concept studies">
                  {Object.entries(concepts).map(([id,c]) => <button key={id} type="button" aria-pressed={id === concept} onClick={() => setConcept(id as Concept)}>{c.short}</button>)}
                </div>
                <div className="v4-concept-intro"><p className="v4-kicker">{current.name}</p><h2>{current.headline}</h2><p>{current.description}</p></div>
                <DashboardStudy key={concept} concept={concept} />
                <div className="v4-concept-foot">
                  <div className="v4-row"><BrandMark>{brand === "concept" ? undefined : brandPalettes[brand].name[0]}</BrandMark><span>{brand === "concept" ? current.name : `${brandPalettes[brand].name} Institute`}</span></div>
                  <p>{current.typography}</p>
                  <VField id="study-input" label="Sample input" placeholder="Enter a number" inputMode="numeric" />
                </div>
              </div>}
              {section === "foundations" && <Foundations concept={concept} />}
              {section === "core" && <div className="v4-stack"><label className="v4-field v4-state-select">Component state<select className="v4-input" value={state} onChange={e => setState(e.target.value as LabState)}>{states.map(s => <option key={s}>{s}</option>)}</select></label><CoreSamples key={state} state={state} /></div>}
              {section === "learning" && <div className="v4-stack"><LearningSamples /><LockedLesson /></div>}
              {section === "exam" && <ExamSamples />}
              {section === "flash" && <FlashSamples />}
              {section === "homework" && <HomeworkSamples />}
              {section === "ranking" && <RankingSamples />}
              {section === "navigation" && <NavigationSamples />}
              {section === "states" && <MotionStates state={state} onState={setState} />}
              {section === "blueprints" && <BlueprintSamples />}
              {section === "accessibility" && <section className="v4-card v4-stack">
                <h3>Read, focus, act</h3>
                <ul className="v4-checklist">
                  <li>Visible focus and meaningful names on every preview control.</li>
                  <li>Text and icons clarify statuses that also use colour.</li>
                  <li>Tabular numerals stabilise timers, results and signed terms.</li>
                  <li>Reduced motion follows the device setting or the preview control.</li>
                  <li>Review real device and assistive-technology behaviour before adopting these components.</li>
                </ul>
                <VButton kind="secondary" onClick={() => go("core")}>Try the keyboard and dialog samples</VButton>
              </section>}
            </>}
          </div>
        </main>
      </div>
    </div>
  );
}
