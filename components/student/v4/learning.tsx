"use client";

import { useState } from "react";
import { Activity, Check, Flame, LockKeyhole, Medal, Play, Zap } from "lucide-react";
import type { Concept } from "./foundations/model";
import { MathArtwork } from "./illustrations";
import { VBadge, VButton, VNotice, VProgress } from "./primitives";
import { QuestionSample } from "./examination";

const lessons = [
  { title: "Place value", state: "Complete", Icon: Check },
  { title: "Mental addition", state: "Ready", Icon: Play },
  { title: "Mixed sequences", state: "Locked", Icon: LockKeyhole },
] as const;

export function LearningPath({ onSelect }: { onSelect: (index: number) => void }) {
  return (
    <ol className="v4-path" aria-label="Sample learning path">
      {lessons.map(({ title, state, Icon }, index) => (
        <li key={title}>
          <button type="button" data-state={state} disabled={state === "Locked"} onClick={() => onSelect(index)}>
            <span className="v4-node"><Icon size={18} aria-hidden="true" /></span>
            <span><strong>{title}</strong><small>{state}</small></span>
          </button>
        </li>
      ))}
    </ol>
  );
}

export function Achievement({ earned = true, title = "First clean run" }: { earned?: boolean; title?: string }) {
  return (
    <div className="v4-achievement">
      <span className="v4-medal">{earned ? <Medal aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}</span>
      <div><strong>{title}</strong><p>{earned ? "Awarded after a perfect practice." : "Complete three practice sessions."}</p></div>
      <VBadge tone={earned ? "success" : "neutral"}>{earned ? "Earned" : "Locked"}</VBadge>
    </div>
  );
}

export function ActivityChart() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <figure className="v4-activity">
      <figcaption><Activity size={17} aria-hidden="true" /> Practice activity</figcaption>
      <ol>
        {[2, 3, 0, 4, 2, 1, 3].map((sessions, i) => (
          <li key={days[i]} aria-label={`${days[i]}: ${sessions} sessions`}>
            <div aria-hidden="true"><span style={{ height: `${sessions * 25}%` }} /></div>
            <small>{days[i]}</small>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function LearningSamples() {
  const [chosen, setChosen] = useState(1);
  return (
    <div className="v4-sample-grid">
      <article className="v4-card">
        <h3>Learning path</h3>
        <LearningPath onSelect={setChosen} />
        <p role="status">Selected lesson: <strong>{lessons[chosen].title}</strong></p>
        <VProgress value={67} label="2 of 3 activities complete" />
      </article>
      <article className="v4-card">
        <h3>Daily learning summary</h3>
        <div className="v4-facts"><span><Flame size={17} aria-hidden="true" /> 3 practice days</span><strong>8 / 10 correct</strong></div>
        <ActivityChart />
        <details><summary>Activity calendar · 1–7 December</summary>
          <ol className="v4-activity-days">
            {["Practised", "Practised", "No practice", "Practised", "Upcoming", "Upcoming", "Upcoming"].map((status, index) =>
              <li key={index}><span>{index + 1} Dec</span><small>{status}</small></li>
            )}
          </ol>
        </details>
      </article>
      <article className="v4-card">
        <h3>Practice modes</h3>
        <div className="v4-rows">
          <button type="button" onClick={() => setChosen(1)}><Play aria-hidden="true" /> Standard <span>Your current level</span></button>
          <button type="button" onClick={() => setChosen(0)}><Check aria-hidden="true" /> Review <span>Untimed</span></button>
          <button type="button" disabled><Zap aria-hidden="true" /> Challenge <span>Locked</span></button>
        </div>
      </article>
      <article className="v4-card">
        <h3>Achievement collection</h3>
        <Achievement />
        <Achievement earned={false} title="Practice rhythm" />
        <p className="v4-facts"><strong>Place value</strong><VBadge tone="success">Mastered · sample milestone</VBadge></p>
      </article>
    </div>
  );
}

export function DashboardStudy({ concept }: { concept: Concept }) {
  const [exercise, setExercise] = useState<number | null>(null);
  const launch = (index = 1) => setExercise(index);
  const action = <VButton onClick={() => launch()}><Play aria-hidden="true" /> Continue practice</VButton>;
  return (
    <div className="v4-study" data-study={concept}>
      <div className="v4-study-nav">
        <strong>SwiftMath</strong>
        <div role="group" aria-label="Prototype destinations">
          <button type="button" aria-pressed={exercise === null} onClick={() => setExercise(null)}>Journey</button>
          <button type="button" aria-pressed={exercise !== null} onClick={() => launch()}>Practice</button>
        </div>
        <span className="v4-avatar" aria-label="Sample student Maya">M</span>
      </div>
      {exercise !== null ? (
        <div className="v4-study-focus">
          <VBadge tone="info">{lessons[exercise].title}</VBadge>
          <QuestionSample />
        </div>
      ) : concept === "journey" ? (
        <div className="v4-world">
          <div><h3>Maya’s learning trail</h3><p>Three steps through mental addition.</p><MathArtwork artwork="journey" /></div>
          <LearningPath onSelect={launch} />
          <Achievement />
        </div>
      ) : concept === "mathematics" ? (
        <div className="v4-math-study">
          <div><VBadge>Focus set</VBadge><h3>Mental addition</h3><p>Move between place value and signed sums.</p>{action}</div>
          <MathArtwork artwork="mathematics" />
          <div className="v4-study-equation">48 + 27 − 16 <span>= ?</span></div>
          <Achievement />
        </div>
      ) : (
        <div className="v4-study-editorial">
          <div className="v4-study-lead"><VBadge tone="info">Today’s practice</VBadge><h3>Good to see you, Maya.</h3><p>Pick up mental addition with a set of ten.</p>{action}</div>
          <MathArtwork artwork={concept} />
          <div className="v4-study-journal">{concept === "editorial" ? <ActivityChart /> : <LearningPath onSelect={launch} />}</div>
          <Achievement />
        </div>
      )}
    </div>
  );
}

export function LockedLesson() {
  return <VNotice title="Mixed sequences is locked" tone="warning">Complete the mental addition set to open this lesson.</VNotice>;
}
