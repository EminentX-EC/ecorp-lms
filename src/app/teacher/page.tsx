import { formatGuidedWriting } from "@/features/learning/lesson-one";
import { redirect } from "next/navigation";
import {
  authenticated,
  requireData,
  displayScore,
  displayDate,
} from "@/lib/data";
import { Shell } from "@/components/shell";
import { ActionForm } from "@/components/action-form";
import {
  overrideAnswerScore,
  openAssignment,
  saveAssessments,
  publishScores,
} from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function TeacherPage() {
  const { db, user } = await authenticated();
  const teachers = requireData(
    await db
      .from("class_teachers")
      .select("class_id")
      .eq("teacher_id", user.id),
  );
  const managers = requireData(
    await db
      .from("branch_managers")
      .select("branch_id")
      .eq("manager_id", user.id),
  );
  const admins = requireData(await db.from("platform_admins").select("*"));
  const isAdmin = admins.some((a) => a.user_id === user.id);
  if (!isAdmin && !teachers.length && !managers.length) redirect("/");
  const classes = requireData(
    await db.from("classes").select("*, course_versions(title,policy_id)"),
  ).filter(
    (c) =>
      isAdmin ||
      teachers.some((t) => t.class_id === c.id) ||
      managers.some((m) => m.branch_id === c.branch_id),
  );
  const assignments = requireData(
    await db.from("class_assignments").select("*"),
  );
  const profile = requireData(
    await db
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
  );
  const [
    enrollmentRows,
    studentRows,
    submissionRows,
    questionRows,
    lessonRows,
    assessmentRows,
    publishedRows,
    sessionRows,
    policyRows,
  ] = await Promise.all([
    db.from("enrollments").select("*").then(requireData),
    db.from("profiles").select("*").then(requireData),
    db.from("submissions").select("*, submission_answers(*)").then(requireData),
    db.from("assignment_questions").select("*").then(requireData),
    db.from("lesson_results").select("*").then(requireData),
    db.from("assessment_scores").select("*").then(requireData),
    db.from("published_results").select("*").then(requireData),
    db.from("class_sessions").select("*").order("number").then(requireData),
    db.from("grading_policies").select("*").then(requireData),
  ]);
  const catalog = requireData(await db.rpc("class_course_catalog"));
  return (
    <Shell name={profile?.full_name ?? "Giáo viên"} teacher>
      <p className="notice mb">
        Điểm Lesson chỉ được tính từ bài tập. Khi sửa điểm nguồn, kết quả đã
        công bố sẽ được thu hồi cho đến lần công bố tiếp theo.
      </p>
      {classes.length === 0 && (
        <section className="card">Chưa có lớp được phân công.</section>
      )}
      {classes.map((c) => {
        const exp = policyRows.find(
          (p) => p.id === c.course_versions.policy_id,
        )?.experience;
        const classSessions = sessionRows.filter((s) => s.class_id === c.id);
        return (
          <section key={c.id} className="mb">
            <div className="section-title">
              <h2>{c.name}</h2>
              <span className="status">
                {c.archived_at ? "Đã kết thúc" : "Đang học"}
              </span>
              <span className="pill">
                {[
                  catalog.find((v) => v.class_id === c.id)?.learning_path,
                  catalog.find((v) => v.class_id === c.id)?.course_name ??
                    c.course_versions.title,
                ]
                  .filter(Boolean)
                  .join(" → ")}
              </span>
            </div>
            <section className="card mb">
              <h3>Mở bài tập cho cả lớp · thời hạn 72 giờ</h3>
              {assignments
                .filter((a) => a.class_id === c.id)
                .map((a) => (
                  <div className="mt-4" key={a.id}>
                    <strong>{a.title}</strong>
                    <ActionForm
                      action={openAssignment.bind(null, a.id)}
                      label="Mở bài (không gia hạn khi bấm lại)"
                    >
                      <p>Cả lớp dùng cùng thời điểm mở và hạn nộp.</p>
                    </ActionForm>
                  </div>
                ))}
            </section>
            <section className="card mb">
              <h3>Bảng điểm lớp học</h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Học viên</th>
                      {classSessions.map((s) => (
                        <th key={s.id}>L{s.number}</th>
                      ))}
                      <th>Mid</th>
                      <th>Final test</th>
                      <th>Tổng kết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollmentRows
                      .filter((e) => e.class_id === c.id)
                      .map((e) => {
                        const g = assessmentRows.find(
                          (g) => g.enrollment_id === e.id,
                        );
                        const p = publishedRows.find(
                          (p) => p.enrollment_id === e.id,
                        );
                        return (
                          <tr key={e.id}>
                            <td>
                              {
                                studentRows.find((s) => s.id === e.student_id)
                                  ?.full_name
                              }
                            </td>
                            {classSessions.map((s) => (
                              <td key={s.id}>
                                {displayScore(
                                  lessonRows.find(
                                    (l) =>
                                      l.enrollment_id === e.id &&
                                      l.session_id === s.id,
                                  )?.score,
                                )}
                              </td>
                            ))}
                            <td>{displayScore(g?.mid)}</td>
                            <td>{displayScore(g?.final)}</td>
                            <td className="score">
                              {p ? displayScore(p.overall) : "Chưa công bố"}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </section>
            {enrollmentRows
              .filter((e) => e.class_id === c.id)
              .map((e) => {
                const g = assessmentRows.find((g) => g.enrollment_id === e.id);
                const result = publishedRows.find(
                  (p) => p.enrollment_id === e.id,
                );
                const written = submissionRows
                  .filter((s) => s.enrollment_id === e.id)
                  .flatMap((s) => s.submission_answers);
                return (
                  <details key={e.id} className="card teacher-student">
                    <summary>
                      {
                        studentRows.find((s) => s.id === e.student_id)
                          ?.full_name
                      }
                      <span>
                        {written.filter((a) => a.earned_points === null).length}{" "}
                        câu chờ chấm
                      </span>
                    </summary>
                    <div className="teacher-panels">
                      <section>
                        <h3>Chấm bài và điều chỉnh kết quả máy</h3>
                        {!written.length && (
                          <p>Học viên chưa có câu trả lời.</p>
                        )}
                        {written.map((a) => (
                          <div key={a.id} className="written-answer">
                            <h3>
                              {
                                questionRows.find((q) => q.id === a.question_id)
                                  ?.prompt
                              }
                            </h3>
                            <blockquote>
                              {formatGuidedWriting(a.response)}
                            </blockquote>
                            <ActionForm
                              action={overrideAnswerScore.bind(null, a.id)}
                              label="Lưu điểm và lý do sửa"
                            >
                              <label>
                                Điểm / {a.max_points}
                                <input
                                  name="points"
                                  type="number"
                                  min="0"
                                  max={a.max_points}
                                  step="any"
                                  required
                                  defaultValue={a.earned_points ?? ""}
                                />
                              </label>
                              <label>
                                Lý do chấm hoặc sửa điểm
                                <textarea
                                  name="reason"
                                  minLength={3}
                                  maxLength={2000}
                                  required
                                />
                              </label>
                            </ActionForm>
                          </div>
                        ))}
                      </section>
                      <section>
                        <h3>Điểm thành phần · thang 10</h3>
                        <ActionForm
                          action={saveAssessments.bind(null, e.id)}
                          label="Lưu điểm thành phần"
                        >
                          <div className="form-grid">
                            {(
                              [
                                "mid",
                                "final",
                                ...(exp
                                  ? ["exp1", "exp2", "exp3", "exp4"]
                                  : []),
                              ] as (
                                | "mid"
                                | "final"
                                | "exp1"
                                | "exp2"
                                | "exp3"
                                | "exp4"
                              )[]
                            ).map((key) => (
                              <label key={key}>
                                {key === "mid"
                                  ? "Mid test"
                                  : key === "final"
                                    ? "Final test"
                                    : `Experience ${key.slice(3)}`}
                                <input
                                  type="number"
                                  name={key}
                                  min="0"
                                  max="10"
                                  step="any"
                                  defaultValue={g?.[key] ?? ""}
                                  placeholder="Chưa có"
                                />
                              </label>
                            ))}
                          </div>
                          <p className="muted">
                            Để trống nếu chưa có điểm. Tổng kết = (TB Lesson +{" "}
                            {exp ? "TB Experience + " : ""}Mid + Final) /{" "}
                            {exp ? 4 : 3}.
                          </p>
                        </ActionForm>
                        <div className="publication">
                          <h3>
                            {result ? "Kết quả đã công bố" : "Công bố kết quả"}
                          </h3>
                          {result && (
                            <p className="mb">
                              Tổng kết: {displayScore(result.overall)} ·{" "}
                              {displayDate(result.published_at)}
                            </p>
                          )}
                          <p className="muted mb">
                            Chỉ công bố khi đã nộp, chấm đủ mọi Lesson có bài
                            tập và đủ điểm thành phần.
                          </p>
                          <ActionForm
                            action={publishScores.bind(null, e.id)}
                            label="Công bố cho học viên"
                          >
                            <input
                              type="hidden"
                              name="enrollment"
                              value={e.id}
                            />
                          </ActionForm>
                        </div>
                      </section>
                    </div>
                  </details>
                );
              })}
          </section>
        );
      })}
    </Shell>
  );
}
