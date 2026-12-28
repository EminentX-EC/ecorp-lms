"use client";

import { submitAssignment } from "@/app/actions";
import { ExercisePreview } from "@/features/training/exercises/preview";
import { worksheetScore } from "./worksheet-progress";
import { lessonDraftKey } from "./draft-progress";
import { useMemo, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { WritingFeedback, writingFeedbackQuery } from "./writing-feedback";
import { displayScore } from "@/lib/score";
import type { Answer, ExerciseDocument } from "@/features/training/exercises/model";
import "@/features/training/exercises/editor.css";

export function ClassWorksheet({ userId, attemptKey, assignmentId, title, document, questions, responses, editable, teacher, answerKey, submissionId }: {
  userId?: string;
  attemptKey?: string;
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
  const draft = useMemo(() => editable && userId && !teacher && !responses ? {
    key: lessonDraftKey(userId, assignmentId, attemptKey),
    // Replacing a worksheet creates new question rows.
    version: JSON.stringify(questions.map(q => [q.id, q.ui_key])),
    ids: questions.flatMap(q => q.ui_key ? [q.ui_key] : []),
  } : undefined, [assignmentId, userId, attemptKey, editable, teacher, responses, questions]);
  const [review, setReview] = useState(false);
  const byQuestion = new Map(responses?.map(response => [response.question_id, response]));
  const submittedWriting = !teacher && submissionId && responses
    ? document.parts.flatMap(part => part.tasks).flatMap(task => task.questions)
        .filter(question => question.kind === "writing")
        .flatMap(question => {
          const item = questions.find(row => row.ui_key === question.id);
          return item && byQuestion.has(item.id)
            ? [{ key: question.id, query: writingFeedbackQuery(submissionId, item.id) }]
            : [];
        })
    : [];
  const feedbackQueries = useQueries({ queries: submittedWriting.map(item => item.query) });
  const feedbackByQuestion = new Map(submittedWriting.map((item, index) => [item.key, feedbackQueries[index]]));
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
  const score = displayScore(worksheetScore(questions, byQuestion));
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
            attempt={teacher ? undefined : { draft, savedAnswers, submit, results: responses ? results : undefined }}
            writingFeedback={questionId => {
              const feedback = feedbackByQuestion.get(questionId);
              return feedback ? <WritingFeedback feedback={feedback} /> : null;
            }} />
        )}
      </div>
    </div>
  );
}
