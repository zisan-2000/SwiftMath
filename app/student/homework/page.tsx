import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Camera, ChevronDown, SlidersHorizontal } from "lucide-react";

import { HomeworkPhotoUpload } from "@/components/homework/homework-photo-upload";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HomeworkLiveTimer } from "@/components/student/homework-live-timer";
import { HomeworkSubmissionStatus } from "@/lib/generated/prisma/enums";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import {
  buildHomeworkPageSuggestions,
  elapsedSecondsSince,
} from "@/lib/homework-presentation";
import { getStudentHomework } from "@/server/homework";
import { loadStudentPageContext } from "@/server/student-page";

export const metadata: Metadata = { title: "Homework" };

const statusLabels = {
  "NOT STARTED": "Ready to start",
  IN_PROGRESS: "In progress",
  UPCOMING: "Upcoming",
  MISSING: "Overdue · not submitted",
  INCOMPLETE: "Overdue · final photo needed",
  SUBMITTED: "Awaiting review",
  APPROVED: "Approved",
  REJECTED: "Returned by teacher",
  RESUBMISSION_REQUESTED: "Resubmission requested",
} as const;

const sections = [
  {
    label: "Ready and in progress",
    statuses: ["NOT STARTED", "IN_PROGRESS", "RESUBMISSION_REQUESTED"],
  },
  { label: "Upcoming", statuses: ["UPCOMING"] },
  { label: "Needs attention", statuses: ["MISSING", "INCOMPLETE", "REJECTED"] },
  { label: "Submitted and reviewed", statuses: ["SUBMITTED", "APPROVED"] },
];

