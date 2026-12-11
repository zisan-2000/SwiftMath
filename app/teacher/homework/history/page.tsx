import type { Metadata } from "next";
import Link from "next/link";

import { reviewHomeworkFromHistoryAction } from "@/app/teacher/homework/history/actions";
import { HomeworkPhotoViewer } from "@/components/homework/homework-photo-viewer";
import { HomeworkReviewForm } from "@/components/homework/homework-review-form";
import { HomeworkTimingSummary } from "@/components/homework/homework-timing-summary";
import { TeacherPageShell } from "@/components/teacher/teacher-page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { TeacherHomeworkPhotos } from "@/components/teacher/v7/homework-photos";
import { Label } from "@/components/ui/label";
import { HomeworkSubmissionStatus, HomeworkTargetType } from "@/lib/generated/prisma/enums";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { getTeacherGlobalHomeworkHistory } from "@/server/homework";
import { loadTeacherPageContext } from "@/server/teacher-page";

export const metadata: Metadata = { title: "Homework History" };

interface HistorySearchParams {
  error?: string;
  success?: string;
  from?: string;
  to?: string;
  studentId?: string;
  academicLevel?: string;
  page?: string;
  status?: string;
  timing?: string;
}

export default async function TeacherHomeworkHistoryPage({
  searchParams,
}: {
  searchParams: Promise<HistorySearchParams>;
}) {
  const [{ teacher, institute }, query] = await Promise.all([loadTeacherPageContext(), searchParams]);
  const [rows, mayReview] = await Promise.all([getTeacherGlobalHomeworkHistory(teacher), can(teacher, PERMISSIONS.HOMEWORK_MANAGE)]);
  const now = new Date();
  const from = query.from ? new Date(`${query.from}T00:00:00+06:00`) : null;
  const to = query.to ? new Date(`${query.to}T23:59:59.999+06:00`) : null;
  const pageQuery = query.page?.trim().toLocaleLowerCase() ?? "";

  const statusFor = (row: (typeof rows)[number]) => {
    const latest = row.submissions[0];
    if (!latest) {
      if (row.occurrence.opensAt > now) return "UPCOMING";
      return row.occurrence.dueAt < now ? "MISSING" : "NOT STARTED";
    }
    if (latest.status === HomeworkSubmissionStatus.IN_PROGRESS && row.occurrence.dueAt < now) {
      return "INCOMPLETE";
    }
    return latest.status;
  };

  const filteredRows = rows.filter((row) => {
    const latest = row.submissions[0];
    if (from && row.occurrence.opensAt < from) return false;
    if (to && row.occurrence.opensAt > to) return false;
    if (query.studentId && row.student.id !== query.studentId) return false;
    if (query.academicLevel && row.academicLevelNameSnapshot !== query.academicLevel) return false;
    if (query.status && statusFor(row) !== query.status) return false;
    if (query.timing === "late" && !latest?.isLate) return false;
    if (query.timing === "on-time" && (!latest?.submittedAt || latest.isLate)) return false;
    if (pageQuery && !row.submissions.some((attempt) => attempt.pageNumber.toLocaleLowerCase().includes(pageQuery))) return false;
    return true;
  });

  const students = [...new Map(rows.map((row) => [row.student.id, row.student])).values()]
    .sort((left, right) => left.name.localeCompare(right.name));
  const academicLevels = [...new Set(rows.map((row) => row.academicLevelNameSnapshot).filter((name): name is string => Boolean(name)))].sort();
  return (
    <TeacherPageShell
      user={teacher}
      institute={institute}
      title="Homework History"
      subtitle="Search and review homework for your assigned groups."
      actions={<Button asChild variant="outline"><Link href="/teacher/homework">Back to homework</Link></Button>}
    >
      {(query.error || query.success) && (
        <p className={`mb-5 rounded-md border px-4 py-3 text-sm ${query.error ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-success"}`}>
          {query.error ?? query.success}
        </p>
      )}

      <div className="tv7-workspace">
      <details className="tv7-disclosure" open={query.studentId || query.from || query.to || query.academicLevel || query.page || query.timing ? true : undefined}>
        <summary>Filters · {filteredRows.length} {filteredRows.length === 1 ? "record" : "records"}</summary>
        <div className="tv7-editor">
          <form method="get" className="tv7-field-row">
            <div className="space-y-1"><Label htmlFor="from">From</Label><Input id="from" name="from" type="date" defaultValue={query.from} /></div>
            <div className="space-y-1"><Label htmlFor="to">To</Label><Input id="to" name="to" type="date" defaultValue={query.to} /></div>
            <div className="space-y-1"><Label htmlFor="studentId">Student</Label><select id="studentId" name="studentId" defaultValue={query.studentId ?? ""} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">All students</option>{students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor="academicLevel">Academic Level</Label><select id="academicLevel" name="academicLevel" defaultValue={query.academicLevel ?? ""} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">All levels</option>{academicLevels.map((name) => <option key={name} value={name}>{name}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor="page">Page number</Label><Input id="page" name="page" defaultValue={query.page} placeholder="Type full or partial page" /></div>
            <div className="space-y-1"><Label htmlFor="status">Status</Label><select id="status" name="status" defaultValue={query.status ?? ""} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">All statuses</option>{["MISSING", "INCOMPLETE", "SUBMITTED", "APPROVED", "REJECTED", "RESUBMISSION_REQUESTED", "IN_PROGRESS"].map((status) => <option key={status} value={status}>{status}</option>)}</select></div>
            <div className="space-y-1"><Label htmlFor="timing">Timing</Label><select id="timing" name="timing" defaultValue={query.timing ?? ""} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">On time or late</option><option value="on-time">On time</option><option value="late">Late</option></select></div>
            <div className="flex items-end gap-2"><Button type="submit" variant="outline">Filter history</Button><Button asChild variant="ghost"><Link href="/teacher/homework/history">Clear</Link></Button></div>
          </form>
        </div>
      </details>

      {filteredRows.length > 0 && <ul className="tv7-ledger">
        {filteredRows.map((row) => {
          const latest = row.submissions[0];
          const displayStatus = statusFor(row);
          const targetLabel = row.occurrence.schedule.targetType === HomeworkTargetType.GROUP
            ? `Group: ${row.occurrence.schedule.group?.name ?? "Historical group"}`
            : `Individual: ${row.occurrence.schedule.student?.name ?? row.student.name}`;

          return (
            <li key={row.id} className="tv7-work-row">
              <details className="tv7-disclosure">
                <summary>{row.student.name} · {row.occurrence.schedule.title}</summary>
                <div className="tv7-work-stack">
                  <p>{targetLabel} · Academic level: {row.academicLevelNameSnapshot ?? "Unassigned"}</p>
                  <p>Opens {formatDhakaDateTime(row.occurrence.opensAt)} · Due {formatDhakaDateTime(row.occurrence.dueAt)}</p>
                {!latest ? <p className="text-sm text-muted-foreground">No submission attempt.</p> : (
                  <div className="grid gap-4">
                    <div className="flex flex-wrap gap-4 text-sm">
                      <span>Attempt {latest.attemptNumber}</span><span>Page {latest.pageNumber}</span>
                      {latest.isLate && <Badge variant="destructive">Late</Badge>}
                      {latest.isOverTimeLimit && <Badge variant="outline">Over timer</Badge>}
                    </div>
                    <HomeworkTimingSummary startedAt={latest.startedAt} submittedAt={latest.submittedAt} completionSeconds={latest.completionSeconds} />
                    <TeacherHomeworkPhotos submissionId={latest.id} studentName={row.student.name} hasFinal={Boolean(latest.finalPhotoKey)} />
                    {mayReview && latest.status !== HomeworkSubmissionStatus.IN_PROGRESS && latest.finalPhotoKey && (
                      <HomeworkReviewForm key={latest.id} protectDraft reviewIdentity={{ teacherId: teacher.id, instituteId: teacher.instituteId }}
                        action={reviewHomeworkFromHistoryAction} hiddenFields={{ submissionId: latest.id, expectedUpdatedAt: latest.updatedAt.toISOString() }}
                        maxScore={row.occurrence.maxScoreSnapshot.toString()} initialScore={latest.score?.toString() ?? ""} initialComment={latest.teacherComment ?? ""} />
                    )}
                    {row.submissions.length > 1 && (
                      <details className="rounded-lg border p-4">
                        <summary className="cursor-pointer text-sm font-medium">All attempts ({row.submissions.length})</summary>
                        <div className="mt-3 grid gap-4">{row.submissions.map((attempt) => <div key={attempt.id} className="grid gap-3 border-t pt-3 text-sm"><div className="flex flex-wrap items-center gap-3"><span>Attempt {attempt.attemptNumber}</span><span>Page {attempt.pageNumber}</span><Badge variant="muted">{attempt.status}</Badge></div><HomeworkTimingSummary startedAt={attempt.startedAt} submittedAt={attempt.submittedAt} completionSeconds={attempt.completionSeconds} /><div className="flex flex-wrap gap-2"><HomeworkPhotoViewer submissionId={attempt.id} kind="first" label="First photo" studentName={row.student.name} />{attempt.finalPhotoKey && <HomeworkPhotoViewer submissionId={attempt.id} kind="final" label="Final photo" studentName={row.student.name} />}</div></div>)}</div>
                      </details>
                    )}
                  </div>
                )}
                </div>
              </details>
              <p><span className="tv7-status" data-tone={displayStatus === "APPROVED" ? "success" : displayStatus === "SUBMITTED" ? "warning" : undefined}>{displayStatus.replaceAll("_", " ").toLowerCase()}</span>  {targetLabel}</p>
            </li>
          );
        })}
      </ul>}
        {filteredRows.length === 0 && <p className="text-sm text-muted-foreground">{rows.length === 0 ? "No homework history yet." : "No homework matches these filters."}</p>}
      </div>
    </TeacherPageShell>
  );
}
