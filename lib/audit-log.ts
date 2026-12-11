// Audit trail helpers — labels and summary formatting (framework-agnostic).

import { AuditAction } from "@/lib/generated/prisma/enums";
import { formatDhakaDateTime } from "@/lib/dhaka-date-time";
import { parseClassDate, todayInDhaka } from "@/lib/class-performance";
import { dhakaDateTime } from "@/lib/homework-schedule";

/** Truncate long question prompts for log lines. */
export function truncateAuditPrompt(prompt: string, maxLength = 48): string {
  const trimmed = prompt.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1)}…`;
}

/** Human-readable action label for admin UI badges. */
export function formatAuditActionLabel(action: AuditAction): string {
  switch (action) {
    case AuditAction.GROUP_TEACHERS_UPDATED:
      return "Group teachers updated";
    case AuditAction.QUESTION_CREATED:
      return "Question added";
    case AuditAction.QUESTION_UPDATED:
      return "Question edited";
    case AuditAction.QUESTION_DELETED:
      return "Question deleted";
    case AuditAction.QUESTION_PUBLISHED:
      return "Published";
    case AuditAction.QUESTION_UNPUBLISHED:
      return "Moved to draft";
    case AuditAction.QUESTION_ENABLED:
      return "Enabled (institute)";
    case AuditAction.QUESTION_DISABLED:
      return "Disabled (institute)";
    case AuditAction.QUESTIONS_IMPORTED:
      return "CSV import";
    case AuditAction.QUESTIONS_REORDERED:
      return "Reordered";
    case AuditAction.GROUP_QUESTION_ENABLED:
      return "Enabled (group)";
    case AuditAction.GROUP_QUESTION_DISABLED:
      return "Disabled (group)";
    case AuditAction.CURRICULUM_VERSION_BUMPED:
      return "Curriculum bump";
    case AuditAction.LEVEL_BANK_ONLY_ENABLED:
      return "Bank-only on";
    case AuditAction.LEVEL_BANK_ONLY_DISABLED:
      return "Bank-only off";
    case AuditAction.PERMISSION_GRANTED:
      return "Permission granted";
    case AuditAction.PERMISSION_REVOKED:
      return "Permission revoked";
    case AuditAction.CLASS_PERFORMANCE_RECORDED:
      return "Class performance recorded";
    case AuditAction.CLASS_PERFORMANCE_UPDATED:
      return "Class performance updated";
    case AuditAction.ACADEMIC_LEVEL_CREATED:
      return "Academic level created";
    case AuditAction.ACADEMIC_LEVEL_UPDATED:
      return "Academic level updated";
    case AuditAction.STUDENT_ACADEMIC_LEVEL_CHANGED:
      return "Student academic level changed";
    case AuditAction.HOMEWORK_SCHEDULE_CREATED:
      return "Homework schedule created";
    case AuditAction.HOMEWORK_SCHEDULE_UPDATED:
      return "Homework schedule updated";
    case AuditAction.HOMEWORK_SUBMISSION_REVIEWED:
      return "Homework submission reviewed";
  }
}

/** Actions shown in the admin activity filter dropdown. */
export const AUDIT_ACTION_FILTER_OPTIONS: AuditAction[] = [
  AuditAction.GROUP_TEACHERS_UPDATED,
  AuditAction.GROUP_QUESTION_DISABLED,
  AuditAction.GROUP_QUESTION_ENABLED,
  AuditAction.QUESTION_PUBLISHED,
  AuditAction.QUESTION_UNPUBLISHED,
  AuditAction.QUESTION_ENABLED,
  AuditAction.QUESTION_DISABLED,
  AuditAction.QUESTIONS_IMPORTED,
  AuditAction.QUESTIONS_REORDERED,
  AuditAction.CURRICULUM_VERSION_BUMPED,
  AuditAction.PERMISSION_GRANTED,
  AuditAction.PERMISSION_REVOKED,
  AuditAction.CLASS_PERFORMANCE_RECORDED,
  AuditAction.CLASS_PERFORMANCE_UPDATED,
  AuditAction.LEVEL_BANK_ONLY_ENABLED,
  AuditAction.LEVEL_BANK_ONLY_DISABLED,
  AuditAction.QUESTION_CREATED,
  AuditAction.QUESTION_UPDATED,
  AuditAction.QUESTION_DELETED,
  AuditAction.ACADEMIC_LEVEL_CREATED,
  AuditAction.ACADEMIC_LEVEL_UPDATED,
  AuditAction.STUDENT_ACADEMIC_LEVEL_CHANGED,
  AuditAction.HOMEWORK_SCHEDULE_CREATED,
  AuditAction.HOMEWORK_SCHEDULE_UPDATED,
  AuditAction.HOMEWORK_SUBMISSION_REVIEWED,
];

/** Parse `?action=` for the activity log filter. */
export function parseAuditActionFilter(
  value: string | undefined,
): AuditAction | null {
  if (!value) return null;
  return AUDIT_ACTION_FILTER_OPTIONS.includes(value as AuditAction)
    ? (value as AuditAction)
    : null;
}

/** Teacher-scoped audit actions (group question overrides only). */
export const TEACHER_AUDIT_ACTIONS: AuditAction[] = [
  AuditAction.GROUP_QUESTION_ENABLED,
  AuditAction.GROUP_QUESTION_DISABLED,
  AuditAction.CLASS_PERFORMANCE_RECORDED,
  AuditAction.CLASS_PERFORMANCE_UPDATED,
];

/** Build a teacher activity log URL, optionally filtered to one group. */
export function teacherActivityHref(
  options: { groupId?: string | null; page?: number } = {},
): string {
  const params = new URLSearchParams();
  if (options.groupId) params.set("group", options.groupId);
  if (options.page && options.page > 1) params.set("page", String(options.page));
  const qs = params.toString();
  return qs ? `/teacher/activity?${qs}` : "/teacher/activity";
}

/** Parse `?group=` for teacher activity scope. */
export function parseTeacherActivityGroupFilter(
  value: string | undefined,
): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Format timestamp for activity list rows. */
export const formatAuditTimestamp = formatDhakaDateTime;

/** A range of Bangladesh calendar days, inclusive of the last day. */
export function parseAuditDateRange(from?: string, to?: string) {
  if ((from !== undefined && typeof from !== "string") || (to !== undefined && typeof to !== "string")) return null;
  const start = from ? parseClassDate(from) : null;
  const end = to ? parseClassDate(to) : null;
  if ((from && !start) || (to && !end) || (start && end && start > end)) {
    return null;
  }
  return {
    gte: start ? dhakaDateTime(start, 0) : undefined,
    lt: end ? dhakaDateTime(end, 1440) : undefined,
  };
}

export function recentAuditDates(days: number, now = new Date()) {
  const to = todayInDhaka(now);
  const start = new Date(`${to}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { from: start.toISOString().slice(0, 10), to };
}
