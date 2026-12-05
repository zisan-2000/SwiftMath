import type { ComponentProps, ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, LoaderCircle } from "lucide-react";
import { Button as BaseButton } from "@/components/ui/button";
import { Input as BaseInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type Tone = "neutral" | "info" | "success" | "warning" | "danger";

export function VButton({ children, kind = "primary", busy, className, ...props }: ComponentProps<typeof BaseButton> & {
  kind?: "primary" | "secondary" | "quiet";
  busy?: boolean;
}) {
  return (
    <BaseButton {...props} variant={kind === "primary" ? "default" : kind === "quiet" ? "ghost" : "outline"}
      disabled={busy || props.disabled} aria-busy={busy} data-kind={kind} className={cn("v4-button", className)}>
      {busy && <LoaderCircle className="v4-spinner" aria-hidden="true" />}{children}
    </BaseButton>
  );
}

export function VBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className="v4-badge" data-tone={tone}>{children}</span>;
}

export function VField({ label, id, error, hint, ...props }: ComponentProps<typeof BaseInput> & {
  label: string;
  id: string;
  error?: string;
  hint?: string;
}) {
  const message = error ?? hint;
  return (
    <div className="v4-field">
      <label htmlFor={id}>{label}</label>
      <BaseInput {...props} id={id} className={cn("v4-input", props.className)}
        aria-invalid={Boolean(error)} aria-describedby={message ? `${id}-hint` : undefined} />
      {message && <small data-error={Boolean(error)} id={`${id}-hint`}>{message}</small>}
    </div>
  );
}

export function VProgress({ value, label, circular = false }: { value: number; label: string; circular?: boolean }) {
  const percent = Math.max(0, Math.min(100, value));
  return (
    <div className={circular ? "v4-ring" : "v4-progress"}>
      {!circular && <span>{label}</span>}
      {circular ? (
        <>
          <svg viewBox="0 0 72 72" aria-hidden="true">
            <circle cx="36" cy="36" r="30" className="v4-ring-track" />
            <circle cx="36" cy="36" r="30" pathLength={100} strokeDasharray={`${percent} 100`}
              transform="rotate(-90 36 36)" className="v4-ring-value" />
          </svg>
          <strong role="progressbar" aria-label={label} aria-valuenow={percent}>{percent}%</strong>
        </>
      ) : <progress max={100} value={percent} aria-label={label} />}
    </div>
  );
}

export function VNotice({ title, children, tone = "info", live = false }: {
  title: string;
  children?: ReactNode;
  tone?: Tone;
  live?: boolean;
}) {
  const Icon = tone === "success" ? CircleCheck : tone === "danger" || tone === "warning" ? CircleAlert : Info;
  return (
    <div className="v4-notice" data-tone={tone} role={live ? tone === "danger" ? "alert" : "status" : undefined}>
      <Icon size={19} aria-hidden="true" />
      <div><strong>{title}</strong>{children && <div>{children}</div>}</div>
    </div>
  );
}
