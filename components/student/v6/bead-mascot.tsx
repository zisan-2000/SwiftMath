export type BeadMood = "greeting" | "teaching" | "thinking" | "encouraging" | "complete" | "level-up";

const tips: Record<BeadMood, string> = {
  teaching: "Watch the beads move toward the beam.",
  greeting: "Start with one practice set. Take your time with each question.",
  thinking: "Read the instructions first. Focus on one question at a time.",
  encouraging: "It’s okay to pause and ask your teacher about your next step.",
  complete: "You finished a practice set today. Want to see what you got right?",
  "level-up": "You earned a new practice sub-level today. Start there when you’re ready.",
};

const faces: Record<BeadMood, string> = {
  teaching: "M26 39q3-3 6 0m16 0v3m-12 2a3 3 0 1 0 6 0z",
  greeting: "M29 39v3m20-3v3m-14 1q4 5 8 0",
  thinking: "M29 38v3m20 1v3m-14-1h6",
  encouraging: "M28 41q2-3 5 0m12 0q3-3 5 0m-15 2q4 4 8 0",
  complete: "M25 42q4-5 8 0m12 0q4-5 8 0m-17 2q3 5 6 0",
  "level-up": "M25 42q4-6 8 0m12 0q4-6 8 0m-18 2q4 7 8 0",
};

/** Bead's tip opens on demand, without a timer or blocking the learning action. */
export function BeadMascot({ mood, illustration = false }: { mood: BeadMood; illustration?: boolean }) {
  const happy = mood === "complete" || mood === "level-up";
  const art = <svg viewBox="0 0 88 80" aria-hidden="true" fill="none">
          {happy && <path className="v6-bead-spark" d="M75 6v14m-7-7h14M12 8v8M8 12h8" strokeWidth="2" strokeLinecap="round" />}
          <g className="v6-bead-body">
            <path d="M24 64v7m30-7v7" stroke="var(--v6-mascot-body)" strokeWidth="4.5" strokeLinecap="round" />
            <rect x="10" y="13" width="61" height="53" rx="17" fill="var(--v6-mascot-body)" stroke="var(--v6-mascot-ink)" strokeWidth="2.4" />
            <rect x="17" y="20" width="47" height="39" rx="11" fill="var(--v6-bead-face)" />
            <path d="M19 28h43m-43 24h43" stroke="var(--v6-mascot-ink)" strokeOpacity=".24" strokeWidth="1.4" />
            <path d="m24 23 8 0 4 5-4 5h-8l-4-5z" fill="var(--v6-mascot-accent)" stroke="var(--v6-mascot-ink)" strokeWidth="1.15" />
            <path className="v6-bead-slider" d="m43 47 9 0 4 5-4 5h-9l-4-5z" fill="var(--v6-mascot-accent)" stroke="var(--v6-mascot-ink)" strokeWidth="1.15" />
            <circle cx="23" cy="45" r="2.5" fill="var(--v6-bead-cheek)" />
            <circle cx="56" cy="45" r="2.5" fill="var(--v6-bead-cheek)" />
            <path d={faces[mood]} stroke="var(--v6-mascot-ink)" strokeWidth="2.35" strokeLinecap="round" />
          </g>
        </svg>;
  if (illustration) return art;
  return (
    <details className="v6-bead" data-mood={mood}>
      <summary aria-label="Learning tip from Bead">
        {art}
      </summary>
      <p><strong>Bead</strong>{tips[mood]}</p>
    </details>
  );
}
