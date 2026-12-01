import { PortalLink } from "@/features/portal/portal-link";
import {
  UserRound,
  Mail,
  Phone,
  BookOpen,
  Users,
  ClipboardList,
  Camera,
  LockKeyhole,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherProfileClasses } from "@/features/teaching/teacher-profile-classes";
import { avatarInitials } from "@/features/portal/presentation";
export const dynamic = "force-dynamic";
export default async function TeacherInformation() {
  const data = await loadTeacherWorkspace();
  const current = data.summaries.filter((c) => !c.ended);
  const uniqueStudents = new Set(
    data.enrollments
      .filter(
        (e) =>
          e.status === "active" && current.some((c) => c.id === e.class_id),
      )
      .map((e) => e.student_id),
  );
  return (
    <div className="profile-page teacher-profile">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <UserRound />
        </span>
        <div>
          <h1>Hồ sơ giáo viên</h1>
          <p>Thông tin cá nhân, lớp học và hoạt động giảng dạy.</p>
        </div>
      </div>
      <div className="profile-top-grid">
        <section className="student-card profile-identity">
          <div className="profile-person">
            <span className="profile-avatar">{avatarInitials(data.name)}</span>
            <div>
              <h2>{data.name}</h2>
              <p>Giáo viên ECORP <span className="student-chip">{current.length ? "Đang giảng dạy" : "Giáo viên"}</span></p>
              <p>
                <Mail size={18} />
                {data.email || "—"}
              </p>
              <p>
                <Phone size={18} />
                {data.phone || "—"}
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
          </div>
        </section>
        <section className="student-card profile-progress">
          <h2>
            <span className="reference-heading-icon">
              <Users />
            </span>
            Tổng quan giảng dạy
          </h2>
          <div className="teacher-profile-totals">
            {[
              { icon: BookOpen, n: current.length, label: "Lớp đang dạy" },
              {
                icon: Users,
                n: uniqueStudents.size,
                label: "Học viên đang dạy",
              },
              { icon: ClipboardList, n: data.summaries.filter(c => c.ended).length, label: "Lớp đã kết thúc" },
            ].map(({ icon: Icon, n, label }) => (
              <div key={label}>
                <span className="teacher-icon">
                  <Icon size={22} />
                </span>
                <span>
                  <strong>{n}</strong>
                  <small>{label}</small>
                </span>
              </div>
            ))}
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
              ["Số điện thoại", data.phone || "—"],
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
        <TeacherProfileClasses classes={data.summaries} />
        <section className="student-card profile-inspiration">
          <h2>
            <span className="reference-heading-icon">
              <Leaf />
            </span>
            Góc truyền cảm hứng
          </h2>
          <div className="profile-quote-hero">
            <blockquote>Every word you teach opens a new world.</blockquote>
            <p className="profile-quote-copy">
              Truyền cảm hứng mỗi ngày, đồng hành cùng học viên trên hành trình
              tiếng Anh.
            </p>
            <img
              className="profile-quote-art"
              src="/images/profile-learning-illustration.svg"
              alt=""
              aria-hidden="true"
            />
          </div>
          <PortalLink href="/teacher">
            <BookOpen />
            <span>
              <strong>Xem lớp học</strong>
              <small>Các lớp đang phụ trách</small>
            </span>
            <ChevronRight />
          </PortalLink>
          <PortalLink href="/teacher?tab=assignments">
            <ClipboardList />
            <span>
              <strong>Chấm bài</strong>
              <small>{data.pending} bài đang chờ chấm</small>
            </span>
            <ChevronRight />
          </PortalLink>
        </section>
      </div>
    </div>
  );
}
