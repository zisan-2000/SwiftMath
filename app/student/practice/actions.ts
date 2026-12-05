"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { PracticeMode } from "@/lib/generated/prisma/enums";
import { PERMISSIONS } from "@/lib/permissions";
import { requirePermission, requireUser } from "@/lib/session";
import {
  startPracticeSession,
  submitPracticeSession,
  type PracticeSubmitTelemetry,
  type SubmitResult,
} from "@/server/practice";
import { LevelAccessError } from "@/server/level-access";
import { InsufficientBankError } from "@/lib/question-bank";
import { prisma } from "@/lib/prisma";
import { can } from "@/server/permissions";

/** Parse the optional mode field from a start-practice form. */
function parsePracticeMode(formData: FormData): PracticeMode {
  const raw = String(formData.get("mode") ?? "")
    .trim()
    .toLowerCase();
  if (raw === "review") return PracticeMode.REVIEW;
  if (raw === "challenge") return PracticeMode.CHALLENGE;
  return PracticeMode.STANDARD;
}

/**
 * Start a new session at the student's current level, then open it.
 * Hidden input `mode=review` starts an untimed review drill.
 */
export async function startSessionAction(formData: FormData) {
  const student = await requirePermission(PERMISSIONS.STUDENT_PRACTICE_START);
  const mode = parsePracticeMode(formData);

  let sessionId: string;
  try {
    sessionId = await startPracticeSession(student, mode);
  } catch (error) {
    if (error instanceof LevelAccessError) {
      redirect("/student/practice?locked=1");
    }
    if (error instanceof InsufficientBankError) {
      redirect("/student/practice?bank=1");
    }
    redirect("/student/practice?start=failed");
  }

  redirect(`/student/practice/${sessionId}`);
}

/**
 * Grade a submission. Called directly from the client runner. The server owns
 * all timing/scoring; the only thing trusted from the client is the raw answers.
 */
export async function submitSessionAction(
  sessionId: string,
  answers: { id: string; answer: number | null }[],
  telemetry: PracticeSubmitTelemetry = {},
): Promise<SubmitResult> {
  const student = await requirePermission(PERMISSIONS.STUDENT_PRACTICE_SUBMIT);

  const result = await submitPracticeSession(
    student,
    sessionId,
    answers,
    telemetry,
  );

  revalidatePath(`/student/practice/${sessionId}`);
  revalidatePath("/student/practice");
  revalidatePath("/student");
  return result;
}

/** Read a receipt for reconciliation or another open tab, without grading again. */
export async function getPracticeSubmissionStatusAction(sessionId: string) {
  const student = await requireUser();
  // A passive receipt check must not take over the runner's navigation.
  if (!(await can(student, PERMISSIONS.STUDENT_PRACTICE_SUBMIT))) return null;
  const session = await prisma.practiceSession.findFirst({
    where: {
      id: sessionId,
      studentId: student.id,
      instituteId: student.instituteId,
    },
    select: { status: true },
  });
  return session?.status ?? null;
}
