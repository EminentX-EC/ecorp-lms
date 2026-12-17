import { ClassWorksheet } from "@/features/learning/class-worksheet";
import { z } from "zod";
import { notFound } from "next/navigation";
import { portalViewer } from "@/lib/data";
import {
  loadAssignmentHeader,
  loadAssignmentMaterial,
  loadClassWorksheet,
} from "@/features/learning/assignment-data";
import { AssignmentNavigation } from "@/features/learning/assignment-navigation";
import { AssignmentPreview } from "@/features/teaching/assignment-preview";
import { AssignmentKeyWorksheet } from "@/features/teaching/assignment-key-worksheet";
import { QuestionFields } from "@/features/learning/question-fields";

const keyRows = z.array(
  z.object({
    question_id: z.guid(),
    response: z.string().nullable(),
    variants: z.array(z.string()),
  }),
);

export const dynamic = "force-dynamic";
export default async function TeacherAssignmentPreview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { id } = await params;
  const answerKey = (await searchParams).key === "1";
  const { db, isAdmin, teacherClassIds, managedBranchIds } =
    await portalViewer();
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
  const [material, worksheet] = await Promise.all([
    loadAssignmentMaterial(id,{assignment,group}),
    loadClassWorksheet(id, answerKey),
  ]);
  const response = answerKey && !worksheet ? await db.rpc("teacher_assignment_answer_key", { aid: id }) : null;
  if (response?.error?.code === "42501") notFound();
  if (response?.error) throw new Error("Không thể tải đáp án.");
  const keys = response ? keyRows.parse(response.data) : [];
  const { questions, lessons, courseTitle, fullLesson } = material;
  const lessonTitle = `Lesson ${assignment.class_sessions.number} · ${assignment.class_sessions.title}`;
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
        answerKey={answerKey}
      />
      <section className="assignment-workspace">
        {worksheet ? (
          <ClassWorksheet assignmentId={id} title={lessonTitle} document={worksheet} questions={questions} teacher answerKey={answerKey} />
        ) : questions.length ? (
          answerKey ? (
            fullLesson ? (
              <AssignmentKeyWorksheet
                key={`${id}-key`}
                title={lessonTitle}
                questions={questions}
                responses={keys.flatMap(({ question_id, response }) =>
                  response === null ? [] : [{ question_id, response }],
                )}
              />
            ) : (
              <QuestionFields
                questions={questions}
                showPoints={false}
                answerKey={
                  new Map(keys.map((entry) => [entry.question_id, entry]))
                }
              />
            )
          ) : (
            <AssignmentPreview
              key={id}
              assignmentId={id}
              lessonTitle={lessonTitle}
              questions={questions}
              fullLesson={fullLesson}
            />
          )
        ) : (
          <p className="live-empty">Bài tập chưa có câu hỏi.</p>
        )}
        <p className="assignment-summary">
          {answerKey
            ? "Key Answers · Chỉ xem đáp án."
            : "Làm thử · Kết quả đúng/sai không lưu vào lớp."}
        </p>
      </section>
    </div>
  );
}
