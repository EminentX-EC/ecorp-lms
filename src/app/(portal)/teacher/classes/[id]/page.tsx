import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Users,
  CalendarDays,
  ClipboardList,
  Info,
  Zap,
  Bell,
  Send,
  ChevronRight,
} from "lucide-react";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { StudentGradePanels } from "@/features/teaching/grade-panels";
import { updateLearner, updateMembership } from "@/features/teaching/actions";
import { ActionForm } from "@/components/action-form";
import { openAssignment } from "@/app/actions";
import { AssignmentUnlock } from "@/features/teaching/assignment-unlock";
import { displayDate, displayScore } from "@/lib/data";
import { sampleNotices } from "@/features/portal/sample-notices";
export const dynamic = "force-dynamic";
export default async function TeacherClass({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const data = await loadTeacherWorkspace();
  const group = data.summaries.find((c) => c.id === id);
  if (!group) notFound();
  const tab =
    query.tab === "roster" || query.tab === "assignments"
      ? query.tab
      : "grades";
  const students = data.enrollments.filter((e) => e.class_id === id);
  const sessions = data.sessions.filter((s) => s.class_id === id);
  const assignments = data.assignments.filter((a) => a.class_id === id);
  const experience = data.policies.find(
    (p) =>
      p.id === data.classes.find((c) => c.id === id)!.course_versions.policy_id,
  )?.experience;
  const scoreColumns = [
    "Lesson",
    ...(experience ? ["TB Experience"] : []),
    "Mid",
    "Final",
    "Tổng kết",
  ];
  const summaryScores = (eid: string) => {
    const published = data.published.find((p) => p.enrollment_id === eid),
      ass = data.assessments.find((a) => a.enrollment_id === eid);
    const ready = data.lessons.filter(
      (l) => l.enrollment_id === eid && l.score !== null,
    );
    const required = new Set(assignments.map((a) => a.session_id));
    const scored = ready.filter((l) => required.has(l.session_id));
    const avg =
      required.size > 0 && scored.length === required.size
        ? scored.reduce((sum, l) => sum + (l.score ?? 0), 0) / scored.length
        : null;
    const exps = [ass?.exp1, ass?.exp2, ass?.exp3, ass?.exp4];
    return [
      avg,
      ...(experience
        ? [
            exps.every((n) => n != null)
              ? exps.reduce<number>((a, n) => a + (n ?? 0), 0) / 4
              : null,
          ]
        : []),
      ass?.mid,
      ass?.final,
      published?.overall,
    ];
  };
  const ownCare = data.care.filter((c) => c.classId === id);
  return (
    <div className="teacher-class-page">
      <div className="teacher-class-layout">
        <div className="teacher-class-main">
          <nav
            className="teacher-class-breadcrumb"
            aria-label="Đường dẫn lớp học"
          >
            <a href="/teacher/classes">
              <ArrowLeft size={16} />
              Lớp học
            </a>
            <ChevronRight size={14} />
            <span aria-current="page">{group.code}</span>
          </nav>
          <div
            className="teacher-card teacher-class-tabs"
            role="group"
            aria-label="Nội dung lớp"
          >
            {[
              { key: "grades", label: "Bảng điểm", icon: BarChart3 },
              { key: "roster", label: "Danh sách học viên", icon: Users },
              { key: "attendance", label: "Chuyên cần", icon: CalendarDays },
              { key: "assignments", label: "Bài tập", icon: ClipboardList },
            ].map(({ key, label, icon: Icon }) =>
              key === "attendance" ? (
                <button key={key} disabled>
                  <Icon size={17} />
                  {label}
                </button>
              ) : (
                <a
                  key={key}
                  href={`/teacher/classes/${id}?tab=${key}`}
                  aria-current={tab === key ? "page" : undefined}
                >
                  <Icon size={17} />
                  {label}
                </a>
              ),
            )}
          </div>
          <section className="teacher-card teacher-gradebook">
            <div className="teacher-gradebook-heading">
              <h3>
                {tab === "grades"
                  ? "Bảng điểm lớp"
                  : tab === "roster"
                    ? "Danh sách học viên"
                    : "Bài tập"}
              </h3>
              {tab === "grades" && <span>Điểm Lesson · thang 10</span>}
            </div>
            {tab === "grades" ? (
              <>
                <div className="teacher-grade-viewport">
                  <div className="teacher-grade-grid" data-view="grades">
                    <div className="teacher-grade-names">
                      <table aria-label="Học viên cố định">
                        <thead>
                          <tr>
                            <th>Học viên</th>
                            <th>Nghỉ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((e) => (
                            <tr
                              key={e.id}
                              data-alert={ownCare.some((c) => c.id === e.id)}
                            >
                              <th scope="row">
                                {
                                  data.students.find(
                                    (s) => s.id === e.student_id,
                                  )?.full_name
                                }
                              </th>
                              <td>—</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div
                      className="teacher-grade-scroll"
                      role="region"
                      tabIndex={0}
                      aria-label="Điểm các Lesson; cuộn ngang"
                    >
                      <table
                        style={{ width: Math.max(1, sessions.length) * 58 }}
                        aria-label="Điểm từng Lesson"
                      >
                        <thead>
                          <tr>
                            {sessions.map((s) => (
                              <th key={s.id}>
                                <span className="teacher-grade-lesson-label">
                                  L{s.number}
                                </span>
                                <span className="teacher-grade-lesson-date">
                                  {new Date(s.starts_at).toLocaleDateString(
                                    "vi-VN",
                                    {
                                      timeZone: "Asia/Ho_Chi_Minh",
                                      day: "2-digit",
                                      month: "2-digit",
                                    },
                                  )}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((e) => (
                            <tr
                              key={e.id}
                              data-alert={ownCare.some((c) => c.id === e.id)}
                            >
                              {sessions.map((s) => (
                                <td key={s.id}>
                                  {displayScore(
                                    data.lessons.find(
                                      (l) =>
                                        l.enrollment_id === e.id &&
                                        l.session_id === s.id,
                                    )?.score,
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="teacher-grade-totals">
                      <table
                        style={{ width: scoreColumns.length * 76 }}
                        aria-label="Điểm tổng hợp cố định"
                      >
                        <thead>
                          <tr>
                            {scoreColumns.map((c) => (
                              <th key={c}>{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((e) => (
                            <tr
                              key={e.id}
                              data-alert={ownCare.some((c) => c.id === e.id)}
                            >
                              {summaryScores(e.id).map((v, i) => (
                                <td
                                  key={i}
                                  data-grade={
                                    i === scoreColumns.length - 1
                                      ? "total"
                                      : undefined
                                  }
                                >
                                  {i === scoreColumns.length - 1 ? (
                                    <span className="grade-total-pill">
                                      {displayScore(v)}
                                    </span>
                                  ) : (
                                    displayScore(v)
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                <details className="teacher-mobile-totals">
                  <summary>Điểm tổng hợp</summary>
                  {students.map((e) => (
                    <div className="teacher-mobile-score" key={e.id}>
                      <strong>
                        {
                          data.students.find((s) => s.id === e.student_id)
                            ?.full_name
                        }
                      </strong>
                      <dl>
                        {summaryScores(e.id).map((v, i) => (
                          <div key={i}>
                            <dt>{scoreColumns[i]}</dt>
                            <dd>{displayScore(v)}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </details>
                <StudentGradePanels data={data} classId={id} mode="grades" />
              </>
            ) : tab === "roster" ? (
              <>
                <div className="teacher-roster-actions">
                  <button disabled>Thêm học viên</button>
                  <button disabled>Nhập danh sách</button>
                </div>
                <div className="teacher-roster">
                  <table>
                    <thead>
                      <tr>
                        <th>Họ và tên</th>
                        <th>Số điện thoại</th>
                        <th>Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((e) => (
                        <tr key={e.id}>
                          <td>
                            {
                              data.students.find((s) => s.id === e.student_id)
                                ?.full_name
                            }
                          </td>
                          <td>
                            {data.students.find((s) => s.id === e.student_id)
                              ?.phone ?? "—"}
                          </td>
                          <td>
                            {(
                              {
                                active: "Đang học",
                                on_hold: "Bảo lưu",
                                completed: "Đã học",
                                withdrawn: "Đã rời lớp",
                              } as Record<string, string>
                            )[e.status] ?? e.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {students.map((e) => {
                  const s = data.students.find((s) => s.id === e.student_id);
                  return (
                    <details className="teacher-work-panel" key={e.id}>
                      <summary>Chỉnh sửa · {s?.full_name}</summary>
                      <div className="teacher-panels">
                        <ActionForm
                          action={updateLearner.bind(null, e.student_id)}
                          label="Lưu thông tin"
                        >
                          <label>
                            Họ và tên
                            <input
                              name="fullName"
                              defaultValue={s?.full_name}
                              required
                              maxLength={150}
                            />
                          </label>
                          <label>
                            Số điện thoại
                            <input
                              name="phone"
                              defaultValue={s?.phone ?? ""}
                              maxLength={30}
                            />
                          </label>
                        </ActionForm>
                        {e.status !== "completed" && (
                          <ActionForm
                            action={updateMembership.bind(
                              null,
                              id,
                              e.student_id,
                            )}
                            label="Lưu trạng thái ghi danh"
                          >
                            <label>
                              Trạng thái
                              <select name="status" defaultValue={e.status}>
                                <option value="active">Đang học</option>
                                <option value="on_hold">Bảo lưu</option>
                                <option value="withdrawn">Rút khỏi lớp</option>
                              </select>
                            </label>
                          </ActionForm>
                        )}
                      </div>
                    </details>
                  );
                })}
              </>
            ) : (
              <>
                <div className="teacher-assignment-container">
                  <div className="teacher-assignment-grid">
                    {sessions.map((session) => {
                      const items = assignments.filter(
                        (a) => a.session_id === session.id,
                      );
                      const members = students.filter(
                        (e) => e.status === "active",
                      );
                      return (
                        <section
                          className="teacher-assignment-tile"
                          key={session.id}
                        >
                          <span className="teacher-assignment-number">
                            <ClipboardList size={20} />
                            {String(session.number).padStart(2, "0")}
                          </span>
                          <h4>
                            Lesson {session.number} · {session.title}
                          </h4>
                          {items.length ? (
                            items.map((a) => {
                              const submitted = data.submissions.filter(
                                (s) =>
                                  s.assignment_id === a.id &&
                                  members.some((e) => e.id === s.enrollment_id),
                              );
                              const questions = data.questions.filter(
                                (q) => q.assignment_id === a.id,
                              ).length;
                              return (
                                <div
                                  className="teacher-assignment-item"
                                  key={a.id}
                                >
                                  {items.length > 1 && <h5>{a.title}</h5>}
                                  <p>
                                    {submitted.length}/{members.length} học viên
                                    đã nộp · {questions} câu hỏi
                                  </p>
                                  {a.due_at && (
                                    <small>
                                      {new Date(a.due_at).getTime() <=
                                      Date.now()
                                        ? "Đã qua 72 giờ"
                                        : "Hạn nộp"}
                                      : {displayDate(a.due_at)}
                                    </small>
                                  )}
                                  <AssignmentUnlock
                                    action={openAssignment.bind(null, a.id)}
                                    opened={Boolean(a.opened_at)}
                                    disabled={group.ended}
                                  />
                                </div>
                              );
                            })
                          ) : (
                            <div className="teacher-assignment-item">
                              <p>—</p>
                              <AssignmentUnlock disabled />
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                </div>
                <h3 className="mt-5">Bài nộp và chấm điểm</h3>
                <StudentGradePanels
                  data={data}
                  classId={id}
                  mode="assignments"
                />
              </>
            )}
          </section>
          {tab === "grades" && (
            <div className="teacher-class-insights">
              <section className="teacher-card teacher-panel teacher-monthly-lessons">
                <h3>
                  <CalendarDays size={18} />
                  Số buổi dạy theo tháng
                </h3>
                <select disabled aria-label="Tháng thống kê">
                  <option>
                    {new Date().toLocaleDateString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      month: "long",
                      year: "numeric",
                    })}
                  </option>
                </select>
                <p className="teacher-disabled-value">—</p>
              </section>
              <section className="teacher-card teacher-panel">
                <h3>
                  <Info size={18} />
                  Học viên cần chú ý
                </h3>
                {ownCare.length ? (
                  ownCare.map((c) => (
                    <p className="teacher-disabled-value" key={c.id}>
                      {c.name} · {c.note}
                    </p>
                  ))
                ) : (
                  <p className="teacher-disabled-value">—</p>
                )}
              </section>
              <section className="teacher-card teacher-panel">
                <h3>
                  <Users size={18} />
                  Chăm sóc học viên
                </h3>
                <details className="teacher-care-log" inert>
                  <summary>Ghi nhận chăm sóc</summary>
                  <fieldset disabled>
                    <select aria-label="Học viên">
                      <option>Chọn học viên</option>
                    </select>
                    <textarea aria-label="Nội dung chăm sóc" />
                    <button type="button" disabled>
                      Lưu kết quả
                    </button>
                  </fieldset>
                </details>
              </section>
            </div>
          )}
        </div>
        <aside
          className="teacher-secondary"
          aria-label="Thông tin và thông báo lớp"
        >
          <section className="teacher-card teacher-panel teacher-class-info">
            <h3>
              <Info size={18} />
              Thông tin lớp học
            </h3>
            <dl>
              {[
                ["Tên lớp", group.code],
                ["Khóa học", group.course],
                ["Cơ sở", group.room],
                ["Lịch học", `${group.days} · ${group.time}`],
                ["Sĩ số", `${group.students} học viên`],
                ["Trạng thái", group.ended ? "Đã kết thúc" : "Đang dạy"],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {label === "Trạng thái" ? (
                      <span className="teacher-status" data-ended={group.ended}>
                        {value}
                      </span>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="teacher-card teacher-panel teacher-class-progress">
            <h3>
              <CalendarDays size={18} />
              Tình hình lớp
            </h3>
            <div className="teacher-progress-content">
              <div
                className="teacher-progress-ring"
                style={{ background: "#e4edfc" }}
              >
                <span>—</span>
              </div>
              <div>
                <p>Tiến độ lộ trình</p>
                <p>
                  <strong>— / {sessions.length}</strong> buổi học
                </p>
              </div>
            </div>
          </section>
          <section className="teacher-card teacher-panel">
            <h3>
              <Zap size={18} />
              Thao tác nhanh
            </h3>
            <div className="teacher-class-shortcuts">
              <button disabled>
                <span>
                  <CalendarDays size={20} />
                </span>
                Điểm danh
              </button>
              <a href={`/teacher/classes/${id}?tab=assignments`}>
                <span>
                  <ClipboardList size={20} />
                </span>
                Bài tập
              </a>
              <button disabled>
                <span>
                  <Send size={20} />
                </span>
                Thông báo
              </button>
            </div>
          </section>
          <section className="teacher-card teacher-panel teacher-class-announcements">
            <h3>
              <Bell size={18} />
              Thông báo
            </h3>
            <div className="teacher-notice-tabs">
              <button disabled>Thông báo lớp</button>
              <a href="/teacher/notifications">Thông báo ECORP</a>
            </div>
            {sampleNotices.slice(0, 2).map((n) => (
              <article className="teacher-class-notice" key={n.title}>
                <h4>{n.title}</h4>
                <p>{n.text}</p>
              </article>
            ))}
            <button className="teacher-notice-action" disabled>
              Gửi thông báo
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
}
