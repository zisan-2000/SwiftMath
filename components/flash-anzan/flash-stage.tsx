import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Clock3,
  Eye,
  Pause,
  PencilLine,
  Play,
  type LucideIcon,
} from "lucide-react";

/** Presentation only: these tones never advance or control the playback clock. */
export type FlashStageTone =
  | "ready"
  | "numbers"
  | "writing"
  | "gap"
  | "next"
  | "reveal"
  | "complete";
const phaseIcons: Record<FlashStageTone, LucideIcon> = {
  ready: Play,
  numbers: Eye,
  writing: PencilLine,
  gap: Clock3,
  next: ArrowRight,
  reveal: Check,
  complete: CircleCheck,
};

export function FlashPhaseBadge({
  tone,
  children,
  paused = false,
}: {
  tone: FlashStageTone;
  children: ReactNode;
  paused?: boolean;
}) {
  const Icon = paused ? Pause : phaseIcons[tone];
  return (
    <p
      className="flash-phase-badge"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <Icon aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function FlashStage({
  tone,
  label,
  progress,
  hint,
  timer,
  nextQuestion,
  paused,
  children,
  ariaLabel,
}: {
  tone: FlashStageTone;
  label: string;
  progress: ReactNode;
  hint: string;
  timer?: ReactNode;
  nextQuestion?: number;
  paused?: boolean;
  children: ReactNode;
  ariaLabel: string;
}) {
  return (
    <section
      className="flash-stage flash-phase-surface"
      data-flash-phase={tone}
      aria-label={ariaLabel}
    >
      <div className="flash-stage-heading">
        <FlashPhaseBadge tone={tone} paused={paused}>
          {label}
        </FlashPhaseBadge>
        <p className="flash-stage-progress">{progress}</p>
      </div>
      <div className="flash-stage-content" key={tone}>
        {children}
      </div>
      <div className="flash-stage-footer">
        <p className="flash-stage-hint">{hint}</p>
        {timer && <p className="flash-stage-time">{timer}</p>}
        {nextQuestion != null && (
          <div
            className="flash-next-cue flash-phase-surface"
            data-flash-phase="next"
          >
            <span>Up next</span>
            <strong>Question {nextQuestion}</strong>
            <ArrowRight aria-hidden="true" />
          </div>
        )}
      </div>
    </section>
  );
}
