import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, BookOpen, CalendarDays, Camera, Check, ChevronDown, ClipboardList, SlidersHorizontal } from "lucide-react";

import { HomeworkPhotoUpload } from "@/components/homework/homework-photo-upload";
import { HomeworkDeadline, HomeworkLiveTimer } from "@/components/student/homework-live-timer";
import { StudentPageShell } from "@/components/student/student-page-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildHomeworkPageSuggestions, elapsedSecondsSince } from "@/lib/homework-presentation";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { PERMISSIONS } from "@/lib/permissions";
import { getStudentHomework } from "@/server/homework";
import { can } from "@/server/permissions";
import { loadStudentPageContext } from "@/server/student-page";
import "./homework-workspace.css";

export const metadata: Metadata = { title: "Homework" };

type Assignment = Awaited<ReturnType<typeof getStudentHomework>>[number];
type Attempt = Assignment["submissions"][number];

const statusLabels = {
  "NOT STARTED": "Ready to start",
  IN_PROGRESS: "In progress",
  UPCOMING: "Upcoming",
  MISSING: "Past due · first photo needed",
  INCOMPLETE: "Past due · final photo needed",
  SUBMITTED: "Awaiting review",
  APPROVED: "Approved",
  REJECTED: "Returned by teacher",
  RESUBMISSION_REQUESTED: "Resubmission requested",
} as const;

type Status = keyof typeof statusLabels;
type AssignmentQuery = Partial<Record<"error" | "success" | "q" | "from" | "to" | "status" | "timing" | "academicLevel", string>>;

function statusFor(row: Assignment, now: Date): Status {
  const latest = row.submissions[0];
  if (latest) return latest.status === "IN_PROGRESS" && row.occurrence.dueAt < now
    ? "INCOMPLETE"
    : latest.status;
  if (row.occurrence.opensAt > now) return "UPCOMING";
  return row.occurrence.dueAt < now ? "MISSING" : "NOT STARTED";
}

function StatusLabel({ status }: { status: Status }) {
  return <span className="hw-status" data-status={status}>{statusLabels[status]}</span>;
}

function DhakaTime({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()}>{formatDhakaDateTime(date)}</time>;
}

