import { AssignmentNavigation } from "@/features/learning/assignment-navigation";
import { QuestionFields } from "@/features/learning/question-fields";
import { PersistedLesson } from "@/features/learning/persisted-lesson";
import {
  loadAssignmentHeader,
  loadAssignmentMaterial,
} from "@/features/learning/assignment-data";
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
  const { db, user } = await authenticated();
  const { assignment, group: classRow } = await loadAssignmentHeader(id);
  const enrollment = requireData(
    await db
      .from("enrollments")
      .select("id,status")
      .eq("student_id", user.id)
      .eq("class_id", assignment.class_id)
      .maybeSingle(),
  );
  if (!enrollment) notFound();
  const [
    material,
    progressResult,
    submissionResult,
    profileResult,
    resetResult,
  ] = await Promise.all([
    loadAssignmentMaterial(id),
    db.rpc("assignment_progress", { aid: id, eid: enrollment.id }),
    db
      .from("submissions")
      .select("*, submission_answers(*)")
      .eq("assignment_id", id)
      .eq("enrollment_id", enrollment.id)
      .maybeSingle(),
    db.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    db
      .from("homework_reset_history")
      .select("request_id")
      .eq("enrollment_id", enrollment.id)
      .eq("assignment_id", id)
      .order("reset_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const { questions, lessons: lessonList, courseTitle, fullLesson } = material;
  const progress = z
    .object({ status: z.string() })
    .parse(requireData(progressResult));
  const submission = requireData(submissionResult);
  const profile = requireData(profileResult);
  const attemptKey = requireData(resetResult)?.request_id ?? "initial";
  const canSubmit =
    assignment.opened_at !== null &&
    enrollment.status === "active" &&
    classRow.archived_at === null;
  const pending = submission?.submission_answers.some(
    (a) => a.earned_points === null,
  );
  return (
    <Shell name={profile?.full_name ?? "bạn"}>
      <div className="assignment-page assignment-player">
        <AssignmentNavigation
          courseId={assignment.class_id}
          courseTitle={courseTitle}
          className={classRow.name}
          sessionId={assignment.session_id}
          number={assignment.class_sessions.number}
          title={assignment.class_sessions.title}
          lessons={lessonList}
        />
        <section className="assignment-workspace">
          {!submission && !canSubmit ? (
            <p className="mt-4">
              {progress.status === "locked"
                ? "Locked"
                : "Lớp hoặc học viên không còn hoạt động."}
            </p>
          ) : fullLesson ? (
            <PersistedLesson
              key={`${id}:${attemptKey}`}
              attemptKey={attemptKey}
              assignmentId={id}
              lessonTitle={`Lesson ${assignment.class_sessions.number} · ${assignment.class_sessions.title}`}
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
              <QuestionFields questions={questions} />
            </ActionForm>
          )}
          <div className="assignment-summary" role="status">
            {progress.status === "completed"
              ? "Đã làm — 1"
              : progress.status === "pending_grading"
                ? "Đã nộp · Chờ giáo viên chấm"
                : progress.status === "not_completed"
                  ? "Chưa làm / Chưa đạt — 0"
                  : progress.status === "locked"
                    ? "Locked"
                    : "Chưa nộp bài"}
            {submission && (
              <span> · Đã nộp {displayDate(submission.submitted_at)}</span>
            )}
          </div>
        </section>
      </div>
    </Shell>
  );
}
