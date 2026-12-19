"use server";
import { PERMISSIONS } from "@/lib/permissions";
import { requirePermission } from "@/lib/session";
import { begin, finish } from "@/server/smart-coach";
import type { Check } from "@/lib/smart-coach/progress";

async function owner() {
  const user = await requirePermission(PERMISSIONS.COACH_LEARN);
  return { studentId: user.id, instituteId: user.instituteId };
}
export async function startLesson(lesson: string) {
  return begin(await owner(), lesson);
}
export async function saveLesson(
  id: string,
  checks: Check[][],
  seconds: number,
) {
  return finish(await owner(), id, checks, seconds);
}
