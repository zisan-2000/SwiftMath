import { MathArtwork } from "@/components/student/v4/illustrations";

export function LevelUpCelebration({ currentLevel }: {
  currentLevel?: string | null;
}) {
  return (
    <aside className="assessment-level-up" aria-labelledby="assessment-level-up-title">
      <MathArtwork artwork="achievement" />
      <div>
        <h3 id="assessment-level-up-title">Level up</h3>
        {currentLevel && <p>Current practice level <strong>{currentLevel}</strong></p>}
      </div>
    </aside>
  );
}
