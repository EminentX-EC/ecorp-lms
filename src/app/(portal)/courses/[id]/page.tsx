import { PortalLink } from "@/features/portal/portal-link";
import { notFound } from "next/navigation";
import {
  Bell,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Layers,
  UserRound,
  ChevronRight,
  LockKeyhole,
} from "lucide-react";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export const dynamic = "force-dynamic";
export default async function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await loadStudentDashboard("courses", id);
  const course = data.courses.find((c) => c.id === id);
  if (!course) notFound();
  return (
    <div className="course-page course-detail-page">
      <nav className="course-breadcrumb" aria-label="Đường dẫn">
        <PortalLink href="/courses">Khóa học của tôi</PortalLink>
        <ChevronRight size={14} />
        <span>{course.title}</span>
      </nav>
      <PortalLink className="course-notices-link" href={`/notifications?source=Teacher&class=${id}`}><Bell size={16}/>Thông báo lớp</PortalLink>
      <header className="course-detail-hero">
        <div>
          <h1>{course.title}</h1>
          <div className="course-hero-meta">
            <span>
              <Layers size={16} />
              {course.sessions.length} Lesson
            </span>
            <span>
              <UserRound size={16} />
              Giáo viên: —
            </span>
            <span className="course-status">
              <span />
              Đang học
            </span>
          </div>
        </div>
      </header>
      <div className="course-detail-layout">
        <section className="student-card course-curriculum">
          <div className="course-curriculum-heading">
            <h2>Nội dung khóa học</h2>
            <span className="student-chip">
              {course.sessions.length} Lesson
            </span>
          </div>
          <p className="course-curriculum-intro">
            Chọn bài học để đọc kiến thức và thực hành bài tập.
          </p>
          <div className="course-lesson-list">
            {course.sessions.map((s) => {
              const tasks = data.tasks.filter((t) => t.sessionId === s.id);
              const locked =
                tasks.length > 0 && tasks.every((t) => t.status === "locked");
              return (
                <details
                  id={`lesson-${s.number}`}
                  className="course-lesson portal-lesson"
                  key={s.id}
                  open={s.number === 1}
                >
                  <summary className="course-lesson-toggle">
                    <span className="course-lesson-number">
                      {String(s.number).padStart(2, "0")}
                    </span>
                    <span className="course-lesson-copy">
                      <strong>{s.title}</strong>
                      <span>
                        Lesson {s.number} ·{" "}
                        {tasks.length
                          ? "Reading, Listening & Writing"
                          : "Nội dung & bài tập"}
                      </span>
                    </span>
                    <span className="course-lesson-access">
                      {locked ? (
                        <>
                          <LockKeyhole size={12} />
                          Locked
                        </>
                      ) : tasks.length ? (
                        "Đã mở"
                      ) : (
                        "Chưa có bài tập"
                      )}
                    </span>
                    <ChevronRight size={18} />
                  </summary>
                  <div className="course-lesson-parts">
                    <div>
                      <BookOpen size={17} />
                      <span>Nội dung bài học</span>
                      {s.number === 1 ? (
                        <PortalLink
                          className="portal-lesson-button"
                          href={`/courses/${course.id}/lessons/${s.id}`}
                        >
                          Vào học
                          <ChevronRight size={16} />
                        </PortalLink>
                      ) : (
                        <small>—</small>
                      )}
                    </div>
                    {tasks.length ? (
                      tasks.map((t) => (
                        <div key={t.id}>
                          <ClipboardList size={17} />
                          <span>
                            Bài tập{" "}
                            {s.number === 1 && (
                              <small>3 Part · 31 câu hỏi</small>
                            )}
                          </span>
                          {t.status === "locked" ? (
                            <span className="portal-locked">
                              <LockKeyhole size={14} />
                              Locked
                            </span>
                          ) : (
                            <PortalLink
                              className="portal-lesson-button"
                              href={`/assignments/${t.id}`}
                            >
                              {t.submitted ? "Xem bài" : "Làm bài"}
                              <ChevronRight size={16} />
                            </PortalLink>
                          )}
                        </div>
                      ))
                    ) : (
                      <div>
                        <ClipboardList size={17} />
                        <span>Bài tập</span>
                        <small>—</small>
                      </div>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
        <aside className="course-detail-aside">
          <section className="student-card course-introduction">
            <span className="student-page-symbol">
              <GraduationCap />
            </span>
            <h2>Giới thiệu khóa học</h2>
            <div lang="en">
              <p>
                {course.path === "IELTS"
                  ? `${course.title} builds the core English skills needed for your IELTS journey.`
                  : `${course.title} helps you build practical English skills and confidence.`}
              </p>
              <p>
                Strengthen your vocabulary and grammar through clear, practical
                lessons.
              </p>
            </div>
          </section>
          <section className="student-card course-class-card">
            <h2>Thông tin lớp học</h2>
            <dl>
              {[
                ["Lớp", course.name],
                ["Giáo viên", "—"],
                ["Chương trình", course.title],
                ["Số bài học", `${course.sessions.length} Lesson`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <p className="course-aside-motto">
            With ECORP,
            <br />
            <strong>be your better version.</strong>
          </p>
        </aside>
      </div>
    </div>
  );
}
