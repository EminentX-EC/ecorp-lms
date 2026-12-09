import {
  Bell,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  TriangleAlert,
  Users,
} from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { NoticePanel } from "@/features/notices/notice-panel";
import type { NoticeItem } from "@/features/notices/feed";
import { TeacherDashboardTable } from "./teacher-dashboard-table";
import type { teacherDashboardPeriods } from "./teacher-dashboard-model";
import "./teacher-dashboard.css";

const currency = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});
type Report = ReturnType<typeof teacherDashboardPeriods>;
type FollowUp = {
  classCode: string;
  href: string;
  label: string;
  icon: typeof Bell;
  priority: number;
};

export function TeacherDashboard({
  data,
  notices,
}: {
  data: Report;
  notices: NoticeItem[];
}) {
  const { current, previous, month } = data;
  const actions = current.rows
    .flatMap<FollowUp>((row) => {
      const base = `/teacher/classes/${row.id}`;
      const prior = previous.rows.find((item) => item.id === row.id);
      const feedback = row.counts.feedback || prior?.counts.feedback || 0;
      const missing = row.counts.missing || prior?.counts.missing || 0;
      const absent =
        row.counts.recurring || prior?.counts.recurring || row.counts.absent;
      const items: FollowUp[] = [];
      const classCode = row.code;
      if (feedback)
        items.push({
          classCode,
          href: `${base}?tab=attendance`,
          label: `${feedback} phản hồi không hài lòng${row.counts.feedback ? "" : " tuần trước"}`,
          icon: Bell,
          priority: 0,
        });
      if (row.needsCare[0])
        items.push({
          classCode,
          href: `${base}?tab=care&session=${row.needsCare[0]}`,
          label: `${row.needsCare.length} buổi còn thiếu chăm sóc`,
          icon: HeartHandshake,
          priority: 1,
        });
      if (missing)
        items.push({
          classCode,
          href: `${base}?tab=assignments`,
          label: `${missing} học viên thiếu bài`,
          icon: ClipboardList,
          priority: 2,
        });
      if (absent)
        items.push({
          classCode,
          href: `${base}?tab=attendance`,
          label: `${absent} học viên nghỉ`,
          icon: Users,
          priority: 3,
        });
      return items;
    })
    .sort((a, b) => a.priority - b.priority);

  return (
    <div className="teacher-dashboard-page">
      <div className="workboard-heading">
        <h1>Dashboard giáo viên</h1>
        <PortalLink className="workboard-all-classes" href="/teacher/classes">
          Lớp học <ChevronRight size={16} aria-hidden="true" />
        </PortalLink>
      </div>
      <div className="teacher-layout teacher-workboard">
        <div className="workboard-content">
          <section
            className="teacher-stats workboard-stats"
            aria-label="Chỉ số tuần này"
          >
            {[
              {
                title: "Lớp đang dạy",
                value: current.rows.length,
                icon: GraduationCap,
                tone: "blue",
              },
              {
                title: "Buổi dạy tuần này",
                value: current.scheduled,
                icon: CalendarDays,
                tone: "green",
              },
              {
                title: "Lượt chăm sóc tuần này",
                value: current.visits,
                icon: HeartHandshake,
                tone: "gold",
              },
            ].map(({ title, value, icon: Icon, tone }) => (
              <div
                className="teacher-card teacher-stat"
                key={title}
                data-stat-tone={tone}
              >
                <span className="teacher-icon portal-stat-icon">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span>
                  <small>{title}</small>
                  <strong>{value}</strong>
                </span>
              </div>
            ))}
          </section>
          <div className="workboard-reports">
            <TeacherDashboardTable {...current} />
            <TeacherDashboardTable {...previous} />
            <TeacherDashboardTable {...month} />
          </div>
        </div>
        <aside
          className="teacher-secondary workboard-aside"
          aria-label="Việc cần xử lý và thông tin giáo viên"
        >
          <section className="teacher-card teacher-panel workboard-actions">
            <h2>
              <TriangleAlert size={18} aria-hidden="true" />
              Cần xử lý
            </h2>
            {actions.length ? (
              <ul>
                {actions.map(
                  ({ classCode, href, label, icon: Icon, priority }) => (
                    <li key={classCode + priority}>
                      <PortalLink href={href}>
                        <Icon size={16} aria-hidden="true" />
                        <span>
                          <strong>{label}</strong>
                          <small>{classCode}</small>
                        </span>
                        <ChevronRight size={15} aria-hidden="true" />
                      </PortalLink>
                    </li>
                  ),
                )}
              </ul>
            ) : (
              <p className="teacher-empty">Chưa có việc cần xử lý.</p>
            )}
          </section>
          <section className="teacher-card teacher-panel workboard-month">
            <h2>
              <CalendarDays size={18} aria-hidden="true" />
              Tổng quan tháng
            </h2>
            <p>{month.label}</p>
            <dl>
              <div>
                <dt>Buổi đã dạy</dt>
                <dd>{month.taught}</dd>
              </div>
              <div>
                <dt>Lượt chăm sóc</dt>
                <dd>{month.visits}</dd>
              </div>
              <div>
                <dt>Thưởng đạt</dt>
                <dd>
                  {month.hasRewardResults ? currency.format(month.reward) : "–"}
                </dd>
              </div>
            </dl>
          </section>
          <NoticePanel notices={notices} />
        </aside>
      </div>
    </div>
  );
}
