"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { HomeworkSubmissionStatus } from "@/lib/generated/prisma/enums";

export interface HomeworkReviewState {
  ok?: boolean;
  message?: string;
  error?: string;
  expectedUpdatedAt?: string;
  signInRequired?: boolean;
}

export type HomeworkReviewAction = (
  previousState: HomeworkReviewState,
  formData: FormData,
) => Promise<HomeworkReviewState>;

export function HomeworkReviewForm({
  action,
  hiddenFields,
  maxScore,
  initialScore,
  initialComment,
  protectDraft = false,
  reviewIdentity,
}: {
  action: HomeworkReviewAction;
  hiddenFields: Record<string, string>;
  maxScore: string;
  initialScore: string;
  initialComment: string;
  protectDraft?: boolean;
  reviewIdentity?: { teacherId: string; instituteId: string };
}) {
  const router = useRouter();
  const signInLink = useRef<HTMLAnchorElement>(null);
  const [snapshotUpdatedAt] = useState(hiddenFields.expectedUpdatedAt);
  const [draft, setDraft] = useState({ score: initialScore, comment: initialComment });
  const [saved, setSaved] = useState(draft);
  const [state, formAction, pending] = useActionState<HomeworkReviewState, FormData>(
    protectDraft ? async (previous, formData) => {
      if (!navigator.onLine) return { error: "You’re offline. Your draft is still here. Reconnect before saving.", expectedUpdatedAt: previous.expectedUpdatedAt };
      let result: HomeworkReviewState;
      try {
        if (reviewIdentity) {
          const response = await fetch("/api/teacher/homework/review", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...reviewIdentity,
              submissionId: formData.get("submissionId"),
              expectedUpdatedAt: formData.get("expectedUpdatedAt"),
              status: formData.get("status"),
              score: formData.get("score"),
              comment: formData.get("comment"),
            }),
          });
          result = response.headers.get("content-type")?.includes("application/json")
            ? await response.json() : { error: "Save could not be confirmed. Check your session and try again." };
        } else {
          result = await action(previous, formData);
        }
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        return { error: "Save could not be confirmed. Your draft is still here. Check your connection before trying again.", expectedUpdatedAt: previous.expectedUpdatedAt };
      }
      if (result.ok) {
        setSaved({
          score: String(formData.get("score") ?? ""),
          comment: String(formData.get("comment") ?? ""),
        });
        // Revalidation can remove this record from the Awaiting review filter.
        if (result.message) toast.success(result.message);
        if (reviewIdentity) router.refresh();
      }
      return { ...result, expectedUpdatedAt: result.expectedUpdatedAt ?? previous.expectedUpdatedAt };
    } : action,
    {},
  );
  const [decision, setDecision] = useState<HomeworkSubmissionStatus | null>(null);
  const dirty = protectDraft && (draft.score !== saved.score || draft.comment !== saved.comment);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function beforeLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const target = new URL(link.href);
      if (target.origin === location.origin && (target.pathname !== location.pathname || target.search !== location.search) &&
          !window.confirm("Leave this submission and discard your unsaved score or comment?")) {
        event.preventDefault();
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", beforeLink, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", beforeLink, true);
    };
  }, [dirty]);

  useEffect(() => {
    if (!protectDraft && state.ok && state.message) {
      toast.success(state.message);
    } else if (protectDraft && state.signInRequired) {
      signInLink.current?.scrollIntoView({ block: "center" });
      signInLink.current?.focus({ preventScroll: true });
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [protectDraft, state]);

  const pendingLabel = decision === HomeworkSubmissionStatus.APPROVED
    ? "Approving…"
    : decision === HomeworkSubmissionStatus.RESUBMISSION_REQUESTED
      ? "Requesting…"
      : decision === HomeworkSubmissionStatus.REJECTED
        ? "Rejecting…"
        : "Saving…";

  return (
    <form
      action={formAction}
      className="grid gap-3 rounded-lg border p-4 sm:grid-cols-3"
      aria-busy={pending}
      data-protect-draft={protectDraft || undefined}
      data-teacher-review-pending={protectDraft && (dirty || pending) ? "" : undefined}
    >
      {Object.entries(hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={name === "expectedUpdatedAt" ? (state.expectedUpdatedAt ?? snapshotUpdatedAt) : value} />
      ))}
      <div className="space-y-2">
        <Label htmlFor={`score-${hiddenFields.submissionId}`}>Score / {maxScore}</Label>
        <Input
          id={`score-${hiddenFields.submissionId}`}
          name="score"
          type="number"
          min="0"
          max={maxScore}
          step="0.01"
          inputMode="decimal"
          defaultValue={protectDraft ? undefined : initialScore}
          value={protectDraft ? draft.score : undefined}
          onChange={protectDraft ? (event) => setDraft({ ...draft, score: event.target.value }) : undefined}
          disabled={pending}
        />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor={`comment-${hiddenFields.submissionId}`}>Comment</Label>
        <Textarea
          id={`comment-${hiddenFields.submissionId}`}
          name="comment"
          defaultValue={protectDraft ? undefined : initialComment}
          value={protectDraft ? draft.comment : undefined}
          onChange={protectDraft ? (event) => setDraft({ ...draft, comment: event.target.value }) : undefined}
          disabled={pending}
        />
      </div>
      {dirty && !pending && <p role="status" className="text-sm text-muted-foreground sm:col-span-3">Unsaved review changes</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-3">
        <Button
          type="submit"
          name="status"
          value={HomeworkSubmissionStatus.APPROVED}
          disabled={pending}
          onClick={() => setDecision(HomeworkSubmissionStatus.APPROVED)}
        >
          {pending && decision === HomeworkSubmissionStatus.APPROVED && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {pending && decision === HomeworkSubmissionStatus.APPROVED ? pendingLabel : "Approve"}
        </Button>
        <Button
          type="submit"
          name="status"
          value={HomeworkSubmissionStatus.RESUBMISSION_REQUESTED}
          variant="outline"
          disabled={pending}
          onClick={() => setDecision(HomeworkSubmissionStatus.RESUBMISSION_REQUESTED)}
        >
          {pending && decision === HomeworkSubmissionStatus.RESUBMISSION_REQUESTED && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {pending && decision === HomeworkSubmissionStatus.RESUBMISSION_REQUESTED ? pendingLabel : "Request resubmission"}
        </Button>
        <Button
          type="submit"
          name="status"
          value={HomeworkSubmissionStatus.REJECTED}
          variant="destructive"
          disabled={pending}
          onClick={() => setDecision(HomeworkSubmissionStatus.REJECTED)}
        >
          {pending && decision === HomeworkSubmissionStatus.REJECTED && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {pending && decision === HomeworkSubmissionStatus.REJECTED ? pendingLabel : "Reject"}
        </Button>
      </div>
      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-3" role="status">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          {pendingLabel} Please wait.
        </p>
      )}
      {state.error && (
        <div className="space-y-2 sm:col-span-3">
          <FormMessage variant="error">{state.error}</FormMessage>
          {state.signInRequired
            ? <a ref={signInLink} className="tv7-secondary" href="/login" target="_blank" rel="noopener noreferrer">Sign in in a new tab</a>
            : <Button type="button" variant="outline" onClick={() => {
                if (!dirty || window.confirm("Discard your draft and reload the latest review?")) window.location.reload();
              }}>Reload latest review</Button>}
        </div>
      )}
      {state.ok && state.message && <FormMessage variant="success" className="sm:col-span-3">{state.message}</FormMessage>}
    </form>
  );
}
