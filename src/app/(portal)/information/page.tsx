import { PortalLink } from "@/features/portal/portal-link";
import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import {
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  BookOpen,
  GraduationCap,
  CheckCircle2,
  Clock,
  LockKeyhole,
  Camera,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
import {
  avatarInitials,
  learningPathColor,
} from "@/features/portal/presentation";
export const dynamic = "force-dynamic";
export default async function InformationPage() {
  if ((await portalViewer()).teacher) redirect("/teacher/information");
  const data = await loadStudentDashboard("profile");
  const info = { phone: data.phone, classes: data.studentClasses };
  const total = data.courses.reduce((a, c) => a + c.sessions.length, 0);
  const completed = data.courses.reduce((a, c) => a + c.completedLessons, 0);
  const percent = total ? Math.round((completed / total) * 100) : 0;
  const statuses: { [key: string]: string } = {
    active: "Đang học",
    completed: "Đã học",
    on_hold: "Bảo lưu",
    withdrawn: "Đã rời lớp",
  };
  return (
    <div className="profile-page">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <UserRound />
        </span>
        <div>
          <h1>Hồ sơ học viên</h1>
          <p>Quản lý thông tin cá nhân, khóa học và hoạt động học tập.</p>
        </div>
      </div>
      <div className="profile-top-grid">
        <section className="student-card profile-identity">
          <div className="profile-person">
            <span className="profile-avatar">{avatarInitials(data.name)}</span>
            <div>
              <h2>{data.name}</h2>
              <p>
                Học viên ECORP{" "}
                <span className="student-chip">
                  {data.courses.length ? "Đang học" : "Học viên"}
                </span>
              </p>
              <p>
                <Mail size={18} />
                {data.email || "—"}
              </p>
              <p>
                <Phone size={18} />
                {info.phone || "—"}
              </p>
            </div>
          </div>
          <div className="profile-actions">
            <button disabled>
              <Camera size={18} />
              Đổi ảnh đại diện
            </button>
            <button disabled>
              <LockKeyhole size={18} />
              Đổi mật khẩu
            </button>
            <button disabled className="profile-attendance">
              <CalendarDays size={18} />
              Điểm danh
            </button>
          </div>
        </section>
        <section className="student-card profile-progress">
          <h2>
            <span className="reference-heading-icon">
              <GraduationCap />
            </span>
            Tiến độ học tập tổng quan
          </h2>
          <div className="profile-progress-body">
            <div
              className="profile-ring"
              role="progressbar"
              aria-label="Tiến độ các khóa đang học"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{
                background: `conic-gradient(#0068ec ${percent}%,#e4ecff 0)`,
              }}
            >
              <div>
                <strong>{percent}%</strong>
                <span>Hoàn thành</span>
              </div>
            </div>
            <div className="profile-metrics">
              {[
                {
                  icon: BookOpen,
                  n: data.courses.length,
                  label: "Lớp đang học",
                },
                {
                  icon: CheckCircle2,
                  n: completed,
                  label: "Lesson đã hoàn thành",
                },
                {
                  icon: Clock,
                  n: data.tasks.filter((t) => !t.submitted).length,
                  label: "Bài tập chưa nộp",
                },
              ].map(({ icon: Icon, n, label }) => (
                <div key={label}>
                  <Icon />
                  <span>
                    <strong>{n}</strong>
                    <small>{label}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <div className="profile-bottom-grid">
        <section className="student-card">
          <h2>
            <span className="reference-heading-icon">
              <UserRound />
            </span>
            Thông tin cá nhân
          </h2>
          <dl className="profile-personal">
            {[
              ["Họ và tên", data.name],
              ["Email", data.email || "—"],
              ["Số điện thoại", info.phone || "—"],
              ["Ngày sinh", "—"],
              ["Giới tính", "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="student-card profile-my-courses">
          <div className="reference-card-heading">
            <h2>
              <span className="reference-heading-icon">
                <BookOpen />
              </span>
              Khóa học của tôi
            </h2>
            <PortalLink href="/courses" aria-label="Xem tất cả khóa học">
              <ChevronRight />
            </PortalLink>
          </div>
          {info.classes.map((c) => {
            const current = data.courses.find((x) => x.name === c.name);
            const rate =
              c.status === "completed"
                ? 100
                : current?.sessions.length
                  ? Math.round(
                      (current.completedLessons / current.sessions.length) *
                        100,
                    )
                  : 0;
            return (
              <div
                key={c.id}
                className="profile-course"
                data-track={learningPathColor(c.learning_path)}
              >
                <span className="profile-course-symbol">
                  <BookOpen />
                </span>
                <div>
                  <strong>{c.name}</strong>
                  <p>
                    {c.learning_path} → {c.course}
                  </p>
                  {c.status !== "active" && c.status !== "completed" && (
                    <small>{statuses[c.status] ?? c.status}</small>
                  )}
                  {(c.status === "active" || c.status === "completed") && (
                    <div className="profile-course-progress">
                      <progress
                        max={100}
                        value={rate}
                        aria-label={`Tiến độ ${c.name}`}
                      />
                      <b>{rate}%</b>
                    </div>
                  )}
                </div>
                {current ? (
                  <PortalLink
                    href={`/courses/${current.id}`}
                    aria-label={`Vào lớp ${c.name}`}
                  >
                    <ChevronRight />
                  </PortalLink>
                ) : c.status === "completed" ? (
                  <CheckCircle2 aria-label="Đã học" />
                ) : null}
              </div>
            );
          })}
          {!info.classes.length && (
            <p className="live-empty">Chưa có lớp học.</p>
          )}
        </section>
        <section className="student-card profile-inspiration">
          <h2>
            <span className="reference-heading-icon">
              <Leaf />
            </span>
            Góc truyền cảm hứng
          </h2>
          <div className="profile-quote-hero">
            <blockquote>Every word you learn opens a new world.</blockquote>
            <p className="profile-quote-copy">
              Kiên trì mỗi ngày để chinh phục tiếng Anh và mở rộng cơ hội tương
              lai.
            </p>
            <img
              className="profile-quote-art"
              src="/images/profile-learning-illustration.svg"
              alt=""
              aria-hidden="true"
            />
          </div>
          <PortalLink href="/courses">
            <BookOpen />
            <span>
              <strong>Tiếp tục học tập</strong>
              <small>Xem các Lesson của bạn</small>
            </span>
            <ChevronRight />
          </PortalLink>
          <PortalLink href="/">
            <Clock />
            <span>
              <strong>Nhắc nhở bài tập</strong>
              <small>
                {data.tasks.filter((t) => !t.submitted).length} bài tập chưa nộp
              </small>
            </span>
            <ChevronRight />
          </PortalLink>
        </section>
      </div>
    </div>
  );
}
