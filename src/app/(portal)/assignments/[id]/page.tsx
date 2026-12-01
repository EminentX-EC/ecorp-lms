import { PortalLink } from "@/features/portal/portal-link";
import { PersistedLesson } from "@/features/learning/persisted-lesson";
import { lessonOneTemplateKey } from "@/features/learning/lesson-one";
import { z } from "zod";
import { notFound } from "next/navigation";
import {
  authenticated,
  displayScore,
  displayDate,
  requireData,
} from "@/lib/data";
import { Shell } from "@/components/shell";
import { ActionForm } from "@/components/action-form";
import { submitAssignment } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function AssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { db, user } = await authenticated();
  const assignment = requireData(
    await db
      .from("class_assignments")
      .select(
        "*, class_sessions(number, title), lesson_templates(template_key)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!assignment) notFound();
  const enrollment = requireData(
    await db
      .from("enrollments")
      .select("id")
      .eq("student_id", user.id)
      .eq("class_id", assignment.class_id)
      .maybeSingle(),
  );
  if (!enrollment) notFound();
  const progress = z
    .object({
      status: z.string(),
      due_at: z.string().nullable(),
      score: z.number().nullable(),
      correct_questions: z.number(),
      total_questions: z.number(),
      maximum: z.number(),
    })
    .parse(
      requireData(
        await db.rpc("assignment_progress", { aid: id, eid: enrollment.id }),
      ),
    );
  const classRow = requireData(
    await db
      .from("classes")
      .select("name")
      .eq("id", assignment.class_id)
      .single(),
  );
  const questions = requireData(
    await db
      .from("assignment_questions")
      .select("*")
      .eq("assignment_id", id)
      .order("position"),
  );
  const submission = requireData(
    await db
      .from("submissions")
      .select("*, submission_answers(*)")
      .eq("assignment_id", id)
      .eq("enrollment_id", enrollment.id)
      .maybeSingle(),
  );
  const profile = requireData(
    await db
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
  );
  const catalog = requireData(await db.rpc("class_course_catalog")).find(
    (c) => c.class_id === assignment.class_id,
  );
  const fullLesson =
    assignment.lesson_templates?.template_key === lessonOneTemplateKey &&
    questions.length === 31 &&
    questions.every((q) => q.ui_key);
  const pending = submission?.submission_answers.some(
    (a) => a.earned_points === null,
  );
  return (
    <Shell name={profile?.full_name ?? "bạn"}>
      <div className="assignment-page">
        <PortalLink href={`/courses/${assignment.class_id}`} className="back-link">
          ← Trở về khóa học
        </PortalLink>
        <section className="card">
          <span className="eyebrow">
            {[catalog?.learning_path, catalog?.course_name, classRow.name]
              .filter(Boolean)
              .join(" → ")}{" "}
            / LESSON {assignment.class_sessions.number}
          </span>
          <h2 className="mt-3">{assignment.title}</h2>
          <p className="mt-2">
            {progress.total_questions} câu hỏi · {progress.maximum} điểm tối đa
          </p>
          {progress.status !== "locked" && (
            <p className="notice mt-4">
              {progress.due_at
                ? `Hạn nộp: ${displayDate(progress.due_at)}`
                : "Locked"}{" "}
              · Đạt từ 50% số câu đúng.
            </p>
          )}
          {progress.status === "completed" && (
            <p>
              Đã hoàn thành · {progress.correct_questions}/
              {progress.total_questions} câu đúng ·{" "}
              {displayScore(progress.score)}
            </p>
          )}
          {progress.status === "not_completed" && (
            <p>Chưa hoàn thành · Điểm tính: 0.0</p>
          )}
          {submission && (
            <p className="notice mt-4">
              Điểm phần đã chấm:{" "}
              {submission.submission_answers.reduce(
                (sum, a) => sum + (a.earned_points ?? 0),
                0,
              )}{" "}
              / {questions.reduce((sum, q) => sum + q.max_points, 0)} điểm tối
              đa.
              {pending
                ? " Còn phần chờ giáo viên chấm; chưa phải điểm Lesson hoàn tất."
                : " Đã chấm đủ các phần."}
            </p>
          )}
          {!submission && progress.status !== "open" ? (
            <p className="mt-4">
              {progress.status === "locked" ? "Locked" : "Đã hết thời hạn nộp."}
            </p>
          ) : fullLesson ? (
            <PersistedLesson
              key={id}
              assignmentId={id}
              userId={user.id}
              questions={questions}
              responses={submission?.submission_answers ?? []}
              submitted={Boolean(submission)}
            />
          ) : submission ? (
            <>
              <p className="notice mt-5">
                Đã nộp {displayDate(submission.submitted_at)} ·{" "}
                {pending
                  ? "Đang chờ giáo viên chấm tự luận. Chưa có điểm Lesson hoàn tất."
                  : "Đã chấm xong. Điểm Lesson sẽ hiển thị trong kết quả khi giáo viên công bố."}
              </p>
              {questions.map((q) => {
                const a = submission.submission_answers.find(
                  (a) => a.question_id === q.id,
                );
                const options = Array.isArray(q.options) ? q.options : [];
                return (
                  <section className="question" key={q.id}>
                    <div className="question-meta">
                      <h3>
                        Câu {q.position} · {q.prompt}
                      </h3>
                      <span className="status">
                        {displayScore(a?.earned_points)} / {q.max_points}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">
                      {q.kind === "quiz"
                        ? String(options[Number(a?.response)] ?? "—")
                        : a?.response}
                    </p>
                  </section>
                );
              })}
            </>
          ) : questions.length === 0 ? (
            <p className="notice mt-5">Bài tập chưa sẵn sàng.</p>
          ) : (
            <ActionForm
              action={submitAssignment.bind(null, id)}
              label="Nộp bài tập"
            >
              <p className="notice mt-5">
                Bạn chỉ được nộp một lần. Trả lời tất cả câu hỏi trước khi nộp.
              </p>
              {questions.map((q) => (
                <fieldset key={q.id} className="question">
                  <div className="question-meta">
                    <span className="eyebrow">
                      CÂU {q.position} ·{" "}
                      {q.kind === "quiz" ? "TRẮC NGHIỆM" : "TỰ LUẬN"}
                    </span>
                    <span className="status">{q.max_points} điểm</span>
                  </div>
                  <legend className="float-left w-full">{q.prompt}</legend>
                  <div className="clear-both" />
                  {q.kind === "quiz" && Array.isArray(q.options) ? (
                    q.options.map((option, i) => (
                      <label className="option" key={i}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={i}
                          required
                        />
                        <span>{String(option)}</span>
                      </label>
                    ))
                  ) : (
                    <textarea
                      name={`q-${q.id}`}
                      required
                      maxLength={10000}
                      placeholder="Viết câu trả lời của bạn…"
                    />
                  )}
                </fieldset>
              ))}
            </ActionForm>
          )}
        </section>
      </div>
    </Shell>
  );
}
