"use client";

import { submitAssignment } from "@/app/actions";
import { ExercisePreview } from "@/features/training/exercises/preview";
import { useState } from "react";
import { WritingFeedback } from "./writing-feedback";
import { displayScore } from "@/lib/score";
import type { Answer, ExerciseDocument } from "@/features/training/exercises/model";
import "@/features/training/exercises/editor.css";

export function ClassWorksheet({ assignmentId, title, document, questions, responses, editable, teacher, answerKey, submissionId }: {
  assignmentId: string;
  title: string;
  document: ExerciseDocument;
  questions: { id: string; ui_key: string | null; max_points: number }[];
  responses?: { question_id: string; response: string; earned_points: number | null }[];
  submissionId?: string;
  editable?: boolean;
  teacher?: boolean;
  answerKey?: boolean;
}) {
  const [review, setReview] = useState(false);
  const byQuestion = new Map(responses?.map(response => [response.question_id, response]));
  const savedAnswers = responses && Object.fromEntries(questions.flatMap(({ id, ui_key }) => {
    const response = byQuestion.get(id);
    return ui_key && response ? [[ui_key, JSON.parse(response.response) as Answer]] : [];
  }));
  const results = Object.fromEntries(questions.flatMap(({ id, ui_key, max_points }) => {
    const points = byQuestion.get(id)?.earned_points;
    return ui_key ? [[ui_key, points == null ? null : points === max_points]] : [];
  }));
  const verdicts = Object.values(results);
  const correct = verdicts.filter(value => value === true).length;
  const incorrect = verdicts.filter(value => value === false).length;
  const pending = questions.length - correct - incorrect;
  const score = questions.length && !pending ? displayScore(correct / questions.length * 10) : "—";
  const submit = editable ? (answers: Record<string, Answer>) => {
    const form = new FormData();
    for (const { id, ui_key } of questions) {
      if (ui_key && answers[ui_key] !== undefined)
        form.set("q-" + id, JSON.stringify(answers[ui_key]));
    }
    return submitAssignment(assignmentId, {}, form);
  } : undefined;
  return (
    <div className="exercise-author">
      {responses && (
        <section className="exercise-card worksheet-result" aria-labelledby="worksheet-result-title">
          <h2 id="worksheet-result-title">Kết quả</h2>
          <dl>
            <div><dt>Tổng số câu</dt><dd>{questions.length}</dd></div>
            <div data-result="correct"><dt>Câu đúng</dt><dd>{correct}</dd></div>
            <div data-result="incorrect"><dt>Câu sai</dt><dd>{incorrect}</dd></div>
            <div><dt>Điểm / 10</dt><dd>{score}</dd></div>
          </dl>
          {pending > 0 && <p>{pending} câu đang chờ kết quả.</p>}
          <button className="exercise-secondary" type="button" aria-expanded={review}
            aria-controls="worksheet-review" onClick={() => setReview(value => !value)}>
            {review ? "Ẩn bài làm" : "Xem lại bài tập"}
          </button>
        </section>
      )}
      <div id="worksheet-review" hidden={Boolean(responses && !review)}>
        {(!responses || review) && (
          <ExercisePreview document={document} lessonTitle={title} answerKey={answerKey}
            attempt={teacher ? undefined : { savedAnswers, submit, results: responses ? results : undefined }}
            writingFeedback={submissionId && responses ? questionId => {
              const question = questions.find(item => item.ui_key === questionId);
              return question && byQuestion.has(question.id)
                ? <WritingFeedback submissionId={submissionId} questionId={question.id} />
                : null;
            } : undefined} />
        )}
      </div>
    </div>
  );
}
