import "server-only";

import { PracticeMode, SessionStatus } from "@/lib/generated/prisma/enums";
import { dateOnlyInDhaka, dhakaDateTime } from "@/lib/homework-schedule";
import { prisma } from "@/lib/prisma";

/** Today's mission is derived from a saved Standard Practice result. */
export function findStudentDailyMission(studentId: string, instituteId: string, now: Date) {
  return prisma.practiceSession.findFirst({
    where: {
      studentId,
      instituteId,
      mode: PracticeMode.STANDARD,
      status: SessionStatus.COMPLETED,
      submittedAt: { gte: dhakaDateTime(dateOnlyInDhaka(now), 0), lte: now },
    },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    select: { id: true, leveledUp: true },
  });
}
