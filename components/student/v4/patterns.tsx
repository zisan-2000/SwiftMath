"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BookOpen, Brain, House, Maximize, Medal, Menu, Settings, Volume2, VolumeX } from "lucide-react";
import { MathArtwork } from "./illustrations";
import { VBadge, VButton, VField, VNotice, VProgress } from "./primitives";

export function FlashSamples() {
  const stage = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const [answer, setAnswer] = useState("");
  const [saved, setSaved] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [fullscreenError, setFullscreenError] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const steps = [1200, 2000, 2800, 3600, 4400].map((ms, index) => window.setTimeout(() => {
      setFrame(index + 1);
      if (index === 4) setPlaying(false);
    }, ms));
    return () => steps.forEach(clearTimeout);
  }, [playing]);
  function play() {
    setFrame(0);
    setSaved(false);
    setInterrupted(false);
    setAnswer("");
    setPlaying(true);
    if (sound && typeof AudioContext !== "undefined") {
      const audio = new AudioContext();
      const gain = audio.createGain();
      gain.gain.value = .075;
      gain.connect(audio.destination);
      const note = audio.createOscillator();
      note.frequency.value = 500;
      note.connect(gain);
      note.start();
      note.stop(audio.currentTime + .12);
      note.onended = () => void audio.close();
    }
  }
  const steps = ["3", "2", "1", "+42", "−18"];
  return (
    <div className="v4-sample-grid">
      <article className="v4-card v4-feature">
        <MathArtwork artwork="flash" />
        <h3>Signed sequence</h3><p>2 terms · attempt 1 of 2</p>
        <VButton onClick={play} disabled={playing}>{playing ? "Playing sample…" : "Play sample"}</VButton>
        {playing && <VButton kind="secondary" onClick={() => { setPlaying(false); setInterrupted(true); }}>Interrupt playback</VButton>}
      </article>
      <div ref={stage} className="v4-flash-stage">
        <div className="v4-row v4-between">
          <VBadge tone={interrupted || frame >= 5 ? "warning" : "info"}>{interrupted ? "Interrupted" : saved ? "Complete" : frame >= 5 ? "Write answer" : frame >= 3 ? "Number display" : frame >= 0 ? "Countdown" : "Ready"}</VBadge>
          <div className="v4-row">
            <VButton kind="quiet" aria-label="Sample sound" aria-pressed={sound} onClick={() => setSound(!sound)}>{sound ? <Volume2 /> : <VolumeX />}</VButton>
            <VButton kind="quiet" aria-label="Toggle sample fullscreen" onClick={async () => {
              try { if (document.fullscreenElement) await document.exitFullscreen(); else await stage.current?.requestFullscreen(); }
              catch { setFullscreenError(true); }
            }}><Maximize /></VButton>
          </div>
        </div>
        {fullscreenError && <p role="status">Fullscreen is unavailable in this browser.</p>}
        {interrupted ? <VNotice title="Playback stopped" tone="warning" live>Play the sample again to restart the sequence.</VNotice> :
          saved ? <VNotice title={Number(answer) === 24 ? "Correct · 24" : "Correct answer · 24"} tone="success" live>Your answer: {answer}. Sample result saved for this preview.</VNotice> :
          frame >= 5 ? <form className="v4-stack" onSubmit={e => { e.preventDefault(); setSaved(true); }}>
            <VField label="Signed answer" id="v4-flash-answer" inputMode="numeric" value={answer} onChange={e => { if (/^-?\d{0,6}$/.test(e.target.value)) setAnswer(e.target.value); }} />
            <div className="v4-row"><VButton kind="secondary" aria-label="Change Flash answer sign" onClick={() => setAnswer(answer.startsWith("-") ? answer.slice(1) : `-${answer}`)}>±</VButton><VButton disabled={!/^-?\d+$/.test(answer)} type="submit">Check total</VButton></div>
          </form> : <p className="v4-flash-number">{steps[frame] ?? "Ready?"}</p>}
      </div>
    </div>
  );
}

const homeworkSteps = ["First photo", "Working", "Final photo", "Submitted"];
export function HomeworkSamples() {
  const [step, setStep] = useState(0);
  const [pct, setPct] = useState(0);
  const [upload, setUpload] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!upload) return;
    const timeouts = [25, 50, 75, 100].map((amount, i) => window.setTimeout(() => {
      setPct(amount);
      if (amount === 100) { setUpload(false); setStep(s => Math.min(3, s + 1)); }
    }, (i + 1) * 280));
    return () => timeouts.forEach(clearTimeout);
  }, [upload]);
  return (
    <div className="v4-sample-grid">
      <article className="v4-card">
        <VBadge tone="warning">Due tomorrow · 6:00 PM</VBadge><h3>Place value worksheet</h3>
        <ol className="v4-stepper">{homeworkSteps.map((label, i) => <li key={label} aria-current={i === step ? "step" : undefined}>{label}{i < step && " ✓"}</li>)}</ol>
        {step === 3 ? <VNotice title="Assignment submitted" tone="success" live>Both sample photos are ready for review.</VNotice> : <>
          <MathArtwork className="v4-photo-preview" artwork="homework" />
          {upload && <VProgress value={pct} label="Sample photo upload" />}
          {failed && <VNotice live tone="danger" title="Photo transfer interrupted">The sample is still available. Retry to continue.</VNotice>}
          <div className="v4-row">
            <VButton busy={upload} onClick={() => { setFailed(false); setPct(0); if (step === 1) setStep(2); else setUpload(true); }}>
              {upload ? "Uploading…" : failed ? "Retry upload" : step === 1 ? "Finish worksheet" : "Simulate photo upload"}
            </VButton>
            <VButton kind="secondary" disabled={step === 1} onClick={() => { setUpload(false); setFailed(true); }}>Simulate interruption</VButton>
          </div>
        </>}
      </article>
      <article className="v4-card">
        <h3>Assignment history</h3>
        <div className="v4-facts"><strong>Mixed sums</strong><VBadge tone="success">Approved</VBadge></div>
        <p>Teacher feedback · Clear working. Keep the place value columns aligned.</p>
        <details><summary>Review two attempts</summary><ol><li>Attempt 1 · Resubmission requested</li><li>Attempt 2 · Approved</li></ol></details>
      </article>
    </div>
  );
}

