"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";

import {
  deleteLevelQuestionAction,
  publishLevelQuestionAction,
  reorderLevelQuestionsAction,
  toggleLevelQuestionActiveAction,
  unpublishLevelQuestionAction,
} from "@/app/admin/levels/[levelId]/questions/actions";
import { LevelQuestionRow } from "@/components/admin/edit-level-question-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QuestionDifficulty, QuestionStatus } from "@/lib/generated/prisma/enums";
import { applyDragReorder, applyMoveInOrder } from "@/lib/level-question-order";
import type { QuestionAnalyticsStat } from "@/lib/question-analytics";
import { BookOpen } from "lucide-react";
import { matchesStudentName } from "@/lib/student-search";

export interface LevelQuestionRow {
  id: string;
  prompt: string;
  correctAnswer: number;
  category: string | null;
  difficulty: QuestionDifficulty;
  status: QuestionStatus;
  isActive: boolean;
  orderIndex: number;
  curriculumVersionNumber: number | null;
  analytics?: QuestionAnalyticsStat;
}

/** Admin list of bank questions with edit, reorder, activate, and delete controls. */
export function LevelQuestionsList({
  levelId,
  activeVersionNumber,
  questions,
  mayManage,
  mayPublish,
}: {
  levelId: string;
  activeVersionNumber: number;
  questions: LevelQuestionRow[];
  mayManage: boolean;
  mayPublish: boolean;
}) {
  const [items, setOptimisticItems] = useOptimistic(questions);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const hasFilter = query.trim() !== "" || status !== "all";
  const reorderEnabled = mayManage && !hasFilter && items.length > 1;
  const visible = items.map((question, index) => ({ question, index })).filter(({ question }) => {
    const state = question.status === QuestionStatus.DRAFT ? "draft"
      : question.curriculumVersionNumber !== activeVersionNumber ? "previous"
      : question.isActive ? "live" : "inactive";
    return (status === "all" || status === state) &&
      (matchesStudentName(question.prompt, query) || matchesStudentName(question.category ?? "", query));
  });

  if (questions.length === 0) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No bank questions yet"
        description={mayManage ? "Add a draft question or import questions from CSV." : "This sub-level has no questions in its bank."}
      />
    );
  }

  function persistOrder(nextIds: string[]) {
    const byId = new Map(items.map((item) => [item.id, item]));
    startTransition(async () => {
      setOptimisticItems(nextIds.map((id, orderIndex) => ({ ...byId.get(id)!, orderIndex })));
      const result = await reorderLevelQuestionsAction(levelId, nextIds);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Order saved");
    });
  }

  function handleMove(questionId: string, direction: "up" | "down") {
    if (!reorderEnabled || isPending) return;
    const ids = items.map((item) => item.id);
    const nextIds = applyMoveInOrder(ids, questionId, direction);
    if (!nextIds) return;

    persistOrder(nextIds);
  }

  function handleDragStart(event: React.DragEvent, index: number) {
    if (!reorderEnabled || isPending) return;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
    setDragIndex(index);
    setDropIndex(index);
  }

  function handleDragOver(event: React.DragEvent, index: number) {
    if (!reorderEnabled || dragIndex === null) return;
    event.preventDefault();
    setDropIndex(index);
  }

  function handleDrop(index: number) {
    if (!reorderEnabled || dragIndex === null) return;

    const ids = items.map((item) => item.id);
    const nextIds = applyDragReorder(ids, dragIndex, index);
    setDragIndex(null);
    setDropIndex(null);

    if (!nextIds) return;

    persistOrder(nextIds);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setDropIndex(null);
  }

  return (
    <>
      <div className="space-y-3 border-b border-border p-4">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-0 flex-[2_1_13rem] space-y-1.5">
            <Label htmlFor="bank-search">Search bank questions</Label>
            <Input id="bank-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
              className="h-11 text-base" placeholder="Prompt or category" />
          </div>
          <div className="min-w-0 flex-[1_1_9rem] space-y-1.5">
            <Label htmlFor="bank-status">Question status</Label>
            <select id="bank-status" value={status} onChange={(event) => setStatus(event.target.value)}
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base">
              <option value="all">All questions</option>
              <option value="live">Live</option>
              <option value="draft">Draft</option>
              <option value="inactive">Disabled</option>
              <option value="previous">Previous version</option>
            </select>
          </div>
        </div>
        <p role="status" className="text-sm text-muted-foreground">{visible.length} of {items.length} questions shown</p>
        {mayManage && items.length > 1 && <p className="text-xs text-muted-foreground">
          {hasFilter ? "Clear search and filters to reorder the full bank." : "Drag or use the arrows to reorder this list. Session questions are selected independently."}
        </p>}
      </div>
      {visible.length === 0 ? <p className="p-4 text-sm">No matching questions.</p> :
      <ul className="divide-y divide-border">
      {visible.map(({ question: q, index }) => (
        <LevelQuestionRow
          key={q.id}
          levelId={levelId}
          activeVersionNumber={activeVersionNumber}
          question={q}
          mayManage={mayManage}
          mayPublish={mayPublish}
          position={index + 1}
          reorderEnabled={reorderEnabled}
          reorderPending={isPending}
          isDragging={dragIndex === index}
          isDropTarget={dropIndex === index && dragIndex !== null && dragIndex !== index}
          canMoveUp={index > 0}
          canMoveDown={index < items.length - 1}
          onMoveUp={() => handleMove(q.id, "up")}
          onMoveDown={() => handleMove(q.id, "down")}
          onDragStart={(event) => handleDragStart(event, index)}
          onDragOver={(event) => handleDragOver(event, index)}
          onDrop={() => handleDrop(index)}
          onDragEnd={handleDragEnd}
          onToggleActive={async (formData) => {
            const result = await toggleLevelQuestionActiveAction(formData);
            if (result.error) toast.error(result.error);
            else toast.success(q.isActive ? "Question disabled" : "Question enabled");
          }}
          onPublish={async (formData) => {
            const result = await publishLevelQuestionAction(formData);
            if (result.error) toast.error(result.error);
            else toast.success("Question published");
          }}
          onUnpublish={async (formData) => {
            const result = await unpublishLevelQuestionAction(formData);
            if (result.error) toast.error(result.error);
            else toast.success("Question moved to draft");
          }}
          onDelete={async (formData) => {
            const result = await deleteLevelQuestionAction(formData);
            if (result.error) toast.error(result.error);
            else toast.success("Question deleted");
          }}
        />
      ))}
      </ul>}
    </>
  );
}
