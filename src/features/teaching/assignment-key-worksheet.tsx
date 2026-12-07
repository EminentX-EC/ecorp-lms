"use client";

import { ExerciseTypesDemo } from "@/features/demo/exercise-types-demo";
import {
  decodeLessonAnswers,
  type PersistedQuestion,
} from "@/features/learning/lesson-one";
import "@/features/demo/lesson-player.css";
import "@/features/demo/lesson-reading-layout.css";
import "@/features/learning/persisted-lesson.css";

export function AssignmentKeyWorksheet({
  title,
  questions,
  responses,
}: {
  title: string;
  questions: PersistedQuestion[];
  responses: { question_id: string; response: string }[];
}) {
  return (
    <div className="live-lesson lesson-player teacher-preview">
      <ExerciseTypesDemo
        lesson={1}
        lessonTitle={title}
        live={{
          storageKey: "",
          initialAnswers: decodeLessonAnswers(questions, responses),
          submitted: true,
          preview: true,
          answerKey: true,
          onSubmit: async () => undefined,
        }}
      />
    </div>
  );
}
