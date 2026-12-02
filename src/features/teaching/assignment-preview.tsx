"use client";
import { useState, type FormEvent } from "react";
import { CheckCircle2, XCircle, PenLine } from "lucide-react";
import { ExerciseTypesDemo } from "@/features/demo/exercise-types-demo";
import {
  encodeLessonAnswers,
  type PersistedQuestion,
} from "@/features/learning/lesson-one";
import { QuestionFields } from "@/features/learning/question-fields";
import { Button } from "@/components/ui/button";
import { checkTeacherPreview } from "./preview-action";
import "@/features/demo/lesson-player.css";
import "@/features/demo/lesson-reading-layout.css";
import "@/features/learning/persisted-lesson.css";
import "./assignment-preview.css";
type Result = {
  question_id: string;
  position: number;
  correct: boolean | null;
};
function Results({ items }: { items: Result[] }) {
  return (
    <div className="teacher-preview-results" aria-label="Kết quả làm thử">
      {items.map((r) => {
        const Icon =
          r.correct === null ? PenLine : r.correct ? CheckCircle2 : XCircle;
        return (
          <div
            key={r.question_id}
            data-result={
              r.correct === null
                ? "manual"
                : r.correct
                  ? "correct"
                  : "incorrect"
            }
          >
            <span>Câu {r.position}</span>
            <strong>
              <Icon size={16} />
              {r.correct === null ? "Tự đánh giá" : r.correct ? "Đúng" : "Sai"}
            </strong>
          </div>
        );
      })}
    </div>
  );
}
export function AssignmentPreview({
  assignmentId,
  lessonTitle = "Lesson 1 · IELTS Foundation",
  questions,
  fullLesson,
}: {
  assignmentId: string;
  lessonTitle?: string;
  questions: PersistedQuestion[];
  fullLesson: boolean;
}) {
  const [results, setResults] = useState<Result[] | null>(null),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  async function check(form: FormData) {
    const r = await checkTeacherPreview(assignmentId, form);
    if (r.error) return r.error;
    setResults(r.results!);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const problem = await check(new FormData(event.currentTarget));
      if (problem) setError(problem);
    } catch {
      setError("Kết nối bị gián đoạn. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }
  if (fullLesson)
    return (
      <div className="live-lesson lesson-player teacher-preview">
        <ExerciseTypesDemo
          lesson={1}
          lessonTitle={lessonTitle}
          live={{
            storageKey: `ecorp-teacher-preview:${assignmentId}`,
            initialAnswers: {},
            submitted: false,
            preview: true,
            previewResult: results ? <Results items={results} /> : undefined,
            onSubmit: async (answers) => {
              let form: FormData;
              try {
                form = encodeLessonAnswers(questions, answers);
              } catch {
                return "Vui lòng hoàn thành đầy đủ câu trả lời.";
              }
              return check(form);
            },
          }}
        />
      </div>
    );
  return (
    <div className="teacher-preview">
      {results && (
        <section className="teacher-preview-summary">
          <h2>Kết quả làm thử</h2>
          <Results items={results} />
          <Button onClick={() => setResults(null)}>Try again</Button>
        </section>
      )}
      <form className="space-y-5" onSubmit={submit} hidden={!!results}>
        <fieldset disabled={pending} className="teacher-preview-fields">
          <QuestionFields questions={questions} showPoints={false} />
        </fieldset>
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Đang kiểm tra…" : "Check answers"}
        </Button>
      </form>
    </div>
  );
}
