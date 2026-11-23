"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import {
  assignAction,
  assignmentStatusAction,
  levelAction,
  promotionAction,
} from "@/app/flash-anzan/actions";
import type { FlashRule } from "@/lib/flash-anzan";

type ActionResult = { ok: true; value: unknown } | { ok: false; error: string };
type MutationFeedback = {
  variant: "success" | "error";
  message: string;
} | null;
function useFlashMutation() {
  const locked = useRef(false);
  const router = useRouter(),
    [busy, start] = useTransition(),
    [feedback, setFeedback] = useState<MutationFeedback>(null);
  function run(
    work: () => Promise<ActionResult>,
    successMessage = "Saved successfully.",
  ) {
    if (locked.current) return;
    locked.current = true;
    setFeedback(null);
    start(async () => {
      try {
        const result = await work();
        if (result.ok) {
          setFeedback({ variant: "success", message: successMessage });
          toast.success(successMessage);
          router.refresh();
        } else {
          setFeedback({ variant: "error", message: result.error });
          toast.error(result.error);
        }
      } catch {
        const message =
          "Could not confirm the save. Check your connection and try again. Your form values are still here.";
        setFeedback({ variant: "error", message });
        toast.error(message);
      } finally {
        locked.current = false;
      }
    });
  }
  return {
    busy,
    message: feedback?.message ?? "",
    feedback,
    run,
    clearFeedback: () => setFeedback(null),
    invalid: () =>
      setFeedback({
        variant: "error",
        message:
          "Please check the required fields and highlighted values before saving.",
      }),
  };
}
function FlashMutationFeedback({
  busy,
  feedback,
  pendingLabel,
}: {
  busy: boolean;
  feedback: MutationFeedback;
  pendingLabel: string;
}) {
  if (busy)
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground"
      >
        <LoaderCircle
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        {pendingLabel} Please wait.
      </p>
    );
  if (!feedback) return null;
  if (feedback.variant === "error")
    return <FormMessage variant="error">{feedback.message}</FormMessage>;
  return (
    <div role="status">
      <FormMessage variant="success">{feedback.message}</FormMessage>
    </div>
  );
}
export function FlashAssignForm({
  sets,
  levels,
  groups,
}: {
  sets: { id: string; name: string }[];
  levels: { id: string; name: string }[];
  groups: {
    id: string;
    name: string;
    students: { id: string; name: string }[];
  }[];
}) {
  const { busy, feedback, run, clearFeedback, invalid } = useFlashMutation();
  const [groupId, setGroup] = useState(groups[0]?.id ?? "");
  const requestId = useRef<string | undefined>(undefined);
  return (
    <form
      className="flash-panel space-y-4"
      aria-label="Assign Flash Anzan"
      aria-busy={busy}
      onInvalidCapture={invalid}
      onChange={() => {
        requestId.current = undefined;
        clearFeedback();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(async () => {
          requestId.current ??= crypto.randomUUID();
          const result = await assignAction({
            requestId: requestId.current,
            setId: String(f.get("setId")),
            levelId: String(f.get("levelId")),
            groupId,
            studentId: String(f.get("studentId") || "") || undefined,
            opensAt: new Date(String(f.get("opensAt"))).toISOString(),
            dueAt: f.get("dueAt")
              ? new Date(String(f.get("dueAt"))).toISOString()
              : undefined,
            attemptLimit: Number(f.get("attemptLimit")),
          });
          if (result.ok) requestId.current = undefined;
          return result;
        }, "Flash Anzan assignment created successfully.");
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <div>
          <p className="flash-eyebrow">Assignment</p>
          <h2 className="text-xl font-semibold">Send a focused challenge</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flash-field">
            Published set
            <select name="setId" required>
              <option value="">Choose a set</option>
              {sets.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flash-field">
            Flash level
            <select name="levelId" required>
              <option value="">Choose a level</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flash-field">
            Authorized group
            <select
              value={groupId}
              required
              onChange={(e) => setGroup(e.target.value)}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flash-field">
            Recipients
            <select name="studentId" key={groupId}>
              <option value="">Entire group</option>
              {groups
                .find((g) => g.id === groupId)
                ?.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="flash-field">
            Available from (your local time)
            <input type="datetime-local" name="opensAt" required />
          </label>
          <label className="flash-field">
            Due time (optional, your local time)
            <input type="datetime-local" name="dueAt" />
          </label>
          <label className="flash-field">
            Attempt limit
            <input
              name="attemptLimit"
              type="number"
              min={1}
              max={20}
              defaultValue={3}
              required
            />
          </label>
        </div>
        <p className="text-sm text-muted-foreground">
          Current group members are captured when assigned. Later group moves
          preserve their history. New group members need a new assignment.
        </p>
        <Button
          type="submit"
          disabled={busy || !sets.length || !levels.length || !groups.length}
        >
          {busy && (
            <LoaderCircle
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
          {busy ? "Assigning…" : "Assign Flash Anzan"}
        </Button>
      </fieldset>
      <FlashMutationFeedback
        busy={busy}
        feedback={feedback}
        pendingLabel="Assigning Flash Anzan…"
      />
    </form>
  );
}
type LevelInput = {
  id?: string;
  name: string;
  orderIndex: number;
  isActive: boolean;
} & FlashRule;
export function FlashLevelForm({ initial }: { initial?: LevelInput }) {
  const { busy, feedback, run, clearFeedback, invalid } = useFlashMutation();
  return (
    <form
      className="flash-panel space-y-4"
      aria-label={
        initial ? `Edit Flash level ${initial.name}` : "Create Flash level"
      }
      aria-busy={busy}
      onChange={clearFeedback}
      onInvalidCapture={invalid}
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(
          () =>
            levelAction({
              id: initial?.id,
              name: String(f.get("name")),
              orderIndex: Number(f.get("orderIndex")),
              isActive: f.get("isActive") === "on",
              minAccuracy: Number(f.get("minAccuracy")),
              requiredPasses: Number(f.get("requiredPasses")),
              consecutive: f.get("consecutive") === "on",
              minQuestions: Number(f.get("minQuestions")),
              maxIntervalMs: Math.round(Number(f.get("maxInterval")) * 1000),
              requiresApproval: f.get("requiresApproval") === "on",
            }),
          `Flash level "${String(f.get("name")).trim()}" ${initial ? "updated" : "created"} successfully.`,
        );
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <h3 className="font-semibold">
          {initial ? `Edit ${initial.name}` : "Add independent Flash level"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flash-field">
            Name
            <input
              name="name"
              defaultValue={initial?.name}
              maxLength={80}
              required
            />
          </label>
          {(
            [
              {
                name: "orderIndex",
                label: "Order",
                value: initial?.orderIndex ?? 1,
                max: 9999,
              },
              {
                name: "minAccuracy",
                label: "Minimum accuracy (%)",
                value: initial?.minAccuracy ?? 80,
                max: 100,
              },
              {
                name: "requiredPasses",
                label: "Successful attempts",
                value: initial?.requiredPasses ?? 2,
                max: 20,
              },
              {
                name: "minQuestions",
                label: "Minimum questions",
                value: initial?.minQuestions ?? 2,
                max: 50,
              },
            ] as const
          ).map((f) => (
            <label className="flash-field" key={f.name}>
              {f.label}
              <input
                type="number"
                name={f.name}
                min={1}
                max={f.max}
                defaultValue={f.value}
                required
              />
            </label>
          ))}
          <label className="flash-field">
            Maximum number interval (seconds)
            <input
              name="maxInterval"
              type="number"
              min="0.2"
              max={10}
              step="0.001"
              defaultValue={(initial?.maxIntervalMs ?? 2000) / 1000}
              required
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-5">
          <label>
            <input
              name="consecutive"
              type="checkbox"
              defaultChecked={initial?.consecutive ?? true}
            />{" "}
            Consecutive passes
          </label>
          <label>
            <input
              name="requiresApproval"
              type="checkbox"
              defaultChecked={initial?.requiresApproval ?? false}
            />{" "}
            Teacher approval required
          </label>
          <label>
            <input
              name="isActive"
              type="checkbox"
              defaultChecked={initial?.isActive ?? true}
            />{" "}
            Active
          </label>
        </div>
        <Button type="submit" disabled={busy}>
          {busy && (
            <LoaderCircle
              className="animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
          {busy
            ? initial
              ? "Saving changes…"
              : "Creating level…"
            : "Save Flash level"}
        </Button>
      </fieldset>
      <FlashMutationFeedback
        busy={busy}
        feedback={feedback}
        pendingLabel={initial ? "Saving Flash level…" : "Creating Flash level…"}
      />
    </form>
  );
}
export function FlashAssignmentButtons({ id }: { id: string }) {
  const { busy, message, run } = useFlashMutation();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Cancel this assignment? Existing results will be retained.",
              )
            )
              run(() => assignmentStatusAction(id, "CANCELED"));
          }}
        >
          Cancel assignment
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Archive this assignment? Student history will be retained.",
              )
            )
              run(() => assignmentStatusAction(id, "ARCHIVED"));
          }}
        >
          Archive
        </Button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
export function FlashPromotionButton({ id }: { id: string }) {
  const { busy, message, run } = useFlashMutation();
  return (
    <div>
      <Button disabled={busy} onClick={() => run(() => promotionAction(id))}>
        {busy ? "Approving…" : "Approve Flash level-up"}
      </Button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
