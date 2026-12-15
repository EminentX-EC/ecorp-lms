import { ActionForm } from "@/components/action-form";
import {
  overrideAnswerScore,
  saveAssessments,
  publishScores,
} from "@/app/actions";
import { formatGuidedWriting } from "@/features/learning/lesson-one";
import { displayDate, displayScore } from "@/lib/data";
import type { TeacherClassData } from "./class-data";
import { SubmissionReview } from "./submission-review";
import { loadStudentReview } from "./class-panel-action";
export function StudentGradePanels({
  data,
  classId,
  mode,
  lazyReview = false,
  reviewOnly = false,
}: {
  data: TeacherClassData;
  classId: string;
  mode: "grades" | "assignments";
  lazyReview?: boolean;
  reviewOnly?: boolean;
}) {
  const group = data.classes.find((c) => c.id === classId)!;
  const experience = data.policies.find(
    (p) => p.id === group.course_versions.policy_id,
  )?.experience;
  return (
    <>
      {data.enrollments
        .filter((e) => e.class_id === classId)
        .map((e) => {
          const student = data.students.find((s) => s.id === e.student_id);
          const assessment = data.assessments.find(
            (a) => a.enrollment_id === e.id,
          );
          const published = data.published.find(
            (p) => p.enrollment_id === e.id,
          );
          const submissions = data.submissions.filter(
            (s) => s.enrollment_id === e.id,
          );
          const answers = submissions.flatMap((s) => s.submission_answers);
          if (mode === "assignments" && lazyReview)
            return (
              <SubmissionReview
                key={`${e.id}:${JSON.stringify(answers.map((a) => a.earned_points))}`}
                name={student?.displayName ?? "Học viên"}
                pending={answers.filter((a) => a.earned_points === null).length}
                load={loadStudentReview.bind(null, classId, e.id)}
              />
            );
          const Wrapper = reviewOnly ? "div" : "details";
          return (
            <Wrapper
              className={
                reviewOnly ? "teacher-review-content" : "teacher-work-panel"
              }
              key={e.id}
            >
              {!reviewOnly && (
                <summary>
                  {student?.displayName ?? "Học viên"}
                  {mode === "assignments" && (
                    <span>
                      {" "}
                      · {
                        answers.filter((a) => a.earned_points === null).length
                      }{" "}
                      câu chờ chấm
                    </span>
                  )}
                </summary>
              )}
              {mode === "assignments" ? (
                <div>
                  {!answers.length && (
                    <p className="teacher-disabled-value">Chưa có bài nộp.</p>
                  )}
                  {submissions.map((s) => (
                    <section key={s.id}>
                      <h3>
                        {
                          data.assignments.find((a) => a.id === s.assignment_id)
                            ?.title
                        }
                      </h3>
                      <p className="teacher-disabled-value">
                        Nộp lúc {displayDate(s.submitted_at)}
                      </p>
                      {s.submission_answers.map((a) => {
                        const question = data.questions.find(
                          (q) => q.id === a.question_id,
                        );
                        const options = Array.isArray(question?.options)
                          ? question.options
                          : [];
                        return (
                          <div className="teacher-live-answer" key={a.id}>
                            <h4>
                              Câu {question?.position} · {question?.prompt}
                            </h4>
                            <blockquote>
                              {question?.kind === "quiz"
                                ? String(
                                    options[Number(a.response)] ?? a.response,
                                  )
                                : formatGuidedWriting(a.response)}
                            </blockquote>
                            <p className="teacher-disabled-value">
                              {displayScore(a.earned_points)} / {a.max_points}{" "}
                              điểm
                            </p>
                            <ActionForm
                              action={overrideAnswerScore.bind(null, a.id)}
                              label="Lưu điểm và lý do"
                            >
                              <label>
                                Điểm
                                <input
                                  type="number"
                                  name="points"
                                  min={0}
                                  max={a.max_points}
                                  step="any"
                                  defaultValue={a.earned_points ?? ""}
                                  required
                                />
                              </label>
                              <label>
                                Lý do chấm hoặc điều chỉnh
                                <textarea
                                  name="reason"
                                  minLength={3}
                                  maxLength={2000}
                                  required
                                />
                              </label>
                            </ActionForm>
                          </div>
                        );
                      })}
                    </section>
                  ))}
                </div>
              ) : (
                <div className="teacher-panels">
                  <section>
                    <h3>Điểm thành phần</h3>
                    <ActionForm
                      action={saveAssessments.bind(null, e.id)}
                      label="Lưu điểm thành phần"
                    >
                      <div className="form-grid">
                        {(
                          [
                            "mid",
                            "final",
                            ...(experience
                              ? ["exp1", "exp2", "exp3", "exp4"]
                              : []),
                          ] as (
                            "mid" | "final" | "exp1" | "exp2" | "exp3" | "exp4"
                          )[]
                        ).map((key) => (
                          <label key={key}>
                            {key === "mid"
                              ? "Mid Test"
                              : key === "final"
                                ? "Final Test"
                                : `Experience ${key.slice(3)}`}
                            <input
                              type="number"
                              name={key}
                              min={0}
                              max={10}
                              step="any"
                              defaultValue={assessment?.[key] ?? ""}
                            />
                          </label>
                        ))}
                      </div>
                    </ActionForm>
                  </section>
                  <section>
                    <h3>Công bố kết quả</h3>
                    {published && (
                      <p className="teacher-disabled-value">
                        Tổng kết {displayScore(published.overall)} ·{" "}
                        {displayDate(published.published_at)}
                      </p>
                    )}
                    <ActionForm
                      action={publishScores.bind(null, e.id)}
                      label="Công bố cho học viên"
                    >
                      <input type="hidden" name="enrollment" value={e.id} />
                    </ActionForm>
                  </section>
                </div>
              )}
            </Wrapper>
          );
        })}
    </>
  );
}
