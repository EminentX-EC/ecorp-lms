import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  ArrowUpRight,
  Trophy,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import {
  authenticated,
  displayScore,
  displayDate,
  requireData,
} from "@/lib/data";
import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  const { db, user } = await authenticated();
  const [
    profileResult,
    classesResult,
    enrollmentsResult,
    assignmentsResult,
    submissionsResult,
    publishedResult,
    teacherResult,
    managerResult,
    sessionsResult,
  ] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("classes").select("*, course_versions(title, policy_id)"),
    db.from("enrollments").select("*").eq("student_id", user.id),
    db.from("class_assignments").select("*"),
    db
      .from("submissions")
      .select("*, submission_answers(earned_points)")
      .order("submitted_at", { ascending: false }),
    db.from("published_results").select("*"),
    db.from("class_teachers").select("*").eq("teacher_id", user.id),
    db.from("branch_managers").select("*").eq("manager_id", user.id),
    db.from("class_sessions").select("*").order("number"),
  ]);
  const profile = requireData(profileResult);
  const enrollments = requireData(enrollmentsResult);
  const classes = requireData(classesResult).filter((c) =>
    enrollments.some((e) => e.class_id === c.id),
  );
  const assignments = requireData(assignmentsResult).filter((a) =>
    classes.some((c) => c.id === a.class_id),
  );
  const submissions = requireData(submissionsResult).filter((s) =>
    enrollments.some((e) => e.id === s.enrollment_id),
  );
  const published = requireData(publishedResult);
  const sessions = requireData(sessionsResult);
  const admin =
    requireData(
      await db.from("platform_admins").select("user_id").eq("user_id", user.id),
    ).length > 0;
  const teacher =
    admin ||
    requireData(teacherResult).length > 0 ||
    requireData(managerResult).length > 0;
  const name = profile?.full_name ?? "bạn";
  const todo = assignments.filter(
    (a) => !submissions.some((s) => s.assignment_id === a.id),
  );
  const waiting = submissions.filter((s) =>
    s.submission_answers.some((v) => v.earned_points === null),
  );
  return (
    <Shell name={name} teacher={teacher}>
      {classes.length === 0 ? (
        <section className="card">
          <h2>
            {teacher ? "Sẵn sàng cho buổi dạy tiếp theo" : "Chưa có lớp học"}
          </h2>
          <p className="mb">
            {teacher
              ? "Mở lớp giảng dạy để chấm bài và theo dõi học viên."
              : "Liên hệ giáo viên để được ghi danh vào lớp học."}
          </p>
          {teacher && (
            <Button asChild>
              <Link href="/teacher">Mở lớp giảng dạy →</Link>
            </Button>
          )}
        </section>
      ) : (
        <>
          <div className="class-grid">
            <section className="card course-card">
              <span className="eyebrow">LỚP HỌC ĐANG THAM GIA</span>
              <h2>{classes[0].course_versions.title}</h2>
              <p>{classes[0].name}</p>
              <span className="pill">
                <BookOpen size={14} /> Học tập theo từng buổi Lesson
              </span>
            </section>
            <div className="stat-grid">
              <section className="card stat">
                <span className="icon-box">
                  <BookOpen />
                </span>
                <div>
                  <strong>{classes.length}</strong>
                  <p>Lớp đang học</p>
                </div>
              </section>
              <section className="card stat">
                <span className="icon-box">
                  <ClipboardList />
                </span>
                <div>
                  <strong>{todo.length}</strong>
                  <p>Bài tập cần làm</p>
                </div>
              </section>
              <section className="card stat">
                <span className="icon-box">
                  <CheckCircle2 />
                </span>
                <div>
                  <strong>{submissions.length}</strong>
                  <p>Bài đã nộp</p>
                </div>
              </section>
              <section className="card stat">
                <span className="icon-box">
                  <Clock3 />
                </span>
                <div>
                  <strong>{waiting.length}</strong>
                  <p>Bài đang chờ chấm</p>
                </div>
              </section>
            </div>
          </div>
          <div className="content-grid">
            <div className="stack">
              <section className="card" id="assignments">
                <div className="section-title">
                  <h2>
                    <ClipboardList size={22} /> Bài tập của bạn
                  </h2>
                  <span className="pill">{assignments.length} bài tập</span>
                </div>
                {assignments.length === 0 && (
                  <p className="empty">Giáo viên chưa giao bài tập.</p>
                )}
                {assignments.map((a) => {
                  const submission = submissions.find(
                    (s) => s.assignment_id === a.id,
                  );
                  const pending = submission?.submission_answers.some(
                    (v) => v.earned_points === null,
                  );
                  const session = sessions.find((s) => s.id === a.session_id);
                  return (
                    <div className="assignment-row" key={a.id}>
                      <Link
                        className="assignment-link"
                        href={`/assignments/${a.id}`}
                      >
                        <span className="icon-box">
                          <BookOpen size={18} />
                        </span>
                        <div>
                          <h3>{a.title} ↗</h3>
                          <p>
                            Lesson {session?.number} ·{" "}
                            {classes.find((c) => c.id === a.class_id)?.name}
                          </p>
                        </div>
                      </Link>
                      <span
                        className={`status ${submission ? (pending ? "pending" : "done") : ""}`}
                      >
                        {submission
                          ? pending
                            ? "Chờ chấm"
                            : "Đã chấm"
                          : "Cần làm"}
                      </span>
                    </div>
                  );
                })}
              </section>
              <section className="card">
                <div className="section-title">
                  <h2>
                    <Trophy size={22} /> Kết quả học tập
                  </h2>
                  <span className="pill">Chỉ xem</span>
                </div>
                {enrollments.map((e) => {
                  const result = published.find(
                    (r) => r.enrollment_id === e.id,
                  );
                  const c = classes.find((c) => c.id === e.class_id);
                  return (
                    <div key={e.id} className="mb">
                      <h3>{c?.name}</h3>
                      {!result ? (
                        <p className="notice mt-4">
                          Chưa có kết quả được công bố. Điểm chờ chấm và điểm
                          còn thiếu không được tính là 0.
                        </p>
                      ) : (
                        <>
                          <div className="table-scroll">
                            <table>
                              <thead>
                                <tr>
                                  <th>Thành phần</th>
                                  <th>Điểm / 10</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Array.isArray(result.lesson_scores) &&
                                  result.lesson_scores.map((l, i) =>
                                    l &&
                                    typeof l === "object" &&
                                    "number" in l &&
                                    "score" in l ? (
                                      <tr key={i}>
                                        <td>Lesson {String(l.number)}</td>
                                        <td>{displayScore(Number(l.score))}</td>
                                      </tr>
                                    ) : null,
                                  )}
                                <tr>
                                  <td>Trung bình Lesson</td>
                                  <td>{displayScore(result.lesson_average)}</td>
                                </tr>
                                {result.experience_average != null && (
                                  <tr>
                                    <td>TB Experience</td>
                                    <td>
                                      {displayScore(result.experience_average)}
                                    </td>
                                  </tr>
                                )}
                                <tr>
                                  <td>Mid test</td>
                                  <td>{displayScore(result.mid)}</td>
                                </tr>
                                <tr>
                                  <td>Final test</td>
                                  <td>{displayScore(result.final)}</td>
                                </tr>
                                <tr>
                                  <td>Tổng kết</td>
                                  <td className="score">
                                    {displayScore(result.overall)}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <p className="muted">
                            Công bố {displayDate(result.published_at)} · Thang
                            10
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </section>
            </div>
            <div className="stack">
              <section className="card">
                <div className="section-title">
                  <h2>
                    <BookOpen size={22} /> Buổi học của bạn
                  </h2>
                </div>
                {sessions
                  .filter((s) => classes.some((c) => c.id === s.class_id))
                  .map((s) => (
                    <div key={s.id} className="assignment-row">
                      <div>
                        <span className="eyebrow">LESSON {s.number}</span>
                        <h3>{s.title}</h3>
                        <p>{displayDate(s.starts_at)}</p>
                      </div>
                    </div>
                  ))}
              </section>
              <section className="card">
                <span className="icon-box">
                  <ArrowUpRight />
                </span>
                <h2 className="mt-4">Chủ động mỗi ngày</h2>
                <p className="mt-3">
                  Hoàn thành bài trắc nghiệm và tự luận. Giáo viên chấm tự luận,
                  hệ thống tính điểm Lesson từ kết quả bài tập.
                </p>
                <p className="notice mt-5">
                  Mỗi bài chỉ nộp một lần. Hãy kiểm tra câu trả lời trước khi
                  nộp.
                </p>
              </section>
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}
