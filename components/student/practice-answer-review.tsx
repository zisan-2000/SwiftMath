"use client";

import { useState } from "react";
import { Check, Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PracticeExpression } from "./practice-expression";

export interface PracticeReviewQuestion {
  id: string;
  index: number;
  prompt: string;
  correctAnswer: number;
  studentAnswer: number | null;
  isCorrect: boolean | null;
}

const filters = [
  { id: "all", label: "All" },
  { id: "correct", label: "Correct" },
  { id: "incorrect", label: "Incorrect" },
  { id: "unanswered", label: "Unanswered" },
] as const;
type Filter = typeof filters[number]["id"];
const pageSize = 8;

export function reviewAnswerStatus(question: PracticeReviewQuestion): Exclude<Filter, "all"> {
  if (question.studentAnswer === null) return "unanswered";
  return question.isCorrect ? "correct" : "incorrect";
}

const indicators = {
  correct: { label: "Correct", icon: Check },
  incorrect: { label: "Incorrect", icon: X },
  unanswered: { label: "Unanswered", icon: Minus },
};

export function PracticeAnswerReview({ questions }: { questions: PracticeReviewQuestion[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(pageSize);
  const rows = questions.map(question => ({ ...question, status: reviewAnswerStatus(question) }));
  const counts = { all: rows.length, correct: 0, incorrect: 0, unanswered: 0 };
  for (const row of rows) counts[row.status] += 1;
  const filtered = filter === "all" ? rows : rows.filter(row => row.status === filter);
  const visible = filtered.slice(0, limit);

  return (
    <section className="assessment-review" id="assessment-review" aria-labelledby="assessment-review-heading" tabIndex={-1}>
      <div className="assessment-review-header">
        <h2 id="assessment-review-heading">Review your answers</h2>
        <div role="group" aria-label="Filter answers" className="assessment-review-filters">
          {filters.map(({ id, label }) => (
            <Button type="button" key={id} variant="outline" aria-pressed={filter === id}
              onClick={() => { setFilter(id); setLimit(pageSize); }}
            >
              {label} <span className="assessment-filter-count">{counts[id]}</span>
            </Button>
          ))}
        </div>
        <p role="status" className="assessment-review-count">Showing {visible.length} of {filtered.length} questions</p>
      </div>
      {visible.length === 0 ? (
        <p className="assessment-review-empty">No questions in this view.</p>
      ) : (
        <ol className="assessment-review-rows">
          {visible.map(question => {
            const { label, icon: Icon } = indicators[question.status];
            return (
              <li key={question.id} value={question.index + 1} data-answer-status={question.status}>
                <div className="assessment-reviewed-question">
                  <span>Question {question.index + 1}</span>
                  <PracticeExpression prompt={question.prompt} />
                </div>
                <dl className="assessment-answer-comparison">
                  <div><dt>Your answer</dt>
                    <dd>{question.studentAnswer === null ? "Blank" : <PracticeExpression prompt={String(question.studentAnswer)} />}</dd>
                  </div>
                  <div><dt>Correct answer</dt><dd><PracticeExpression prompt={String(question.correctAnswer)} /></dd></div>
                </dl>
                <span className="assessment-review-status"><Icon size={15} aria-hidden="true" />{label}</span>
              </li>
            );
          })}
        </ol>
      )}
      {filtered.length > pageSize && (
        <div className="assessment-review-more">
          <Button type="button" variant="outline"
            onClick={() => setLimit(previous => previous >= filtered.length ? pageSize : previous + pageSize)}
          >
            {visible.length < filtered.length ? "Show more questions" : "Show fewer questions"}
          </Button>
        </div>
      )}
    </section>
  );
}
