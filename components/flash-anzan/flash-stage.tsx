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

export function FlashReadyIndicator({ question }: { question: number }) {
  return (
    <p className="flash-next-cue flash-phase-surface" data-flash-phase="next" role="status">
      <span>Question {question}</span>{" "}
      <strong>READY</strong>
    </p>
  );
}

export function FlashStage({
  tone,
  label,
  progress,
  hint,
  timer,
  readyQuestion,
  paused,
  children,
  ariaLabel,
}: {
  tone: FlashStageTone;
  label: string;
  progress: ReactNode;
  hint: string;
  timer?: ReactNode;
  readyQuestion?: number;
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
        {readyQuestion != null && <FlashReadyIndicator question={readyQuestion} />}
      </div>
      <div className="flash-stage-content" key={tone}>
        {children}
      </div>
      <div className="flash-stage-footer">
        <p className="flash-stage-hint">{hint}</p>
        {timer && <p className="flash-stage-time">{timer}</p>}
      </div>
    </section>
  );
}
