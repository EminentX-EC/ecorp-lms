"use client";
import { lessonDraftKey } from "./draft-progress";
import { useRouter } from "next/navigation";
import { submitAssignment } from "@/app/actions";
import { ExerciseTypesDemo } from "@/features/demo/exercise-types-demo";
import {
  decodeLessonAnswers,
  encodeLessonAnswers,
  type PersistedQuestion,
} from "./lesson-one";
import "@/features/demo/lesson-player.css";
import "@/features/demo/lesson-reading-layout.css";
import "./persisted-lesson.css";

export function PersistedLesson({
  assignmentId,
  lessonTitle = "Lesson 1 · IELTS Foundation",
  attemptKey = "initial",
  userId,
  questions,
  responses,
  submitted,
}: {
  assignmentId: string;
  lessonTitle?: string;
  attemptKey?: string;
  userId: string;
  questions: PersistedQuestion[];
  responses: { question_id: string; response: string }[];
  submitted: boolean;
}) {
  const router = useRouter();
  return (
    <div className="live-lesson lesson-player">
      <ExerciseTypesDemo
        lesson={1}
        lessonTitle={lessonTitle}
        live={{
          storageKey: lessonDraftKey(userId, assignmentId, attemptKey),
          initialAnswers: decodeLessonAnswers(questions, responses),
          submitted,
          onSubmit: async (answers) => {
            let form: FormData;
            try {
              form = encodeLessonAnswers(questions, answers);
            } catch (error) {
              return error instanceof Error
                ? error.message
                : "Câu trả lời không hợp lệ.";
            }
            const result = await submitAssignment(assignmentId, {}, form);
            if (result.error) return result.error;
            router.refresh();
          },
        }}
      />
    </div>
  );
}
