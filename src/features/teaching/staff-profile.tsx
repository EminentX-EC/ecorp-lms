import { portalViewer } from "@/lib/data";
import { profileRole } from "@/features/account/profile-role";
import {
  ProfileIdentity,
  ProfilePersonal,
} from "@/features/account/profile-sections";
import { PortalLink } from "@/features/portal/portal-link";
import {
  UserRound,
  BookOpen,
  Users,
  ClipboardList,
  Leaf,
  Bell,
  ChevronRight,
} from "lucide-react";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherProfileClasses } from "@/features/teaching/teacher-profile-classes";
import { teachingTotals } from "@/features/teaching/profile-totals";
export async function StaffProfile() {
  const viewer = await portalViewer();
  const role = profileRole(viewer);
  const management = viewer.isAdmin || viewer.managedBranchIds.length > 0;
  const data = await loadTeacherWorkspace("profile");
  const ownClasses = data.summaries.filter((c) =>
    data.teachingClassIds.includes(c.id),
  );
  const scopedClasses = management ? data.summaries : ownClasses;
  const current = scopedClasses.filter((c) => !c.ended);
  const totals = teachingTotals(
    management ? current : ownClasses,
    management
      ? data.enrollments.filter((e) => e.status === "active")
      : data.enrollments,
  );
  const name = management ? viewer.profile.full_name : data.name;
  return (
    <div className="profile-page teacher-profile">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <UserRound />
        </span>
        <div>
          <h1>{management ? `Hồ sơ ${role}` : "Hồ sơ giáo viên"}</h1>
          <p>
            {management
              ? "Thông tin cá nhân và hoạt động quản lý học viên."
              : "Thông tin cá nhân, lớp học và hoạt động giảng dạy."}
          </p>
        </div>
      </div>
      <div className="profile-top-grid">
        <ProfileIdentity
          name={name}
          email={data.email}
          phone={data.phone}
          role={role}
          status={!management && current.length ? "Đang giảng dạy" : undefined}
        />
        <div
          className="teacher-profile-impact"
          aria-label={management ? "Tổng quan quản lý" : "Tổng quan giảng dạy"}
        >
          {[
            {
              icon: BookOpen,
              value: totals.classes,
              title: management ? "Lớp đang chạy" : "Tổng lớp dạy",
              kind: "classes",
              detail: management
                ? "Trong phạm vi quản lý"
                : `${totals.current} đang dạy · ${totals.ended} đã kết thúc`,
            },
            {
              icon: Users,
              value: totals.students,
              title: management ? "Học viên đang học" : "Tổng học viên",
              kind: "students",
              detail: management
                ? "Học viên của các lớp đang chạy"
                : "Học viên đã và đang đồng hành",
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
        <ProfilePersonal
          name={name}
          email={data.email}
          phone={data.phone}
          role={role}
          gender={viewer.profile.gender}
        />
        <TeacherProfileClasses
          classes={scopedClasses}
          management={management}
        />
        <section className="student-card profile-inspiration">
          <h2>
            <span className="reference-heading-icon">
              <Leaf />
            </span>
            Góc truyền cảm hứng
          </h2>
          <div className="profile-quote-hero">
            <blockquote>
              {management
                ? "Together, we help every learner grow."
                : "Every word you teach opens a new world."}
            </blockquote>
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
          <PortalLink href="/teacher/classes">
            <BookOpen />
            <span>
              <strong>Xem lớp học</strong>
              <small>Các lớp đang phụ trách</small>
            </span>
            <ChevronRight />
          </PortalLink>
          <PortalLink
            href={
              management ? "/teacher/notifications" : "/teacher/classes?tab=assignments"
            }
          >
            {management ? <Bell /> : <ClipboardList />}
            <span>
              <strong>{management ? "Thông báo" : "Bài tập"}</strong>
              <small>
                {management
                  ? "Thông tin từ ECORP và QLCL"
                  : "Xem bài tập theo lớp"}
              </small>
            </span>
            <ChevronRight />
          </PortalLink>
        </section>
      </div>
    </div>
  );
}
