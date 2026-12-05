"use client";

import { useState } from "react";
import { Content } from "@radix-ui/react-dialog";
import { Check, ChevronRight, CircleHelp, Clock3, X } from "lucide-react";
import {
  Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { MathArtwork } from "../illustrations";
import { VBadge, VButton, VField, VNotice, VProgress } from "../primitives";
import { QuestionSample } from "../examination";

export const states = ["Ready", "Loading", "Empty", "Error", "Success", "Offline", "Permission denied", "Locked", "Expired", "Disabled", "Recovering", "No search results"] as const;
export type LabState = typeof states[number];

export function StateExample({ state, celebrate = false }: { state: LabState; celebrate?: boolean }) {
  if (state === "Loading") return (
    <div className="v4-skeleton" aria-busy="true"><span /><span /><span role="status" className="sr-only">Loading preview</span></div>
  );
  if (state === "Empty" || state === "No search results") return (
    <div className="v4-empty"><MathArtwork artwork="empty" /><strong>{state === "Empty" ? "Your work starts here" : "No lessons match"}</strong><p>{state === "Empty" ? "Completed sets will appear here." : "Try a shorter search or clear the filters."}</p></div>
  );
  const descriptions: Partial<Record<LabState, string>> = {
    Ready: "Choose a sample activity to begin.",
    Error: "The transfer stopped. Retry when your connection returns.",
    Success: "Your sample work has been saved.",
    Offline: "Reconnect to load your learning workspace.",
    "Permission denied": "Ask your institute if you need access.",
    Locked: "Complete the previous skill to continue.",
    Expired: "This sample window has ended.",
    Disabled: "This action is unavailable for the current sample.",
    Recovering: "Your draft stays available while we check the saved result.",
  };
  return (
    <div data-celebrate={celebrate && state === "Success" || undefined}>
      <VNotice title={state} tone={state === "Error" || state === "Permission denied" ? "danger" : state === "Success" ? "success" : state === "Ready" || state === "Recovering" ? "info" : "warning"} live>
        {descriptions[state]}
      </VNotice>
    </div>
  );
}

export function CoreSamples({ state }: { state: LabState }) {
  const [surface, setSurface] = useState<HTMLElement | null>(null);
  const [toast, setToast] = useState("");
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState("Profile");
  const [alerts, setAlerts] = useState(true);
  const [resetCount, setResetCount] = useState(0);
  const error = state === "Error";
  const disabled = state === "Disabled";
  const busy = state === "Loading" || state === "Recovering";
  return (
    <div className="v4-sample-grid" ref={setSurface}>
      <article className="v4-card v4-stack">
        <h3>Actions and overlays</h3>
        <div className="v4-row">
          <VButton busy={busy} disabled={disabled} onClick={() => setToast("Sample preferences saved.")}>{busy ? "Saving…" : "Save preferences"}</VButton>
          <VButton kind="secondary" onClick={() => { setPage(1); setTab("Profile"); setAlerts(true); setResetCount(n => n + 1); setToast("Sample reset."); }}>Reset</VButton>
          <div className="v4-tip">
            <VButton kind="quiet" aria-label="Show help" aria-describedby="v4-tip-copy"><CircleHelp /></VButton>
            <span id="v4-tip-copy" role="tooltip">Only the preview changes.</span>
          </div>
        </div>
        <div className="v4-row">
          {[false, true].map(sheet => (
            <Dialog key={String(sheet)}>
              <DialogTrigger asChild><VButton kind="secondary">{sheet ? "Open bottom sheet" : "Open dialog"}</VButton></DialogTrigger>
              {surface && <DialogPortal container={surface}>
                <DialogOverlay />
                <Content className="v4-overlay" data-sheet={sheet || undefined}>
                  <div className="v4-row v4-between"><DialogTitle>{sheet ? "Preview settings" : "Save this preview?"}</DialogTitle>
                    <DialogClose asChild><VButton kind="quiet" aria-label="Close overlay"><X /></VButton></DialogClose>
                  </div>
                  <DialogDescription className="v4-muted">This workbench uses sample data.</DialogDescription>
                  <DialogClose asChild><VButton onClick={() => setToast("Preview saved.")}>Done</VButton></DialogClose>
                </Content>
              </DialogPortal>}
            </Dialog>
          ))}
          <details className="v4-dropdown"><summary>Menu</summary>
            <VButton kind="quiet" onClick={e => { setToast("Sample reference · Practice preferences"); e.currentTarget.closest("details")?.removeAttribute("open"); }}>Show sample reference</VButton>
          </details>
        </div>
        {toast && <VNotice live tone="success" title={toast}><VButton kind="quiet" onClick={() => setToast("")}>Dismiss</VButton></VNotice>}
        <hr />
        <div className="v4-row"><span className="v4-avatar" aria-label="Sample avatar for Maya Rahman">MR</span><VBadge tone="success"><Check size={14} /> Complete</VBadge><VBadge tone="warning"><Clock3 size={14} /> Due soon</VBadge></div>
        <VProgress value={62} label="Practice progress" />
        <div className="v4-row" role="group" aria-label="Pagination">
          <VButton kind="secondary" disabled={page === 1} onClick={() => setPage(n => n - 1)}>Previous</VButton>
          <span aria-live="polite">{page} / 3</span>
          <VButton kind="secondary" disabled={page === 3} onClick={() => setPage(n => n + 1)}>Next</VButton>
        </div>
      </article>
      <article className="v4-card v4-stack" key={resetCount}>
        <h3>Fields and choices</h3>
        <div className="v4-toggle" role="group" aria-label="Sample sections">{["Profile", "Preferences"].map(label => <button key={label} type="button" aria-pressed={tab === label} onClick={() => setTab(label)}>{label}</button>)}</div>
        {tab === "Profile" ? <>
          <VField disabled={disabled} id="v4-name" label="Student name" defaultValue={error ? "" : "Maya Rahman"} error={error ? "Enter a student name." : undefined} />
          <VField disabled={disabled} id="v4-numeric" label="Minutes per practice" inputMode="numeric" defaultValue="15" hint="Whole minutes" />
          <label className="v4-field">Practice note<textarea className="v4-input" rows={2} placeholder="What felt easier today?" disabled={disabled} /></label>
        </> : <>
          <label className="v4-field">Practice mode<select className="v4-input" disabled={disabled}><option>Standard</option><option>Review</option><option>Challenge</option></select></label>
          <label className="v4-choice"><input type="checkbox" defaultChecked disabled={disabled} /> Show daily summary</label>
          <fieldset><legend>Layout density</legend>
            <label className="v4-choice"><input type="radio" name="v4-density" defaultChecked disabled={disabled} /> Comfortable</label>
            <label className="v4-choice"><input type="radio" name="v4-density" disabled={disabled} /> Compact</label>
          </fieldset>
          <label className="v4-choice"><input role="switch" type="checkbox" checked={alerts} disabled={disabled} onChange={e => setAlerts(e.target.checked)} /> Practice alerts</label>
        </>}
      </article>
    </div>
  );
}

export const blueprints = [
  ["Dashboard", "Personal Learning Hub", "Lead with the next activity. Follow it with the path, activity and relevant milestones.", "studio"],
  ["Practice center", "Training Arena", "Present the three modes by intent. Keep recent attempts nearby.", "practice"],
  ["Practice player", "Focused Mathematics Workspace", "Use a single question surface, stable numeric type and reachable answer controls.", "mathematics"],
  ["Practice result", "Performance Review Studio", "Put accuracy and next action first. Place answer evidence in expandable rows.", "success"],
  ["Flash center", "Mental Math Studio", "Show assigned sets in deadline order and tuck attempt history below each set.", "flash"],
  ["Flash player", "Immersive Number Stage", "Give each term an uninterrupted stage. Change colour and label between phases.", "flash"],
  ["Homework", "Assignment Workspace", "Place the deadline above a small submission stepper. Keep feedback attached.", "homework"],
  ["Institute ranking", "Achievement Arena", "Organise by qualification and personal standing before the list.", "achievement"],
  ["Global ranking", "Global Competition", "Choose the curriculum step before comparing results across institutes.", "ranking"],
  ["Notifications", "Personal Learning Inbox", "Use readable rows with an explicit unread label and local time.", "empty"],
  ["Installation", "Guided Onboarding", "Use device-sensitive steps and show the installed state before the instructions.", "install"],
  ["Account", "Personal Settings Studio", "Group settings by profile, sign-in, app and alerts.", "editorial"],
] as const;

const outlineRows: Record<number, readonly string[]> = {
  0: ["Next: Mental addition", "Learning path · 2 of 3 activities"],
  1: ["Standard · continue your level", "Review · no timer", "Challenge · timed practice"],
  4: ["Signed sequence · ready to start", "Place value · 1 saved attempt"],
  6: ["First photo · received", "Worksheet · in progress", "Final photo · awaiting upload"],
  8: ["Curriculum · Addition I", "Top result · 10 of 10 correct"],
  11: ["Profile", "Sign-in", "App and alerts"],
};

export function BlueprintSamples() {
  const [selected, setSelected] = useState(0);
  const [label, title, description, artwork] = blueprints[selected];
  return (
    <div className="v4-blueprints">
      <nav aria-label="Page blueprint selection">{blueprints.map(([name], i) => (
        <button key={name} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>{name}<ChevronRight size={15} aria-hidden="true" /></button>
      ))}</nav>
      <article className="v4-card v4-blueprint-panel" data-blueprint={selected}>
        <MathArtwork artwork={artwork} />
        <div><small>{label}</small><h3>{title}</h3><p>{description}</p></div>
        {selected === 2 && <QuestionSample />}
        {selected === 3 && <div className="v4-facts"><VProgress value={80} label="Example accuracy" circular /><p>8 of 10 correct · review two answers</p></div>}
        {selected === 5 && <p className="v4-flash-number">+42</p>}
        {selected === 6 && <VBadge tone="warning">Due tomorrow · 6:00 PM</VBadge>}
        {selected === 7 && <><VNotice title="Your position · #2">This week’s institute qualifiers.</VNotice><ol className="v4-podium"><li>1 · Samira</li><li data-current="true">2 · Maya</li><li>3 · Ishan</li></ol></>}
        {selected === 9 && <VNotice title="Unread · Level assigned">Mental addition is ready to practise.</VNotice>}
        {selected === 10 && <ol className="v4-blueprint-instructions"><li>Open the browser menu.</li><li>Select Install app.</li><li>Confirm to add SwiftMath.</li></ol>}
        {outlineRows[selected] && <ul className="v4-blueprint-list">{outlineRows[selected].map(row => <li key={row}>{row}</li>)}</ul>}
      </article>
    </div>
  );
}
