import "server-only";

import { prisma } from "@/lib/prisma";
import { dateOnlyInDhaka, formatDhakaDateTime } from "@/lib/homework-schedule";
import {
  HomeworkScheduleStatus,
  HomeworkSubmissionStatus,
} from "@/lib/generated/prisma/enums";

const submissionLabels = {
  IN_PROGRESS: "In progress",
  SUBMITTED: "Awaiting feedback",
  APPROVED: "Reviewed",
  REJECTED: "Returned",
  RESUBMISSION_REQUESTED: "Resubmit",
} satisfies Record<HomeworkSubmissionStatus, string>;

export interface DashboardHomeworkItem {
  id: string;
  title: string;
  timing: { label: "Due" | "Opens"; iso: string; text: string } | null;
  status: string;
  tone: "warning" | "info" | "neutral" | "success";
  feedback?: string;
}

const assignmentSelect = {
  id: true,
  occurrence: {
    select: {
      dueAt: true,
      opensAt: true,
      schedule: { select: { title: true } },
    },
  },
  submissions: {
    orderBy: { attemptNumber: "desc" },
    take: 1,
    select: { status: true, teacherComment: true },
  },
} as const;

export async function getStudentDashboardHomework(
  studentId: string,
  instituteId: string,
  now: Date,
): Promise<DashboardHomeworkItem[]> {
  const occurrence = {
    cancelledAt: null,
    schedule: { status: { not: HomeworkScheduleStatus.ARCHIVED } },
  };
  const select = assignmentSelect;
  const [current, past] = await Promise.all([
    prisma.homeworkExpectation.findMany({
      where: { studentId, instituteId, occurrence: { ...occurrence, dueAt: { gte: now } } },
      orderBy: { occurrence: { dueAt: "asc" } },
      select,
      take: 8,
    }),
    prisma.homeworkExpectation.findMany({
      where: {
        studentId,
        instituteId,
        occurrence: { ...occurrence, dueAt: { lt: now } },
        submissions: { some: { submittedAt: { not: null } } },
      },
      orderBy: { occurrence: { dueAt: "desc" } },
      select,
      take: 3,
    }),
  ]);
  const today = dateOnlyInDhaka(now).getTime();
  return [...current, ...past].map((row) => {
    const { dueAt, opensAt, schedule } = row.occurrence;
    const latest = row.submissions[0];
    const submission = latest?.status;
    const target = opensAt > now ? opensAt : dueAt;
    const dueSoon = dueAt >= now && dueAt.getTime() - now.getTime() <= 86_400_000;
    const dueToday = dueSoon && dateOnlyInDhaka(dueAt).getTime() === today;
    const status = submission
      ? submission === HomeworkSubmissionStatus.IN_PROGRESS && dueAt < now
        ? "Incomplete"
        : submissionLabels[submission]
      : opensAt > now
        ? "Upcoming"
        : dueToday ? "Due today" : dueSoon ? "Due soon" : "Open";
    const reviewed = submission === HomeworkSubmissionStatus.APPROVED ||
      submission === HomeworkSubmissionStatus.REJECTED ||
      submission === HomeworkSubmissionStatus.RESUBMISSION_REQUESTED;
    return {
      id: row.id,
      title: schedule.title,
      status,
      tone: status === "Reviewed" ? "success" : status === "Due today" || status === "Due soon" || status === "Resubmit" ? "warning" : "info",
      ...(reviewed && latest?.teacherComment?.trim() ? { feedback: latest.teacherComment } : {}),
      timing: submission && [HomeworkSubmissionStatus.SUBMITTED, HomeworkSubmissionStatus.APPROVED, HomeworkSubmissionStatus.REJECTED].some(value => value === submission)
        ? null
        : { label: target === opensAt ? "Opens" : "Due", iso: target.toISOString(), text: formatDhakaDateTime(target) },
    } satisfies DashboardHomeworkItem;
  }).sort((a, b) => homeworkPriority(a.status) - homeworkPriority(b.status)).slice(0, 4);
}

function homeworkPriority(status: string): number {
  if (status === "Resubmit" || status === "Due today" || status === "Due soon" || status === "In progress") return 0;
  if (status === "Open" || status === "Upcoming") return 1;
  return 2;
}
