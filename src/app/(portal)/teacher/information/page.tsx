import { AccountAvatar } from "@/features/account/account-context";
import { AccountControls } from "@/features/account/account-controls";
import { PortalLink } from "@/features/portal/portal-link";
import {
  UserRound,
  Mail,
  Phone,
  BookOpen,
  Users,
  ClipboardList,
  Leaf,
  ChevronRight,
} from "lucide-react";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherProfileClasses } from "@/features/teaching/teacher-profile-classes";
import { teachingTotals } from "@/features/teaching/profile-totals";
export const dynamic = "force-dynamic";
export default async function TeacherInformation() {
  const data = await loadTeacherWorkspace();
  const ownClasses = data.summaries.filter((c) =>
    data.teachingClassIds.includes(c.id),
  );
  const current = ownClasses.filter((c) => !c.ended);
  const totals = teachingTotals(ownClasses, data.enrollments);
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
            <AccountAvatar className="profile-avatar" name={data.name} />
            <div>
              <h2>{data.name}</h2>
              <p>
                Giáo viên ECORP{" "}
                <span className="student-chip">
                  {current.length ? "Đang giảng dạy" : "Giáo viên"}
                </span>
              </p>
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
          <AccountControls />
        </section>
        <div
          className="teacher-profile-impact"
          aria-label="Tổng quan giảng dạy"
        >
          {[
            {
              icon: BookOpen,
              value: totals.classes,
              title: "Tổng lớp đã và đang dạy",
              kind: "classes",
              detail: `${totals.current} đang dạy · ${totals.ended} đã kết thúc`,
            },
            {
              icon: Users,
              value: totals.students,
              title: "Tổng học viên đã và đang dạy",
              kind: "students",
              detail: "Học viên đã đồng hành",
            },
          ].map(({ icon: Icon, value, title, kind, detail }) => (
            <section
              className="student-card teacher-impact-card"
              data-kind={kind}
              key={kind}
            >
              <h2>
                <span className="reference-heading-icon">
                  <Icon />
                </span>
                {title}
              </h2>
              <strong className="teacher-impact-number">
                {value.toLocaleString("vi-VN")}
              </strong>
              <p>{detail}</p>
              <Icon className="teacher-impact-watermark" aria-hidden="true" />
            </section>
          ))}
        </div>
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
        <TeacherProfileClasses classes={ownClasses} />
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