const rankingRows = {
  Institute: { "This week": ["Samira", "Maya", "Ishan"], "This month": ["Maya", "Ishan", "Samira"] },
  Global: { "This week": ["Farah", "Ishan", "Samira"], "This month": ["Ishan", "Farah", "Noor"] },
};
type Scope = keyof typeof rankingRows;
type Period = keyof typeof rankingRows.Institute;

export function RankingSamples() {
  const [scope, setScope] = useState<Scope>("Institute");
  const [period, setPeriod] = useState<Period>("This week");
  const rows = rankingRows[scope][period];
  const position = rows.indexOf("Maya") + 1;
  return (
    <div className="v4-sample-grid">
      <article className="v4-card">
        <h3>{scope} ranking</h3>
        <div className="v4-row">
          <label className="v4-field"><span id="v4-rank-scope">Scope</span><select aria-labelledby="v4-rank-scope" className="v4-input" value={scope} onChange={e => setScope(e.target.value as Scope)}><option>Institute</option><option>Global</option></select></label>
          <label className="v4-field"><span id="v4-rank-period">Period</span><select aria-labelledby="v4-rank-period" className="v4-input" value={period} onChange={e => setPeriod(e.target.value as Period)}><option>This week</option><option>This month</option></select></label>
        </div>
        <p className="v4-muted">{period} · sample qualifiers</p>
        <ol className="v4-podium">{rows.map((name, i) => <li key={name} data-current={name === "Maya"}><strong>#{i + 1}</strong>{name}{name === "Maya" && <small>You</small>}</li>)}</ol>
        <details><summary>Full sample standings</summary>
          <ol className="v4-activity-days">{[...rows, "Asha", "Rafi"].map((name, index) =>
            <li key={name}><span>#{index + 1} · {name}{name === "Maya" && " (you)"}</span><small>{[100, 96, 91, 87, 84][index]}% accuracy</small></li>
          )}</ol>
        </details>
      </article>
      <article className="v4-card">
        <VBadge tone="info">Personal ranking</VBadge>
        <h3>{position ? `You’re number ${position}` : "Not ranked yet"}</h3>
        <p>{position ? "Among the sample institute qualifiers." : "Qualifying results will appear here."}</p>
        <VProgress label="Sample qualification: 2 of 3 runs" value={67} />
        <MathArtwork className="v4-photo-preview" artwork="ranking" />
      </article>
    </div>
  );
}

const nav = [
  ["Home", House], ["Practice", BookOpen], ["Flash Anzan", Brain], ["Ranking", Medal],
] as const;

export function NavigationSamples() {
  const [destination, setDestination] = useState<string>("Home");
  const [panel, setPanel] = useState<"menu" | "notifications" | "profile" | null>(null);
  function links() {
    return nav.map(([label, Icon]) => (
      <button key={label} type="button" aria-pressed={label === destination}
        onClick={() => { setDestination(label); setPanel(null); }}><Icon size={18} aria-hidden="true" />{label}</button>
    ));
  }
  return (
    <div className="v4-nav-preview">
      <nav aria-label="Preview sidebar" className="v4-preview-sidebar">{links()}</nav>
      <div className="v4-preview-main">
        <div className="v4-row v4-between">
          <div><small>Student / {destination}</small><h3>{destination}</h3></div>
          <div className="v4-row" role="group" aria-label="Preview navigation tools">
            <VButton kind="quiet" aria-label="Toggle navigation drawer" aria-expanded={panel === "menu"} onClick={() => setPanel(panel === "menu" ? null : "menu")}><Menu /></VButton>
            <VButton kind="quiet" aria-label="Toggle notifications" aria-expanded={panel === "notifications"} onClick={() => setPanel(panel === "notifications" ? null : "notifications")}><Bell /></VButton>
            <VButton kind="quiet" aria-label="Toggle profile" aria-expanded={panel === "profile"} onClick={() => setPanel(panel === "profile" ? null : "profile")}><Settings /></VButton>
          </div>
        </div>
        {panel === "menu" && <nav aria-label="Preview drawer" className="v4-preview-dock">{links()}</nav>}
        {panel === "notifications" && <VNotice title="Practice reminder">Your sample mental addition set is ready.</VNotice>}
        {panel === "profile" && <VNotice title="Maya Rahman">Student · sample institute</VNotice>}
        <div className="v4-focus-header"><strong>Focus header</strong><span>Question 2 of 3</span><VBadge tone="info">00:30</VBadge></div>
        <nav aria-label="Preview bottom navigation" className="v4-preview-dock">{links()}</nav>
      </div>
    </div>
  );
}
