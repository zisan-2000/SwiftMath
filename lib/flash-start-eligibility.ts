type FlashAssignmentWindow = { status: string; opensAt: Date; dueAt: Date | null };

export function flashAssignmentWindow(assignment: FlashAssignmentWindow, now: number) {
  if (assignment.status !== "ACTIVE") return "closed";
  if (assignment.opensAt.getTime() > now) return "upcoming";
  if (assignment.dueAt && assignment.dueAt.getTime() <= now) return "past-due";
  return "open";
}

export function flashAttemptRestriction(otherAttempt: boolean, used: number, limit: number) {
  if (otherAttempt) return "other-attempt";
  if (used >= limit) return "exhausted";
  return null;
}

export function flashExerciseRestriction(input: {
  levelId: string;
  levelActive: boolean;
  effectiveLevelId: string | undefined;
  dueAt: Date | null;
  now: number;
  durationMs: number;
}) {
  if (!input.effectiveLevelId) return "no-level";
  if (!input.levelActive) return "inactive-level";
  if (input.levelId !== input.effectiveLevelId) return "different-level";
  if (input.dueAt && input.now + input.durationMs > input.dueAt.getTime()) return "too-late";
  return null;
}
