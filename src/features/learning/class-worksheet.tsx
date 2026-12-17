"use client";

import { submitAssignment } from "@/app/actions";
import { ExercisePreview } from "@/features/training/exercises/preview";
import type { Answer, ExerciseDocument } from "@/features/training/exercises/model";
import "@/features/training/exercises/editor.css";

export function ClassWorksheet({ assignmentId, title, document, questions, responses, editable, teacher, answerKey }: {
  assignmentId: string;
  title: string;
  document: ExerciseDocument;
  questions: { id: string; ui_key: string | null }[];
  responses?: { question_id: string; response: string }[];
  editable?: boolean;
  teacher?: boolean;
  answerKey?: boolean;
}) {
  const savedAnswers = responses && Object.fromEntries(questions.flatMap(({ id, ui_key }) => {
    const response = responses.find(row => row.question_id === id);
    return ui_key && response ? [[ui_key, JSON.parse(response.response) as Answer]] : [];
  }));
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
      <ExercisePreview document={document} lessonTitle={title} answerKey={answerKey}
        attempt={teacher ? undefined : { savedAnswers, submit }} />
    </div>
  );
}