function PhotoLink({ attempt, kind }: { attempt: Attempt; kind: "first" | "final" }) {
  return (
    <a href={`/api/homework/photos/${attempt.id}/${kind}`} target="_blank" rel="noreferrer">
      {kind === "first" ? "View first photo" : "View final photo"}<span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function AttemptDetails({ attempt, maximum }: { attempt: Attempt; maximum: string }) {
  return (
    <div className="hw-attempt-detail">
      <p className="hw-help">
        Attempt {attempt.attemptNumber} · Page {attempt.pageNumber}
        {attempt.isLate ? " · Late" : ""}{attempt.isOverTimeLimit ? " · Over time limit" : ""}
      </p>
      {attempt.submittedAt && <p>Submitted <DhakaTime date={attempt.submittedAt} /></p>}
      {attempt.reviewedAt && <p>Reviewed <DhakaTime date={attempt.reviewedAt} /></p>}
      {attempt.score !== null && <strong className="hw-score">{attempt.score.toString()} / {maximum} <span>score</span></strong>}
      {attempt.teacherComment ? <p className="hw-feedback"><strong>Teacher feedback</strong>{attempt.teacherComment}</p>
        : attempt.status === "SUBMITTED" && <p>Your final photo is saved. Teacher feedback will appear here after review.</p>}
      <div className="hw-photo-links">
        <PhotoLink attempt={attempt} kind="first" />
        {attempt.submittedAt && <PhotoLink attempt={attempt} kind="final" />}
      </div>
    </div>
  );
}

function AssignmentDesk({ row, now, mayUpload, studentId, featured = false }: {
  row: Assignment; now: Date; mayUpload: boolean; studentId: string; featured?: boolean;
}) {
  const { occurrence } = row;
  const latest = row.submissions[0];
  const finalStep = latest?.status === "IN_PROGRESS";
  const late = occurrence.dueAt < now;
  const attemptNumber = finalStep ? latest.attemptNumber : (latest?.attemptNumber ?? 0) + 1;
  return (
    <div className="hw-desk">
      <header className="hw-desk-header">
        <div className="hw-desk-heading">
          <p className="hw-help">{row.academicLevelNameSnapshot ?? "Academic level unassigned"}</p>
          {featured && <h2 id={`assignment-${row.id}`}>{occurrence.schedule.title}</h2>}
          <StatusLabel status={statusFor(row, now)} />
        </div>
        {featured && <div className="hw-math-paper" aria-hidden="true"><span>28 + 16</span><span>− 9 = 35</span></div>}
        <div className="hw-deadline">
          <strong>Due</strong> <DhakaTime date={occurrence.dueAt} />
          {featured && <HomeworkDeadline remainingMs={occurrence.dueAt.getTime() - now.getTime()} />}
        </div>
      </header>
      <ol className="hw-steps" aria-label="Submission steps">
        <li data-complete={finalStep || undefined} aria-current={!finalStep ? "step" : undefined}>
          {finalStep ? <Check size={16} aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
          {finalStep ? "First photo saved" : "First photo"}
        </li>
        <li aria-current={finalStep ? "step" : undefined}><Camera size={16} aria-hidden="true" /> Final photo</li>
        <li><ClipboardList size={16} aria-hidden="true" /> Teacher review</li>
      </ol>
      <div className="hw-step-content">
        <h3>{finalStep ? "Submit your final photo" : latest ? "Start your new attempt" : "Start this assignment"}</h3>
        <p className="hw-help">Attempt {attemptNumber}{finalStep ? ` · Page ${latest.pageNumber}` : ""}</p>
        {late && <p className="hw-late-note">The due time has passed. Your submission will be marked late.</p>}
        {finalStep ? <>
          <p>Choose a clear photo of the finished work for this page. Your teacher can review it after it’s saved.</p>
          <div className="hw-photo-links"><PhotoLink attempt={latest} kind="first" /></div>
          {occurrence.showTimerSnapshot && <HomeworkLiveTimer
            key={latest.id}
            startedAt={latest.startedAt.toISOString()}
            initialElapsedSeconds={elapsedSecondsSince(latest.startedAt, now)}
            timeLimitMinutes={occurrence.timeLimitMinutesSnapshot}
          />}
        </> : <p>The timer starts when your first photo is saved.</p>}
        {latest?.status === "RESUBMISSION_REQUESTED" && latest.teacherComment && (
          <p className="hw-feedback"><strong>Teacher feedback</strong>{latest.teacherComment}</p>
        )}
        {mayUpload ? <HomeworkPhotoUpload
          key={finalStep ? latest.id : `${row.id}:${attemptNumber}`}
          kind={finalStep ? "FINAL" : "FIRST"}
          expectationId={finalStep ? undefined : row.id}
          submissionId={finalStep ? latest.id : undefined}
          studentId={studentId}
        /> : <p className="hw-late-note">Photo submission is unavailable for your account. Ask your institute for help.</p>}
      </div>
      <details className="hw-assignment-details">
        <summary>Assignment details</summary>
        <dl className="hw-facts">
          <div><dt>Opens</dt><dd><DhakaTime date={occurrence.opensAt} /></dd></div>
          <div><dt>Time limit</dt><dd>{occurrence.timeLimitMinutesSnapshot} min</dd></div>
          <div><dt>Maximum score</dt><dd>{occurrence.maxScoreSnapshot.toString()}</dd></div>
        </dl>
      </details>
    </div>
  );
}
function HistoryFilters({ query, academicLevels, hasFilters }: {
  query: AssignmentQuery; academicLevels: string[]; hasFilters: boolean;
}) {
  return (
    <details className="hw-filters" open={hasFilters || undefined}>
      <summary><SlidersHorizontal size={17} aria-hidden="true" /> Filter assignments and history <ChevronDown size={16} aria-hidden="true" /></summary>
      <form method="get" className="hw-filter-grid">
        <div><Label htmlFor="q">Page</Label><Input id="q" name="q" defaultValue={query.q} /></div>
        <div><Label htmlFor="from">From</Label><Input id="from" name="from" type="date" defaultValue={query.from} /></div>
        <div><Label htmlFor="to">To</Label><Input id="to" name="to" type="date" defaultValue={query.to} /></div>
        <div><Label htmlFor="academicLevel">Academic level</Label>
          <select id="academicLevel" name="academicLevel" defaultValue={query.academicLevel ?? ""}>
            <option value="">All</option>
            {academicLevels.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div><Label htmlFor="status">Status</Label>
          <select id="status" name="status" defaultValue={query.status ?? ""}>
            <option value="">All</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div><Label htmlFor="timing">Timing</Label>
          <select id="timing" name="timing" defaultValue={query.timing ?? ""}>
            <option value="">All</option><option value="on-time">On time</option><option value="late">Late</option>
          </select>
        </div>
        <div className="hw-photo-actions">
          <Button type="submit" className="hw-primary-action">Apply filters</Button>
          <Button asChild variant="ghost"><Link href="/student/homework">Clear</Link></Button>
        </div>
      </form>
    </details>
  );
}

export default async function StudentHomeworkPage({ searchParams }: { searchParams: Promise<AssignmentQuery> }) {
  const [{ student, institute }, query] = await Promise.all([loadStudentPageContext(), searchParams]);
  const [rows, mayUpload] = await Promise.all([
    getStudentHomework(student.id, student.instituteId),
    can(student, PERMISSIONS.STUDENT_HOMEWORK_SUBMIT),
  ]);
  const now = new Date();
  const pageQuery = query.q?.trim().toLowerCase() ?? "";
  const from = query.from ? new Date(`${query.from}T00:00:00+06:00`) : null;
  const to = query.to ? new Date(`${query.to}T23:59:59+06:00`) : null;
  const hasFilters = Boolean(query.q || query.from || query.to || query.academicLevel || query.status || query.timing);
  const filtered = rows.filter((row) => {
    const latest = row.submissions[0];
    if (from && row.occurrence.opensAt < from) return false;
    if (to && row.occurrence.opensAt > to) return false;
    if (query.academicLevel && row.academicLevelNameSnapshot !== query.academicLevel) return false;
    if (query.status && statusFor(row, now) !== query.status) return false;
    if (query.timing === "late" && !latest?.isLate) return false;
    if (query.timing === "on-time" && (!latest?.submittedAt || latest.isLate)) return false;
    return !pageQuery || row.submissions.some((attempt) => attempt.pageNumber.toLowerCase().includes(pageQuery));
  });
  const academicLevels = [...new Set(rows.map((row) => row.academicLevelNameSnapshot).filter((name): name is string => Boolean(name)))].sort();
  const suggestions = buildHomeworkPageSuggestions(rows.flatMap((row) => row.submissions.map((attempt) => attempt.pageNumber)));
  const work = filtered.filter((row) => {
    const status = statusFor(row, now);
    return status === "NOT STARTED" || status === "IN_PROGRESS" || status === "RESUBMISSION_REQUESTED" || status === "MISSING" || status === "INCOMPLETE";
  }).sort((a, b) =>
    Number(a.occurrence.dueAt < now) - Number(b.occurrence.dueAt < now) ||
    a.occurrence.dueAt.getTime() - b.occurrence.dueAt.getTime(),
  );
  const [featured, ...other] = work;
  const upcoming = filtered.filter((row) => statusFor(row, now) === "UPCOMING").slice().reverse();
  const history = filtered.filter((row) => row.submissions.some((attempt) => attempt.status !== "IN_PROGRESS"));

  return (
    <StudentPageShell user={student} institute={institute} title="Homework" subtitle="Assignments and deadlines · Dhaka time">
      <div className="hw-workspace">
        {(query.error || query.success) && <p className="sv-homework-message" role={query.error ? "alert" : "status"}>{query.error ?? query.success}</p>}
        <nav className="sv-workspace-shortcuts" aria-label="Homework sections">
          <a href="#homework-current">Current</a>
          <a href="#homework-agenda">Schedule</a>
          <a href="#homework-history">History</a>
        </nav>
        <datalist id="homework-page-suggestions">{suggestions.map((page) => <option key={page} value={page} />)}</datalist>
        <div className="hw-layout">
          <div className="hw-main" id="homework-current">
            {featured && <section className="hw-feature" aria-labelledby={`assignment-${featured.id}`}>
              <AssignmentDesk row={featured} now={now} mayUpload={mayUpload} studentId={student.id} featured />
            </section>}
            {!featured && <div className="hw-empty">
              <BookOpen size={28} aria-hidden="true" />
              <h2>{filtered.length === 0 ? hasFilters ? "No homework matches these filters" : "No homework assigned yet" : "No photos to submit now"}</h2>
              <p>{filtered.length === 0 ? hasFilters ? "Clear filters to see all your assignments." : "New assignments will appear here when available." : "Check upcoming work or read feedback in your history."}</p>
              {hasFilters && <Button asChild variant="outline"><Link href="/student/homework">Show all assignments</Link></Button>}
            </div>}
          </div>
          <aside className="hw-agenda" aria-labelledby="homework-agenda">
            <h2 id="homework-agenda"><CalendarDays size={20} aria-hidden="true" /> Assignment agenda</h2>
            {other.length === 0 && upcoming.length === 0 && <p className="hw-help">No other assignments to work on.</p>}
            {other.map((row) => <details className="hw-agenda-item" key={row.id}>
              <summary><span><strong>{row.occurrence.schedule.title}</strong><small><DhakaTime date={row.occurrence.dueAt} /></small></span><StatusLabel status={statusFor(row, now)} /></summary>
              <AssignmentDesk row={row} now={now} mayUpload={mayUpload} studentId={student.id} />
            </details>)}
            {upcoming.map((row) => <div className="hw-agenda-item hw-upcoming" key={row.id}>
              <strong>{row.occurrence.schedule.title}</strong><StatusLabel status="UPCOMING" />
              <small>Opens <DhakaTime date={row.occurrence.opensAt} /></small>
              <small>Due <DhakaTime date={row.occurrence.dueAt} /></small>
            </div>)}
            {history.length > 0 && <a href="#homework-history" className="hw-history-link">Submission history <ArrowDown size={16} aria-hidden="true" /></a>}
          </aside>
        </div>
        <section className="hw-history" aria-labelledby="homework-history">
          <h2 id="homework-history">Submission history</h2>
          <HistoryFilters query={query} academicLevels={academicLevels} hasFilters={hasFilters} />
          {history.length === 0 && <p className="hw-help">{hasFilters ? "No attempts match these filters." : "Submitted attempts and teacher feedback will appear here."}</p>}
          {history.map((row) => (
            <details className="hw-history-row" key={row.id}>
              <summary>
                <span><strong>{row.occurrence.schedule.title}</strong><small>{row.submissions.length} {row.submissions.length === 1 ? "attempt" : "attempts"}</small></span>
                <StatusLabel status={statusFor(row, now)} />
                {row.submissions[0].score !== null && <span className="hw-history-score">{row.submissions[0].score.toString()} / {row.occurrence.maxScoreSnapshot.toString()}</span>}
                <ChevronDown size={18} aria-hidden="true" />
              </summary>
              {row.submissions.map((attempt) => <div className="hw-history-attempt" key={attempt.id}>
                <StatusLabel status={attempt.status} />
                <AttemptDetails attempt={attempt} maximum={row.occurrence.maxScoreSnapshot.toString()} />
              </div>)}
            </details>
          ))}
        </section>
      </div>
    </StudentPageShell>
  );
}