export default async function StudentHomeworkPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string;
    success?: string;
    q?: string;
    from?: string;
    to?: string;
    status?: string;
    timing?: string;
    academicLevel?: string;
  }>;
}) {
  const [{ student, institute }, query] = await Promise.all([
    loadStudentPageContext(),
    searchParams,
  ]);
  const rows = await getStudentHomework(student.id, student.instituteId);
  const now = new Date();
  const pageQuery = query.q?.trim().toLowerCase() ?? "";
  const from = query.from ? new Date(`${query.from}T00:00:00+06:00`) : null;
  const to = query.to ? new Date(`${query.to}T23:59:59+06:00`) : null;
  const statusFor = (row: (typeof rows)[number]) => {
    const latest = row.submissions[0];
    return latest
      ? latest.status === HomeworkSubmissionStatus.IN_PROGRESS &&
        row.occurrence.dueAt < now
        ? "INCOMPLETE"
        : latest.status
      : row.occurrence.opensAt > now
        ? "UPCOMING"
        : row.occurrence.dueAt < now
          ? "MISSING"
          : "NOT STARTED";
  };
  const filteredRows = rows.filter((row) => {
    const latest = row.submissions[0];
    if (from && row.occurrence.opensAt < from) return false;
    if (to && row.occurrence.opensAt > to) return false;
    if (
      query.academicLevel &&
      row.academicLevelNameSnapshot !== query.academicLevel
    )
      return false;
    if (query.status && statusFor(row) !== query.status) return false;
    if (query.timing === "late" && !latest?.isLate) return false;
    if (query.timing === "on-time" && (!latest?.submittedAt || latest.isLate))
      return false;
    if (
      pageQuery &&
      !row.submissions.some((attempt) =>
        attempt.pageNumber.toLowerCase().includes(pageQuery),
      )
    )
      return false;
    return true;
  });
  const academicLevels = [
    ...new Set(
      rows
        .map((row) => row.academicLevelNameSnapshot)
        .filter((name): name is string => Boolean(name)),
    ),
  ].sort();
  const pageSuggestions = buildHomeworkPageSuggestions(
    rows.flatMap((row) => row.submissions.map((attempt) => attempt.pageNumber)),
  );

  const hasFilters = Boolean(
    query.q ||
      query.from ||
      query.to ||
      query.academicLevel ||
      query.status ||
      query.timing,
  );

  return (
    <StudentPageShell
      user={student}
      institute={institute}
      title="Homework"
      subtitle="Check deadlines, submit photos and read feedback from your teacher."
    >
      {(query.error || query.success) && (
        <p
          role={query.error ? "alert" : "status"}
          className={`sv-homework-message ${query.error ? "text-destructive" : "text-success"}`}
        >
          {query.error ?? query.success}
        </p>
      )}
      <datalist id="homework-page-suggestions">
        {pageSuggestions.map((page) => (
          <option key={page} value={page} />
        ))}
      </datalist>
      <details className="sv-homework-filters" open={hasFilters || undefined}>
        <summary>
          <SlidersHorizontal aria-hidden="true" size={17} />
          Filter assignments and history
          <ChevronDown className="ml-auto" aria-hidden="true" size={17} />
        </summary>
        <form method="get" className="sv-homework-filter-grid">
          <div>
            <Label htmlFor="q">Page</Label>
            <Input id="q" name="q" defaultValue={query.q} placeholder="77" />
          </div>
          <div>
            <Label htmlFor="from">From</Label>
            <Input
              id="from"
              name="from"
              type="date"
              defaultValue={query.from}
            />
          </div>
          <div>
            <Label htmlFor="to">To</Label>
            <Input id="to" name="to" type="date" defaultValue={query.to} />
          </div>
          <div>
            <Label htmlFor="academicLevel">Academic level</Label>
            <select
              id="academicLevel"
              name="academicLevel"
              defaultValue={query.academicLevel ?? ""}
            >
              <option value="">All</option>
              {academicLevels.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="status">Status</Label>
            <select id="status" name="status" defaultValue={query.status ?? ""}>
              <option value="">All</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="timing">Timing</Label>
            <select id="timing" name="timing" defaultValue={query.timing ?? ""}>
              <option value="">All</option>
              <option value="on-time">On time</option>
              <option value="late">Late</option>
            </select>
          </div>
          <div className="sv-homework-filter-actions">
            <Button type="submit">Apply filters</Button>
            <Button asChild variant="ghost">
              <Link href="/student/homework">Clear</Link>
            </Button>
          </div>
        </form>
      </details>
      {filteredRows.length === 0 && (
        <div className="sv-homework-empty">
          <BookOpen aria-hidden="true" size={28} />
          <h2>
            {rows.length === 0
              ? "No homework assigned yet"
              : "No homework matches these filters"}
          </h2>
          {rows.length > 0 && (
            <Button asChild variant="outline">
              <Link href="/student/homework">Show all assignments</Link>
            </Button>
          )}
        </div>
      )}
      {sections.map(({ label, statuses }) => {
        const sectionRows = filteredRows.filter((row) =>
          statuses.includes(statusFor(row)),
        );
        if (!sectionRows.length) return null;
        return (
          <section
            key={label}
            className="sv-homework-section"
            aria-label={label}
          >
            <h2>
              {label} <span>{sectionRows.length}</span>
            </h2>
            {sectionRows.map((row) => {
              const latest = row.submissions[0];
              const canStart =
                row.occurrence.opensAt <= now &&
                (!latest ||
                  latest.status ===
                    HomeworkSubmissionStatus.RESUBMISSION_REQUESTED);
              const displayStatus = statusFor(row);
              return (
                <article className="sv-homework-assignment" key={row.id}>
                  <header>
                    <div>
                      <h3>{row.occurrence.schedule.title}</h3>
                      <p>
                        {row.academicLevelNameSnapshot ??
                          "Academic level unassigned"}
                      </p>
                    </div>
                    <span
                      className="sv-assignment-status"
                      data-status={displayStatus}
                    >
                      {statusLabels[displayStatus]}
                    </span>
                  </header>
                  <dl className="sv-inline-facts">
                    <div>
                      <dt>Opens</dt>
                      <dd>{formatDhakaDateTime(row.occurrence.opensAt)}</dd>
                    </div>
                    <div>
                      <dt>Due</dt>
                      <dd>{formatDhakaDateTime(row.occurrence.dueAt)}</dd>
                    </div>
                    <div>
                      <dt>
                        Time limit
                        {row.occurrence.showTimerSnapshot
                          ? " (visible timer)"
                          : ""}
                      </dt>
                      <dd>{row.occurrence.timeLimitMinutesSnapshot} min</dd>
                    </div>
                    <div>
                      <dt>Maximum score</dt>
                      <dd>{row.occurrence.maxScoreSnapshot.toString()}</dd>
                    </div>
                  </dl>
                  {latest?.status === HomeworkSubmissionStatus.IN_PROGRESS && (
                    <div className="sv-homework-upload">
                      <h4>
                        <Camera size={18} aria-hidden="true" /> Submit your
                        final photo
                      </h4>
                      <p>
                        Attempt {latest.attemptNumber} · Page{" "}
                        {latest.pageNumber}
                      </p>
                      {row.occurrence.showTimerSnapshot && (
                        <HomeworkLiveTimer
                          key={`timer:${latest.id}`}
                          startedAt={latest.startedAt.toISOString()}
                          initialElapsedSeconds={elapsedSecondsSince(
                            latest.startedAt,
                            now,
                          )}
                        />
                      )}
                      <HomeworkPhotoUpload
                        key={`final-photo:${latest.id}`}
                        kind="FINAL"
                        submissionId={latest.id}
                        studentId={student.id}
                      />
                    </div>
                  )}
                  {canStart && (
                    <div className="sv-homework-upload">
                      <h4>
                        <Camera size={18} aria-hidden="true" />{" "}
                        {latest
                          ? "Start your new attempt"
                          : "Start this assignment"}
                      </h4>
                      <HomeworkPhotoUpload
                        key={`${row.id}:${latest?.attemptNumber ?? 0}`}
                        kind="FIRST"
                        expectationId={row.id}
                        studentId={student.id}
                      />
                    </div>
                  )}
                  {latest &&
                    latest.status !== HomeworkSubmissionStatus.IN_PROGRESS && (
                      <div className="sv-homework-feedback">
                        <p>
                          Attempt {latest.attemptNumber} · Page{" "}
                          {latest.pageNumber}
                          {latest.isLate ? " · Late" : ""}
                          {latest.isOverTimeLimit ? " · Over timer" : ""}
                        </p>
                        {latest.score != null && (
                          <strong>
                            Score {latest.score.toString()} /{" "}
                            {row.occurrence.maxScoreSnapshot.toString()}
                          </strong>
                        )}
                        {latest.teacherComment && (
                          <div>
                            <h4>Teacher feedback</h4>
                            <p>{latest.teacherComment}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-4">
                          <a
                            target="_blank"
                            rel="noreferrer"
                            href={`/api/homework/photos/${latest.id}/first`}
                          >
                            First photo
                          </a>
                          {latest.submittedAt && (
                            <a
                              target="_blank"
                              rel="noreferrer"
                              href={`/api/homework/photos/${latest.id}/final`}
                            >
                              Final photo
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  {row.submissions.length > 1 && (
                    <details className="sv-homework-attempts">
                      <summary>
                        Attempt history ({row.submissions.length})
                      </summary>
                      <ol>
                        {row.submissions.map((attempt) => (
                          <li key={attempt.id}>
                            Attempt {attempt.attemptNumber} · Page{" "}
                            {attempt.pageNumber} ·{" "}
                            {statusLabels[attempt.status]}
                            {attempt.score != null
                              ? ` · ${attempt.score.toString()}/${row.occurrence.maxScoreSnapshot.toString()}`
                              : ""}
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </article>
              );
            })}
          </section>
        );
      })}
    </StudentPageShell>
  );
}
