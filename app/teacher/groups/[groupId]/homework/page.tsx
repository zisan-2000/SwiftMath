import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { createHomeworkAction, setHomeworkScheduleStatusAction } from "@/app/teacher/groups/[groupId]/homework/actions";
import { TeacherGroupShell } from "@/components/teacher/teacher-group-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TeacherWorkspaceLink, TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { can } from "@/server/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { Label } from "@/components/ui/label";
import { HomeworkModeFields } from "@/components/teacher/homework-mode-fields";
import { HomeworkScheduleMode, HomeworkScheduleStatus, HomeworkSubmissionStatus } from "@/lib/generated/prisma/enums";
import { formatDhakaDateTime } from "@/lib/homework-schedule";
import { getTeacherHomeworkWorkspace } from "@/server/homework";
import { loadTeacherGroupPageContext } from "@/server/teacher-page";

export const metadata: Metadata = { title: "Homework" };
const SELECT_CLASS = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default async function TeacherHomeworkPage({ params, searchParams }: { params: Promise<{ groupId: string }>; searchParams: Promise<{ error?: string; success?: string }> }) {
  const { groupId } = await params;
  const [{ teacher, institute, group }, query] = await Promise.all([loadTeacherGroupPageContext(groupId), searchParams]);
  const [workspace, mayManage] = await Promise.all([getTeacherHomeworkWorkspace(teacher, groupId), can(teacher, PERMISSIONS.HOMEWORK_MANAGE)]);
  if (!workspace) notFound();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

  return (
    <TeacherGroupShell user={teacher} institute={institute} groupId={groupId} groupName={group.name} title="Homework" subtitle={group.name} actions={mayManage && <a href="#create-homework" className="tv7-primary">New schedule</a>}>
      <div className="tv7-workspace">
      {(query.error || query.success) && <p role={query.error ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${query.error ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-success/30 bg-success/10 text-success"}`}>{query.error ?? query.success}</p>}
      <TeacherWorkspaceSection title="Schedules">
        <div className="tv7-work-stack">

        {workspace.schedules.map((schedule) => (
          <Card key={schedule.id} className="tv7-editor">
            <CardHeader className="flex-wrap items-start justify-between gap-2"><div><CardTitle>{schedule.title}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{schedule.targetType === "GROUP" ? "Entire group" : schedule.student?.name} · {schedule.mode === HomeworkScheduleMode.WEEKLY_RECURRING ? "Weekly" : "Manual"} · {schedule.maxScore.toString()} marks · {schedule.timeLimitMinutes} min</p></div><span className="tv7-status" data-active-schedule={schedule.status === HomeworkScheduleStatus.ACTIVE || undefined}>{schedule.status}</span></CardHeader>
            <CardContent>
              <div className="tv7-ledger">
                {schedule.occurrences.map((occurrence) => {
                  const submitted = occurrence.expectations.filter((item) => item.submissions[0] && item.submissions[0].status !== HomeworkSubmissionStatus.IN_PROGRESS).length;
                  return <TeacherWorkspaceLink key={occurrence.id}
                    href={`/teacher/groups/${groupId}/homework/${occurrence.id}`}
                    title={formatDhakaDateTime(occurrence.opensAt)}
                    detail={`Due ${formatDhakaDateTime(occurrence.dueAt)} · ${submitted}/${occurrence._count.expectations} submitted${!occurrence.expectationsMaterializedAt ? " · roster pending until open" : ""}`}
                  />;
                })}
                {schedule.occurrences.length === 0 && <p className="text-sm text-muted-foreground">No occurrences in the current 8-week window.</p>}
              </div>
              {mayManage && <div className="tv7-review-actions mt-3"><form action={setHomeworkScheduleStatusAction}><input type="hidden" name="groupId" value={groupId} /><input type="hidden" name="scheduleId" value={schedule.id} /><input type="hidden" name="status" value={schedule.status === HomeworkScheduleStatus.ACTIVE ? HomeworkScheduleStatus.PAUSED : HomeworkScheduleStatus.ACTIVE} /><Button type="submit" variant="ghost" size="sm">{schedule.status === HomeworkScheduleStatus.ACTIVE ? "Pause" : "Activate"}</Button></form><form action={setHomeworkScheduleStatusAction}><input type="hidden" name="groupId" value={groupId} /><input type="hidden" name="scheduleId" value={schedule.id} /><input type="hidden" name="status" value={HomeworkScheduleStatus.ARCHIVED} /><Button type="submit" variant="ghost" size="sm" className="text-destructive">Archive</Button></form></div>}
            </CardContent>
          </Card>
        ))}
        {workspace.schedules.length === 0 && <p className="text-sm text-muted-foreground">No homework schedules yet.</p>}
        </div>
      </TeacherWorkspaceSection>
      {mayManage && <details className="tv7-disclosure" open={query.error ? true : undefined}>
        <summary>Create homework schedule</summary>
        <Card className="tv7-editor">
        <CardHeader><CardTitle>Schedule details</CardTitle><p className="text-sm text-muted-foreground">Use Bangladesh time. Weekly homework repeats automatically; manual homework creates one date-wise record.</p></CardHeader>
        <CardContent>
          <form id="create-homework" action={createHomeworkAction} className="grid gap-5">
            <input type="hidden" name="groupId" value={groupId} />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="title">Title</Label><Input id="title" name="title" required placeholder="Weekly handwriting practice" /></div>
              <div className="space-y-2"><Label htmlFor="target">Target</Label><select id="target" name="targetStudentId" className={SELECT_CLASS}><option value="">Entire group</option>{workspace.group.students.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.academicLevel?.name ?? "Academic Level unassigned"}</option>)}</select></div>
              <HomeworkModeFields today={today} />
              <div className="space-y-2"><Label htmlFor="maxScore">Maximum score</Label><Input id="maxScore" name="maxScore" type="number" inputMode="decimal" min="0.01" step="0.01" defaultValue="10" required /></div>
              <div className="space-y-2"><Label htmlFor="timeLimitMinutes">Timer limit (minutes)</Label><Input id="timeLimitMinutes" name="timeLimitMinutes" type="number" inputMode="numeric" min="1" max="1440" defaultValue="30" required /></div>
            </div>
            <div className="flex flex-wrap gap-5"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showTimer" defaultChecked /> Show timer to student</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="allowSamePageAgain" /> Allow same page again</label></div>
            <Button type="submit" className="w-fit">Create schedule</Button>
          </form>
        </CardContent>
      </Card>
      </details>}

      </div>
    </TeacherGroupShell>
  );
}
