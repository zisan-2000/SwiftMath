import type { Metadata } from "next";

import { PracticeCenter } from "@/components/student/practice-center";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { checkStudentLevelAccess } from "@/server/level-access";
import { can } from "@/server/permissions";
import { getStudentInProgressSession, listRecentSessions } from "@/server/practice";
import { loadStudentPageContext } from "@/server/student-page";
import { resolveStudentPracticeTimeLimit } from "@/server/teacher";

import { startSessionAction } from "./actions";

export const metadata: Metadata = {
  title: "Practice",
};

export default async function PracticeHomePage({
  searchParams,
}: {
  searchParams: Promise<{ locked?: string; bank?: string; start?: string }>;
}) {
  const [{ student, institute }, params] = await Promise.all([loadStudentPageContext(), searchParams]);
  const now = new Date();
  const [profile, sessions, unfinished, mayStart] = await Promise.all([
    prisma.user.findUnique({
      where: { id: student.id },
      select: {
        academicLevel: { select: { name: true } },
        currentLevel: {
          select: {
            id: true,
            name: true,
            questionCount: true,
            timeLimitSeconds: true,
            passAccuracy: true,
          },
        },
      },
    }),
    listRecentSessions(student.id),
    getStudentInProgressSession(student.id),
    can(student, PERMISSIONS.STUDENT_PRACTICE_START),
  ]);

  const level = profile?.currentLevel ?? null;
  const [effectiveSeconds, access] = level
    ? await Promise.all([
        resolveStudentPracticeTimeLimit(student.id, level.id, level.timeLimitSeconds),
        checkStudentLevelAccess(student.id, student.instituteId, level.id),
      ])
    : [null, null] as const;

  let startError = null;
  if (params.bank === "1") {
    startError = "Your group needs more approved questions for this level. Ask your teacher or try again later.";
  } else if (params.locked === "1" && access && !access.allowed) {
    startError = access.message ?? "Your current level is locked. Ask your teacher about the next step.";
  } else if (params.start === "failed") {
    startError = "We could not open your practice session. Try again when you're ready.";
  }

  return (
    <StudentPageShell user={student} institute={institute} title="Practice center">
      <PracticeCenter
        academicLevel={profile?.academicLevel?.name ?? null}
        level={level && effectiveSeconds !== null ? { ...level, effectiveSeconds } : null}
        lockReason={access?.allowed === false ? access.message ?? "Ask your teacher about the next step." : null}
        mayStart={mayStart}
        unfinished={unfinished}
        sessions={sessions}
        now={now}
        startError={startError}
        startAction={startSessionAction}
      />
    </StudentPageShell>
  );
}
