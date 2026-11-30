import Link from "next/link";
import { BookOpen, ChevronRight, ClipboardList, Layers } from "lucide-react";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
import { PortalShell } from "@/features/portal/portal-shell";
import { Heading } from "@/features/portal/student-dashboard";
export const dynamic = "force-dynamic";
export default async function CoursesPage() {
  const { name, courses, tasks, completed } = await loadStudentDashboard();
  return (
    <PortalShell name={name}>
      <div className="live-courses-page">
        <h1>Bài học của tôi</h1>
        <p className="live-empty">
          Chọn khóa học và Lesson để xem nội dung, làm bài tập.
        </p>
        {courses.map((c) => (
          <section
            key={c.id}
            id={`class-${c.id}`}
            className="card live-curriculum"
          >
            <header className="live-course-banner">
              <span>
                {c.path} · Lớp {c.name}
              </span>
              <h2>{c.title}</h2>
              <p>{c.sessions.length} Lesson</p>
            </header>
            <div className="live-curriculum-body">
              <Heading icon={BookOpen}>Nội dung khóa học</Heading>
              {c.sessions.map((s) => {
                const assignments = tasks.filter((t) => t.sessionId === s.id);
                return (
                  <details
                    className="live-lesson-row"
                    key={s.id}
                    open={s.number === 1}
                  >
                    <summary>
                      <span className="live-lesson-number">
                        {s.number.toString().padStart(2, "0")}
                      </span>
                      <strong>
                        Lesson {s.number}: {s.title}
                      </strong>
                      <small>
                        {assignments.length
                          ? `${assignments.length} bài tập`
                          : "Chưa có bài tập"}
                      </small>
                      <ChevronRight size={18} />
                    </summary>
                    <div className="live-lesson-body">
                      <p>Nội dung bài học và ôn luyện sẽ được bổ sung sau.</p>
                      {assignments.map((a) => (
                        <Link
                          className="live-assignment-link"
                          href={`/assignments/${a.id}`}
                          key={a.id}
                        >
                          <ClipboardList size={20} />
                          <span>
                            <strong>{a.title}</strong>
                            <small>
                              {a.submitted
                                ? "Đã nộp · Xem bài làm"
                                : a.status === "locked"
                                  ? "Chờ giáo viên mở · Thời gian làm bài 3 ngày"
                                  : a.status === "not_completed"
                                    ? "Chưa hoàn thành"
                                    : "Xem trạng thái và hạn nộp"}
                            </small>
                          </span>
                          <span className="live-start-button">
                            {a.submitted ? "Xem bài" : "Vào bài"}
                            <ChevronRight size={16} />
                          </span>
                        </Link>
                      ))}
                      {!assignments.length && (
                        <span className="live-data-note">
                          Bài tập của Lesson này chưa được phát hành.
                        </span>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>
        ))}
        {!courses.length && (
          <section className="card">
            <p className="live-empty">
              Bạn chưa được ghi danh vào khóa đang học.
            </p>
          </section>
        )}
        <section className="card">
          <Heading icon={Layers}>Các khóa đã học</Heading>
          {completed.map((c) => (
            <p className="live-course-row" key={c}>
              <BookOpen size={20} />
              {c}
              <span className="live-completed-label">Hoàn thành 100%</span>
            </p>
          ))}
          <Link className="live-link" href="/information">
            Xem lịch sử học tập
          </Link>
        </section>
      </div>
    </PortalShell>
  );
}
