import type { CSSProperties } from "react";

export function ProgressRing({ value, label, compact = false }: {
  value: number;
  label: string;
  compact?: boolean;
}) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div className="v6-ring" data-compact={compact || undefined} data-empty={percent === 0 || undefined}
      role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      aria-valuetext={compact ? (percent === 100 ? "1 of 1 complete" : "0 of 1 complete") : undefined}
      style={{ "--v6-progress": percent / 100 } as CSSProperties}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle className="v6-ring-track" cx="22" cy="22" r="18" />
        <circle className="v6-ring-value" cx="22" cy="22" r="18" pathLength="1" />
      </svg>
      <strong aria-hidden="true">{compact ? (percent === 100 ? "1/1" : "0/1") : `${percent}%`}</strong>
    </div>
  );
}
