import type { ReactNode } from "react";
import { CalendarCheck, BookOpen, GraduationCap, Play } from "lucide-react";
import type { TeacherClassData } from "./class-data";
import { percent, routeProgress } from "./overview-model";
import { OverviewFollowUp } from "./overview-follow-up";
import "./class-overview.css";
function Heading({
  icon: Icon,
  children,
}: {
  icon: typeof CalendarCheck;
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
export function ClassOverview({
  data,
  classId,
}: {
  data: TeacherClassData;
  classId: string;
}) {
  const o = data.overview;
  if (!o) return null;
  const group = data.summaries.find((c) => c.id === classId)!;
  const students = data.enrollments
    .filter((e) => e.class_id === classId)
    .map((e) => ({
      enrollmentId: e.id,
      name:
        data.students.find((p) => p.id === e.student_id)?.displayName ??
        "Học viên",
    }));
  return (
    <div className="class-overview">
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
