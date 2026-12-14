import type { CSSProperties, ReactNode } from "react";
import { teacherDisplayName } from "@/features/portal/presentation";
import {
  Users,
  UserRoundCheck,
  UserRoundMinus,
  TriangleAlert,
  CalendarCheck,
  ClipboardList,
  HeartHandshake,
  MessageSquare,
  ArrowRight,
  Clock3,
  BookOpen,
  GraduationCap,
  Play,
} from "lucide-react";
import type { TeacherClassData } from "./class-data";
import { ClassTabLink } from "./class-tabs";
import { percent, routeProgress } from "./overview-model";
import { OverviewFollowUp } from "./overview-follow-up";
import "./class-overview.css";
function Heading({
  icon: Icon,
  children,
}: {
  icon: typeof Users;
  children: ReactNode;
}) {
  return (
    <h3>
      <span className="overview-heading-icon">
        <Icon size={20} />
      </span>
      {children}
    </h3>
  );
}
function Ring({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="overview-ring-block">
      <div
        className="overview-ring"
        role="img"
        aria-label={`${label}: ${value === null ? "Chưa có dữ liệu" : value + "%"}`}
        style={{ "--overview-progress": `${value ?? 0}%` } as CSSProperties}
      >
        <strong>{value === null ? "—" : `${value}%`}</strong>
      </div>
      <span>{label}</span>
    </div>
  );
}
function LinkArrow({
  tab,
  children,
}: {
  tab: "attendance" | "assignments" | "care";
  children: ReactNode;
}) {
  return (
    <div className="overview-card-link">
      <ClassTabLink tab={tab}>
        {children}
        <span className="overview-arrow">
          <ArrowRight size={15} />
        </span>
      </ClassTabLink>
    </div>
  );
}
export function ClassOverview({
  data,
  classId,
}: {
  data: TeacherClassData;
  classId: string;
}) {
  const o = data.overview;
  if (!o) return null;
  const s = o.students,
    att = o.attendance,
    hw = o.homework,
    care = o.care,
    group = data.summaries.find((c) => c.id === classId)!;
  const inactive = s.enrolled - s.active;
  const students = data.enrollments
    .filter((e) => e.class_id === classId)
    .map((e) => ({
      enrollmentId: e.id,
      name:
        data.students.find((p) => p.id === e.student_id)?.full_name ??
        "Học viên",
    }));
  return (
    <div className="class-overview">
      <h2 className="course-summary-title">Tổng quan toàn khóa</h2>
      <section
        className="teacher-card overview-enrollment"
        aria-label="Biến động học viên"
      >
        <Heading icon={Users}>Biến động học viên</Heading>
        <div className="overview-enrollment-stat">
          <Users />
          <div>
            <span>Tổng ghi danh</span>
            <strong>{s.enrolled}</strong>
          </div>
        </div>
        <div className="overview-enrollment-stat">
          <UserRoundCheck />
          <div>
            <span>Đang học</span>
            <strong>{s.active}</strong>
          </div>
        </div>
        <div
          className="overview-enrollment-change"
          data-warning={inactive > 0}
          title={`Bảo lưu ${s.onHold} · Đã rời lớp ${s.withdrawn} · Đã học ${s.completed}`}
        >
          <UserRoundMinus size={19} />
          <span>
            {inactive > 0 ? `${inactive} không còn đang học` : "Sĩ số ổn định"}
          </span>
        </div>
        <div className="overview-enrollment-stat overview-warning">
          <TriangleAlert />
          <div>
            <span>Cần chú ý</span>
            <strong>{s.attention}</strong>
          </div>
        </div>
        {inactive > 0 && (
          <p className="overview-enrollment-detail">
            Bảo lưu <b>{s.onHold}</b>
            <i />
            Đã rời lớp <b>{s.withdrawn}</b>
            <i />
            Đã học <b>{s.completed}</b>
          </p>
        )}
      </section>
      <div className="overview-grid">
        <section
          className="teacher-card overview-card"
          aria-label="Tổng quan chuyên cần"
        >
          <Heading icon={CalendarCheck}>Chuyên cần</Heading>
          <div className="overview-attendance-body">
            <Ring
              value={percent(att.present, att.present + att.absent)}
              label="Tỷ lệ tham gia"
            />
            <div className="overview-count-list">
              <div>
                <Users size={18} />
                <strong>{att.absent}</strong>
                <span>lượt nghỉ</span>
              </div>
              <div>
                <Users size={18} />
                <strong>{att.frequentAbsentees}</strong>
                <span>học viên nghỉ từ 2 buổi</span>
              </div>
            </div>
          </div>
          <LinkArrow tab="attendance">Xem chuyên cần</LinkArrow>
        </section>
        <section
          className="teacher-card overview-card"
          aria-label="Tổng quan bài tập"
        >
          <Heading icon={ClipboardList}>Bài tập</Heading>
          <div className="overview-homework-top">
            <Ring
              value={percent(hw.completed, hw.total - hw.locked)}
              label="Hoàn thành"
            />
            <p>
              <strong>
                {hw.completed}/{hw.total - hw.locked}
              </strong>{" "}
              lượt bài đã mở hoàn thành
            </p>
          </div>
          <div className="overview-homework-counts">
            <div className="overview-missing">
              <ClipboardList size={19} />
              <div>
                <strong>{hw.missing}</strong>
                <span>Thiếu bài tập</span>
                <small>
                  {hw.notSubmitted} chưa làm · {hw.notPassed} chưa đạt
                </small>
              </div>
            </div>
            <div>
              <Clock3 size={19} />
              <div>
                <strong>{hw.pending}</strong>
                <span>Chờ chấm</span>
              </div>
            </div>
          </div>
          <LinkArrow tab="assignments">Xem bài tập</LinkArrow>
        </section>
        <section
          className="teacher-card overview-card"
          aria-label="Tổng quan chăm sóc"
        >
          <Heading icon={HeartHandshake}>Chăm sóc học viên</Heading>
          <div className="overview-care-top">
            <div className="overview-large-count">
              <strong>{care.visits}</strong>
              <span>Lượt chăm sóc</span>
            </div>
            <div className="overview-care-coverage">
              <p>
                <strong>
                  {care.coveredActive}/{s.active}
                </strong>{" "}
                học viên đang học đã được chăm sóc
              </p>
              <div className="overview-author-badges">
                {care.authors.slice(0, 2).map((author, i) => (
                  <span key={i} title={author.name}>
                    {teacherDisplayName(author.name, null)}
                    <b>{author.visits}</b>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <p
            className="overview-care-warning"
            data-warning={care.dissatisfied > 0}
          >
            <TriangleAlert size={15} />
            <span>
              <strong>{care.dissatisfied}</strong> phiếu có phản hồi không hài
              lòng
            </span>
          </p>
          <LinkArrow tab="care">Xem lịch sử chăm sóc</LinkArrow>
        </section>
        <section
          className="teacher-card overview-card"
          aria-label="Tổng quan phản hồi"
        >
          <Heading icon={MessageSquare}>Phản hồi buổi học</Heading>
          <p className="overview-caption">Lượt phản hồi không hài lòng</p>
          <div className="overview-feedback-counts">
            <div className="overview-feedback-teacher">
              <span>
                <Users size={17} />
                Về giáo viên
              </span>
              <strong>{o.feedback.teacher}</strong>
            </div>
            <div>
              <span>
                <GraduationCap size={17} />
                Về ECORP
              </span>
              <strong>{o.feedback.ecorp}</strong>
            </div>
          </div>
          <LinkArrow tab="attendance">Xem chi tiết tại Chuyên cần</LinkArrow>
        </section>
      </div>
      <OverviewFollowUp
        records={o.followUp}
        classId={classId}
        className={group.code}
        students={students}
      />
    </div>
  );
}
export function ClassRouteProgress({ data }: { data: TeacherClassData }) {
  const r = routeProgress(data.sessions, data.attendanceWindows);
  return (
    <section className="teacher-card teacher-panel overview-route">
      <Heading icon={CalendarCheck}>Lộ trình &amp; số buổi</Heading>
      <strong className="overview-route-total">
        {r.total} <span>buổi lộ trình</span>
      </strong>
      <div className="overview-route-pills">
        <span>
          <GraduationCap size={17} />
          <b>{r.teaching}</b> buổi dạy
        </span>
        <span>
          <Play size={16} />
          <b>{r.vlogs}</b> Vlog
        </span>
      </div>
      <div
        className="overview-route-bar"
        role="img"
        aria-label={`Buổi dạy đã ghi nhận ${r.taught}/${r.teaching}`}
      >
        <span style={{ width: `${percent(r.taught, r.teaching) ?? 0}%` }} />
      </div>
      <p className="overview-route-caption">
        Buổi dạy có phiên điểm danh đã kết thúc
      </p>
      <dl>
        <div>
          <dt>
            <BookOpen size={16} />
            Đã ghi nhận
          </dt>
          <dd>
            <strong>
              {r.taught}/{r.teaching}
            </strong>{" "}
            buổi dạy
          </dd>
        </div>
        <div>
          <dt>
            <Play size={16} />
            Vlog hoàn thành
          </dt>
          <dd title="Chưa có dữ liệu xác nhận hoàn thành Vlog">
            —/{r.vlogs} buổi
          </dd>
        </div>
      </dl>
    </section>
  );
}
