import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { reviewHomeworkAction } from "@/app/teacher/groups/[groupId]/homework/actions";
import { HomeworkPhotoViewer } from "@/components/homework/homework-photo-viewer";
import { TeacherHomeworkPhotos } from "@/components/teacher/v7/homework-photos";
import { TeacherReviewLink, TeacherReviewScroll } from "@/components/teacher/v7/homework-review-navigation";
import { HomeworkReviewForm } from "@/components/homework/homework-review-form";
import { HomeworkTimingSummary } from "@/components/homework/homework-timing-summary";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HomeworkSubmissionStatus } from "@/lib/generated/prisma/enums";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { getTeacherOccurrence } from "@/server/homework";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";
import { PERMISSIONS } from "@/lib/permissions";
import { can } from "@/server/permissions";

export const metadata: Metadata = { title: "Homework record" };

const statusLabels: Record<string, string> = {
  SUBMITTED: "Awaiting review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RESUBMISSION_REQUESTED: "Resubmission requested",
  IN_PROGRESS: "In progress",
  INCOMPLETE: "Incomplete",
  MISSING: "Missing",
  UPCOMING: "Upcoming",
  "NOT STARTED": "Not started",
};

export default async function HomeworkOccurrencePage({ params, searchParams }: { params: Promise<{ groupId: string; occurrenceId: string }>; searchParams: Promise<{ error?: string; success?: string; q?: string; status?: string; timing?: string; academicLevel?: string; review?: string }> }) {
  const { groupId, occurrenceId } = await params;
  const [{ teacher, institute, group }, query] = await Promise.all([loadTeacherGroupPageContext(groupId), searchParams]);
  const [occurrence, mayReview] = await Promise.all([
    getTeacherOccurrence(teacher, occurrenceId),
    can(teacher, PERMISSIONS.HOMEWORK_MANAGE),
  ]);
  if (!occurrence || occurrence.schedule.originGroupId !== groupId) notFound();
  const now = new Date();
  const statusFor = (expectation: (typeof occurrence.expectations)[number]) => {
    const latest = expectation.submissions[0];
    return latest
      ? latest.status === HomeworkSubmissionStatus.IN_PROGRESS && occurrence.dueAt < now ? "INCOMPLETE" : latest.status
      : occurrence.opensAt > now ? "UPCOMING" : occurrence.dueAt < now ? "MISSING" : "NOT STARTED";
  };
  const nameQuery = query.q?.trim().toLowerCase() ?? "";
  const academicLevels = [...new Set(occurrence.expectations.map((row) => row.academicLevelNameSnapshot).filter((name): name is string => Boolean(name)))].sort();
  const expectations = occurrence.expectations.filter((row) => {
    const latest = row.submissions[0];
    if (nameQuery && !row.student.name.toLowerCase().includes(nameQuery) && !row.submissions.some((attempt) => attempt.pageNumber.toLowerCase().includes(nameQuery))) return false;
    if (query.status && statusFor(row) !== query.status) return false;
    if (query.academicLevel && row.academicLevelNameSnapshot !== query.academicLevel) return false;
    if (query.timing === "late" && !latest?.isLate) return false;
    if (query.timing === "on-time" && (!latest?.submittedAt || latest.isLate)) return false;
    return true;
  });

  const selected = expectations.find((row) => row.id === query.review)
    ?? expectations.find((row) => statusFor(row) === "SUBMITTED")
    ?? expectations[0];
  const selectedIndex = selected ? expectations.indexOf(selected) : -1;
  const latest = selected?.submissions[0];
  const baseHref = `/teacher/groups/${groupId}/homework/${occurrenceId}`;
  const filters = { q: query.q, status: query.status, timing: query.timing, academicLevel: query.academicLevel };
  function reviewHref(id: string) {
    const search = new URLSearchParams({ review: id });
    for (const [key, value] of Object.entries(filters)) if (value) search.set(key, value);
    return `${baseHref}?${search}#review-work`;
  }
  function statusBadge(status: string) {
    const tone = status === "APPROVED" ? "success" : status === "SUBMITTED" || status === "RESUBMISSION_REQUESTED"
      ? "warning" : status === "REJECTED" || status === "MISSING" ? "critical" : undefined;
    return <span className="tv7-status" data-tone={tone}>{statusLabels[status] ?? status}</span>;
  }
  const previous = expectations[selectedIndex - 1];
  const next = selectedIndex >= 0 ? expectations[selectedIndex + 1] : undefined;
  const canGrade = mayReview && latest && latest.status !== HomeworkSubmissionStatus.IN_PROGRESS;

  return (
    <TeacherGroupShell
      user={teacher} institute={institute} groupId={groupId} groupName={group.name}
      focused
      title={occurrence.schedule.title}
      subtitle={`${group.name} · Due ${formatDhakaDateTime(occurrence.dueAt)}`}
      backHref={`/teacher/groups/${groupId}/homework`} backLabel="Back to homework"
    >
      <div className="tv7-review-layout">
        <TeacherReviewScroll requestedReview={query.review} />
        {(query.error || query.success) && <p role={query.error ? "alert" : "status"} className={query.error ? "text-destructive" : "text-success"}>{query.error ?? query.success}</p>}
        <details className="tv7-disclosure" open={Object.values(filters).some(Boolean) || undefined}>
          <summary>Filter submissions</summary>
          <form method="get" className="tv7-review-filters">
            <label>Student or page<Input name="q" defaultValue={query.q} placeholder="Name or page" /></label>
            <label>Academic level
              <select name="academicLevel" defaultValue={query.academicLevel ?? ""}>
                <option value="">All levels</option>
                {academicLevels.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label>Status
              <select name="status" defaultValue={query.status ?? ""}>
                <option value="">All statuses</option>
                {["MISSING", "INCOMPLETE", "SUBMITTED", "APPROVED", "REJECTED", "RESUBMISSION_REQUESTED"].map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
              </select>
            </label>
            <label>Timing
              <select name="timing" defaultValue={query.timing ?? ""}>
                <option value="">On time or late</option><option value="on-time">On time</option><option value="late">Late</option>
              </select>
            </label>
            <div className="tv7-review-actions"><Button type="submit">Filter</Button><Link className="tv7-secondary" href={baseHref}>Clear</Link></div>
          </form>
        </details>

        {selected ? (
          <>
            <article id="review-work" className="tv7-review" aria-labelledby="review-student" tabIndex={-1}>
              <div className="tv7-review-nav" aria-label="Submission navigation">
                <p className="tv7-number">Student {selectedIndex + 1} of {expectations.length}</p>
                <div className="tv7-review-actions">
                  {previous && <TeacherReviewLink className="tv7-secondary" href={reviewHref(previous.id)}>Previous</TeacherReviewLink>}
                  {next && <TeacherReviewLink className="tv7-secondary" href={reviewHref(next.id)}>Next</TeacherReviewLink>}
                </div>
              </div>
              <h2 id="review-student" dir="auto">{selected.student.name}</h2>
              <div className="tv7-review-meta">
                {statusBadge(statusFor(selected))}
                <span>{selected.academicLevelNameSnapshot ?? "Academic level was unassigned"}</span>
                {latest && <><span>Attempt {latest.attemptNumber}</span><span>Page {latest.pageNumber}</span></>}
                {latest?.isLate && <span className="tv7-status" data-tone="warning">Late</span>}
                {latest?.isOverTimeLimit && <span className="tv7-status" data-tone="warning">Over timer</span>}
              </div>
              {!latest ? <p>No submission yet.</p> : (
                <div className="tv7-review-layout" data-split="">
                  <div className="tv7-review-evidence">
                    <TeacherHomeworkPhotos key={latest.id} submissionId={latest.id} studentName={selected.student.name} hasFinal={Boolean(latest.finalPhotoKey)} />
                    {canGrade && <a className="tv7-secondary tv7-grade-jump" href={`#score-${latest.id}`}>Go to score</a>}
                  </div>
                  <div className="tv7-review-layout">
                    <HomeworkTimingSummary startedAt={latest.startedAt} submittedAt={latest.submittedAt} completionSeconds={latest.completionSeconds} />
                    {latest.status !== HomeworkSubmissionStatus.IN_PROGRESS && (
                      mayReview ? <HomeworkReviewForm
                        key={latest.id} protectDraft action={reviewHomeworkAction}
                        reviewIdentity={{ teacherId: teacher.id, instituteId: teacher.instituteId }}
                        hiddenFields={{ groupId, occurrenceId, submissionId: latest.id, expectedUpdatedAt: latest.updatedAt.toISOString() }}
                        maxScore={occurrence.maxScoreSnapshot.toString()} initialScore={latest.score?.toString() ?? ""} initialComment={latest.teacherComment ?? ""}
                      /> : (
                        <div>
                          {latest.score && <p>Score {latest.score.toString()} / {occurrence.maxScoreSnapshot.toString()}</p>}
                          {latest.teacherComment && <p>{latest.teacherComment}</p>}
                          <p className="text-sm text-muted-foreground">Your account can view this submission. Review requires homework management permission.</p>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </article>
            {selected.submissions.length > 1 && (
              <details className="tv7-disclosure">
                <summary>All attempts ({selected.submissions.length})</summary>
                <div className="tv7-review-layout">
                  {selected.submissions.map((attempt) => (
                    <div key={attempt.id} className="tv7-review">
                      <div className="tv7-review-meta"><strong>Attempt {attempt.attemptNumber} · Page {attempt.pageNumber}</strong>{statusBadge(attempt.status)}</div>
                      <HomeworkTimingSummary startedAt={attempt.startedAt} submittedAt={attempt.submittedAt} completionSeconds={attempt.completionSeconds} />
                      <div className="tv7-review-actions">
                        <HomeworkPhotoViewer submissionId={attempt.id} kind="first" label="First photo" studentName={selected.student.name} inspection />
                        {attempt.finalPhotoKey && <HomeworkPhotoViewer submissionId={attempt.id} kind="final" label="Final photo" studentName={selected.student.name} inspection />}
                      </div>
                    </div>
                  ))}
                </div>
              </details>
            )}
            <details className="tv7-disclosure">
              <summary>All students ({expectations.length})</summary>
              <ul className="tv7-review-queue">
                {expectations.map((row) => (
                  <li key={row.id}><TeacherReviewLink href={reviewHref(row.id)} aria-current={selected.id === row.id ? "page" : undefined}>
                    <span>{row.student.name}</span>{statusBadge(statusFor(row))}
                  </TeacherReviewLink></li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <p className="tv7-empty">{occurrence.expectations.length ? "No students match these filters." : "The roster will be frozen when this homework opens."}</p>
        )}
      </div>
    </TeacherGroupShell>
  );
}
