import { notFound } from "next/navigation";
import { portalViewer } from "@/lib/data";
import {
  loadAssignmentHeader,
  loadAssignmentMaterial,
} from "@/features/learning/assignment-data";
import { AssignmentNavigation } from "@/features/learning/assignment-navigation";
import { AssignmentPreview } from "@/features/teaching/assignment-preview";
export const dynamic = "force-dynamic";
export default async function TeacherAssignmentPreview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { isAdmin, teacherClassIds, managedBranchIds } = await portalViewer();
  const { assignment, group } = await loadAssignmentHeader(id);
  if (
    !group ||
    !(
      isAdmin ||
      teacherClassIds.includes(group.id) ||
      managedBranchIds.includes(group.branch_id)
    )
  )
    notFound();
  const { questions, lessons, courseTitle, fullLesson } =
    await loadAssignmentMaterial(id);
  return (
    <div className="assignment-page assignment-player">
      <AssignmentNavigation
        courseId={group.id}
        courseTitle={courseTitle}
        className={group.name}
        sessionId={assignment.session_id}
        number={assignment.class_sessions.number}
        title={assignment.class_sessions.title}
        lessons={lessons}
        mode="teacher"
      />
      <section className="assignment-workspace">
        {questions.length ? (
          <AssignmentPreview
            key={id}
            assignmentId={id}
            lessonTitle={`Lesson ${assignment.class_sessions.number} · ${assignment.class_sessions.title}`}
            questions={questions}
            fullLesson={fullLesson}
          />
        ) : (
          <p className="live-empty">Bài tập chưa có câu hỏi.</p>
        )}
        <p className="assignment-summary">
          Làm thử · Kết quả đúng/sai không lưu vào lớp. Câu chấm thủ công: Tự
          đánh giá.
        </p>
      </section>
    </div>
  );
}
