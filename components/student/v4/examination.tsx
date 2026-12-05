"use client";

import { useEffect, useId, useState } from "react";
import { RotateCcw } from "lucide-react";
import { VBadge, VButton, VField, VNotice, VProgress } from "./primitives";

const samples = [
  { text: "48 + 27 − 16", spoken: "48 plus 27 minus 16", answer: 59 },
  { text: "17 − 34 + 5", spoken: "17 minus 34 plus 5", answer: -12 },
  { text: "138 + 72", spoken: "138 plus 72", answer: 210 },
];

export function QuestionSample() {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<number | null>(null);
  const [keypad, setKeypad] = useState(false);
  const sample = samples[index];
  const answer = answers[index] ?? "";
  const correct = Number(answer) === sample.answer;
  function update(value: string) {
    if (/^-?\d{0,6}$/.test(value)) {
      setAnswers({ ...answers, [index]: value });
      setChecked(null);
    }
  }
  return (
    <div className="v4-question">
      <div className="v4-question-header">
        <span>{Object.values(answers).filter(v => /^-?\d+$/.test(v)).length} of 3 answered</span>
        <div className="v4-row" role="group" aria-label="Question navigator">
          {samples.map((_, i) => <button key={i} type="button" className="v4-question-number" aria-label={`Question ${i + 1}`} aria-pressed={index === i} onClick={() => { setIndex(i); setChecked(null); }}>{i + 1}</button>)}
        </div>
      </div>
      <p className="v4-equation" aria-label={sample.spoken}>{sample.text}</p>
      <form onSubmit={event => { event.preventDefault(); setChecked(index); }}>
        <VField id={id} label="Your answer" inputMode="numeric" autoComplete="off" value={answer} onChange={e => update(e.target.value)} />
        <div className="v4-row">
          <VButton kind="secondary" aria-label="Change answer sign" onClick={() => update(answer.startsWith("-") ? answer.slice(1) : `-${answer}`)}>±</VButton>
          <VButton kind="quiet" aria-expanded={keypad} onClick={() => setKeypad(!keypad)}>Keypad</VButton>
          <VButton type="submit" disabled={!/^-?\d+$/.test(answer)}>Check answer</VButton>
        </div>
        {keypad && <div className="v4-keypad" role="group" aria-label="Numeric keypad">
          {[1,2,3,4,5,6,7,8,9,0].map(n => <VButton kind="secondary" key={n} onClick={() => update(`${answer}${n}`)}>{n}</VButton>)}
          <VButton kind="secondary" onClick={() => update(answer.slice(0, -1))}>Delete</VButton>
        </div>}
      </form>
      {checked === index && <VNotice live tone={correct ? "success" : "warning"} title={correct ? "Correct" : "Try another step"}>{correct ? `${sample.text} = ${sample.answer}` : "Work from left to right and check each sign."}</VNotice>}
    </div>
  );
}

export function MockCountdown() {
  const [remaining, setRemaining] = useState(30);
  const [running, setRunning] = useState(false);
  const active = running && remaining > 0;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [active]);
  return (
    <div className="v4-timer">
      <div><VBadge tone={remaining === 0 ? "warning" : "info"}>{remaining === 0 ? "Expired" : active ? "In progress" : "Ready"}</VBadge>
        <strong role="timer" aria-label="Demo seconds remaining">{`0:${String(remaining).padStart(2, "0")}`}</strong></div>
      <div className="v4-row">
        <VButton kind="secondary" disabled={remaining === 0} onClick={() => setRunning(!active)}>{active ? "Pause demo" : "Start demo"}</VButton>
        <VButton kind="quiet" aria-label="Reset demo timer" onClick={() => { setRunning(false); setRemaining(30); }}><RotateCcw aria-hidden="true" /></VButton>
      </div>
    </div>
  );
}

export function ExamSamples() {
  return (
    <div className="v4-sample-grid">
      <article className="v4-card"><h3>Practice question</h3><QuestionSample /></article>
      <div className="v4-stack">
        <article className="v4-card"><h3>Exam readiness</h3><p>Sample assessment · 3 questions · one attempt</p><MockCountdown /></article>
        <article className="v4-card"><h3>Result summary</h3><div className="v4-facts"><VProgress value={80} label="Accuracy" circular /><strong>8 of 10 correct</strong></div>
          <details><summary>Review one answer</summary><p>17 − 34 + 5 = −12. Sample answer: −10.</p></details>
        </article>
        <VNotice title="Submission recovering" tone="info">Keep the draft available while checking the saved result.</VNotice>
      </div>
    </div>
  );
}
