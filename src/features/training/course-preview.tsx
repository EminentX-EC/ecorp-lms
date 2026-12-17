import type { portalViewer } from "@/lib/data";
import { StudentPlayer } from "@/features/learning/assignment-navigation";
import { RichContent } from "@/features/learning/embedded-media";
import {
  cleanLessonHtml,
  legacyLessonHtml,
} from "@/features/learning/lesson-html";
import { ExercisePreview } from "./exercises/preview";
import { exerciseSchema } from "./exercises/model";
import type { TrainingCatalog } from "./model";
import "./exercises/editor.css";

type Course = TrainingCatalog["courses"][number];
export async function coursePreview(
  db: Awaited<ReturnType<typeof portalViewer>>["db"],
  course: Course,
  lesson: Course["lessons"][number],
  exercise: boolean,
) {
  const vid = course.version;
  const id = String(lesson.number);
  async function render() {
    if (exercise ? !course.canWriteExercise : !course.canWrite)
      return <p>Bạn chưa có quyền xem bản soạn này.</p>;
    if (exercise) {
      const result = await db.rpc("training_exercise_document", {
        vid,
        lesson: lesson.number,
      });
      if (result.error || !result.data)
        return <p>Không thể tải bài tập. Vui lòng thử lại.</p>;
      const approved = await db.rpc("approved_training_exercise", {vid, lesson: lesson.number});
      if (approved.error) return <p>Không thể tải bản bài tập đã duyệt.</p>;
      const draft = approved.data ?? (result.data as { document: unknown }).document;
      if (draft === null) return <p>Chưa có bản soạn bài tập.</p>;
      const parsed = exerciseSchema.safeParse(draft);
      if (!parsed.success) return <p>Không thể hiển thị bản soạn bài tập.</p>;
      if (!parsed.data.parts.some((part) => part.tasks.length))
        return <p>Chưa có bài tập.</p>;
      for (const part of parsed.data.parts)
        part.html = cleanLessonHtml(part.html, { audio: true });
      return <ExercisePreview document={parsed.data} lessonTitle={`Lesson ${lesson.number} · ${lesson.title}`} />;
    }
    const result = await db.rpc("training_lesson_document", {
      vid,
      lesson_number: lesson.number,
    });
    if (result.error || !result.data)
      return <p>Không thể tải bài học. Vui lòng thử lại.</p>;
    const html = (result.data as { html: string | null }).html;
    const clean = cleanLessonHtml(
      html ?? legacyLessonHtml(course.name, lesson.number),
    );
    return clean ? (
      <RichContent html={clean} />
    ) : (
      <p>Chưa có nội dung bài học.</p>
    );
  }
  return (
    <StudentPlayer
      previewBase={`/admin/training/assignments?course=${vid}`}
      courseId={vid}
      courseTitle={course.name}
      className=""
      sessionId={id}
      number={lesson.number}
      title={lesson.title}
      lessons={course.lessons.map((l) => ({
        number: l.number,
        title: l.title,
        id: String(l.number),
        exercises: course.canWriteExercise
          ? [{ id: String(l.number), title: "Bài tập", locked: false }]
          : [],
      }))}
      active={exercise ? "exercise" : "content"}
      assignmentId={course.canWriteExercise ? id : undefined}
    >
      <article
        key={vid + id + exercise}
        className={
          exercise
            ? "assignment-workspace exercise-author"
            : "lesson-editor-card lesson-reading"
        }
      >
        {await render()}
      </article>
    </StudentPlayer>
  );
}
