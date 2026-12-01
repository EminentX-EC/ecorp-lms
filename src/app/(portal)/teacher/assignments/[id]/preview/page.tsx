import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import { lessonOneTemplateKey } from "@/features/learning/lesson-one";
import { AssignmentPreview } from "@/features/teaching/assignment-preview";
import { PortalLink } from "@/features/portal/portal-link";
export const dynamic = "force-dynamic";
export default async function TeacherAssignmentPreview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!databaseId.safeParse(id).success) notFound();
  const { db, isAdmin, teacherClassIds, managedBranchIds } =
    await portalViewer();
  const assignment = requireData(
    await db
      .from("class_assignments")
      .select(
        "id,class_id,title,class_sessions(number,title),lesson_templates(template_key)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!assignment) notFound();
  const group = requireData(
    await db
      .from("classes")
      .select("id,name,branch_id")
      .eq("id", assignment.class_id)
      .maybeSingle(),
  );
  if (
    !group ||
    !(
      isAdmin ||
      teacherClassIds.includes(group.id) ||
      managedBranchIds.includes(group.branch_id)
    )
  )
    notFound();
  const questions = requireData(
    await db
      .from("assignment_questions")
      .select("*")
      .eq("assignment_id", id)
      .order("position"),
  );
  const fullLesson =
    assignment.lesson_templates?.template_key === lessonOneTemplateKey &&
    questions.length === 31 &&
    questions.every((q) => q.ui_key);
  return (
    <div className="assignment-page">
      <PortalLink
        className="back-link"
        href={`/teacher/classes/${group.id}?tab=assignments`}
      >
        ← Trở về bài tập của lớp
      </PortalLink>
      <section className="card">
        <span className="eyebrow">
          {group.name} | Lesson {assignment.class_sessions.number} | Preview
        </span>
        <h2 className="mt-3">{assignment.title}</h2>
        <p className="notice mt-3">
          Làm thử bài tập. Kết quả chỉ hiển thị đúng/sai, không lưu bài nộp hoặc
          điểm. Các câu cần chấm thủ công được ghi “Tự đánh giá”.
        </p>
        {questions.length ? (
          <AssignmentPreview
            key={id}
            assignmentId={id}
            questions={questions}
            fullLesson={fullLesson}
          />
        ) : (
          <p className="live-empty">Bài tập chưa có câu hỏi.</p>
        )}
      </section>
    </div>
  );
}
