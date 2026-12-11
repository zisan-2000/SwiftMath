import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { HomeworkSubmissionStatus, Role } from "@/lib/generated/prisma/enums";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { HomeworkError, reviewHomeworkSubmission } from "@/server/homework";
import { can } from "@/server/permissions";

function reply(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  // Use the configured public origin behind the hosting proxy.
  if (request.headers.get("origin") !== new URL(process.env.BETTER_AUTH_URL || request.url).origin) {
    return reply({ error: "Open the homework review from your teaching workspace." }, 403);
  }
  const user = await getCurrentUser();
  if (!user) return reply({ error: "Sign back into this teacher account, then retry here. Your draft is still here.", signInRequired: true }, 401);
  if (user.role !== Role.TEACHER || !(await can(user, PERMISSIONS.HOMEWORK_MANAGE))) {
    return reply({ error: "You do not have permission to review this homework." }, 403);
  }
  const active = await prisma.user.findFirst({
    where: { id: user.id, role: Role.TEACHER, instituteId: user.instituteId, isActive: true, institute: { isActive: true } },
    select: { id: true },
  });
  if (!active) return reply({ error: "This teacher account is unavailable." }, 403);

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Invalid review details." }, 400);
  const fields = body as Record<string, unknown>;
  if (fields.teacherId !== user.id || fields.instituteId !== user.instituteId) {
    return reply({ error: "Sign back into the teacher account that opened this review. Your draft is still here.", signInRequired: true }, 403);
  }
  const { submissionId, expectedUpdatedAt, status, score, comment } = fields;
  if (typeof submissionId !== "string" || typeof expectedUpdatedAt !== "string"
    || typeof status !== "string" || typeof score !== "string" || typeof comment !== "string") {
    return reply({ error: "Invalid review details." }, 400);
  }

  let saved;
  try {
    saved = await reviewHomeworkSubmission(user, {
      submissionId, expectedUpdatedAt, status: status as HomeworkSubmissionStatus,
      score: score.trim() ? Number(score) : null, comment,
    });
  } catch (error) {
    if (error instanceof HomeworkError) return reply({ error: error.message }, 409);
    throw error;
  }
  revalidatePath("/teacher/homework/history");
  revalidatePath("/student/homework");
  return reply({ ok: true, message: "Review saved successfully.", expectedUpdatedAt: saved.updatedAt.toISOString() }, 200);
}
