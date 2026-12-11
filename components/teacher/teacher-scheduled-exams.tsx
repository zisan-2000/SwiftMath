import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { cancelScheduledExamFormAction } from "@/app/teacher/groups/[groupId]/actions";
import { examDisplayTitle, examStatusLabel, formatExamWindow, resolveExamWindowStatus, type ScheduledExamListItem } from "@/lib/scheduled-exam-presentation";
import { TeacherWorkspaceSection } from "@/components/teacher/v7/workspace";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export function TeacherScheduledExams({ exams, nowMs, groupId, mayCancel }: {
  exams: ScheduledExamListItem[];
  nowMs: number;
  groupId?: string;
  mayCancel: boolean;
}) {
  if (!exams.length) return <EmptyState icon={ClipboardCheck} title="No exams scheduled" description="Choose a group and create an exam window." />;
  const rows = exams.map((exam) => ({ exam, status: resolveExamWindowStatus(exam.opensAt, exam.closesAt, nowMs) }));

  return (
    <div className="tv7-workspace">
      {(["open", "upcoming", "closed"] as const).map((status) => {
        const matching = rows.filter((row) => row.status === status);
        if (!matching.length) return null;
        return (
          <TeacherWorkspaceSection key={status} title={examStatusLabel(status)}>
            <ul className="tv7-ledger">
              {matching.map(({ exam }) => {
                const owner = exam.group?.id ?? groupId;
                const canCancel = mayCancel && status === "upcoming" && exam.attemptCount === 0 && owner;
                return (
                  <li key={exam.id} className="tv7-work-row">
                    <h3>{examDisplayTitle(exam)}</h3>
                    <p>{exam.group ? exam.group.name + " · " : ""}{exam.level.name}</p>
                    <p>{formatExamWindow(exam.opensAt, exam.closesAt)}</p>
                    <div className="tv7-workspace-summary">
                      <p className="tv7-number">{exam.paperQuestionCount} questions · {exam.attemptCount} attempts</p>
                      <div className="tv7-review-actions">
                        {exam.group && <Link className="tv7-secondary" href={`/teacher/groups/${exam.group.id}/exams`}>Manage</Link>}
                        {canCancel && (
                          <details className="tv7-disclosure">
                            <summary>Cancel exam</summary>
                            <form action={cancelScheduledExamFormAction} className="tv7-work-stack">
                              <input type="hidden" name="groupId" value={owner} />
                              <input type="hidden" name="scheduledExamId" value={exam.id} />
                              <p>This removes the upcoming window and its question paper.</p>
                              <Button type="submit" variant="destructive">Confirm cancellation</Button>
                            </form>
                          </details>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </TeacherWorkspaceSection>
        );
      })}
    </div>
  );
}
