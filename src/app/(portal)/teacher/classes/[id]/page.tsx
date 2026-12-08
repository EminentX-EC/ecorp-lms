import "@/features/teaching/class-density.css";
import { loadClassOptions } from "@/features/classes/data";
import { ClassControls } from "@/features/classes/controls";
import { portalViewer } from "@/lib/data";
import { noticeSender, noticeHref } from "@/features/notices/sender";
import { redirect } from "next/navigation";
import { loadNoticeFeed } from "@/features/notices/data";
import { ComposeClassNotice } from "@/features/notices/compose";
import { ClassRouteProgress } from "@/features/teaching/class-overview";
import { PortalLink } from "@/features/portal/portal-link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Info,
  Zap,
  Bell,
  ChevronRight,
} from "lucide-react";
import { loadTeacherClassTab } from "@/features/teaching/class-data";
import { classTab } from "@/features/teaching/class-tab-state";
import { ClassPanel } from "@/features/teaching/class-panel";
import {
  ClassTabs,
  ClassTabContent,
  ClassTabLink,
} from "@/features/teaching/class-tabs";
import { loadClassPanel } from "@/features/teaching/class-panel-action";
import { AttendanceControl } from "@/features/teaching/attendance-control";
import { NoticeSource } from "@/features/portal/notice-source";
export const dynamic = "force-dynamic";
export default async function TeacherClass({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; student?: string; session?: string }>;
}) {
  const viewer = await portalViewer();
  const sender = noticeSender(viewer);
  if (!sender) notFound();
  const { id } = await params;
  const query = await searchParams;
  if (query.tab === "notices") redirect(`/teacher/notifications?class=${id}`);
  const map = {
    overview: "report.view",
    grades: "grades.view",
    roster: "roster.view",
    attendance: "attendance.view",
    assignments: "assignment.view",
    care: "care.view",
  };
  const allowedTabs = (Object.keys(map) as (keyof typeof map)[]).filter((t) =>
    viewer.permissions.includes(map[t]),
  );
  const wanted = classTab(query.tab);
  const tab = allowedTabs.includes(wanted) ? wanted : allowedTabs[0];
  if (!tab) notFound();
  const [data, options, feed] = await Promise.all([
    loadTeacherClassTab(id, tab),
    loadClassOptions(),
    loadNoticeFeed("teacher", id),
  ]);
  const group = data.summaries.find((c) => c.id === id);
  if (!group) notFound();
  const notices = feed.slice(0, 4);
  const sessions = data.sessions.filter((s) => s.class_id === id);
  return (
    <ClassTabs
      classId={id}
      allowedTabs={allowedTabs}
      initialTab={tab}
      initialContent={
        <ClassPanel
          data={data}
          classId={id}
          tab={tab}
          selectedCareEnrollment={query.student}
          careSessionId={query.session}
        />
      }
      loadPanel={loadClassPanel.bind(null, id)}
      attendanceUntil={
        data.attendanceWindows.find(
          (w) =>
            !w.cancelled &&
            !w.closed_at &&
            new Date(w.closes_at).getTime() > Date.now(),
        )?.closes_at
      }
    >
      <div className="teacher-class-page">
        <div className="teacher-class-layout">
          <div className="teacher-class-main">
            <nav
              className="teacher-class-breadcrumb"
              aria-label="Đường dẫn lớp học"
            >
              <PortalLink href="/teacher/classes">
                <ArrowLeft size={16} />
                Lớp học
              </PortalLink>
              <ChevronRight size={14} />
              <span aria-current="page">{group.code}</span>
            </nav>
            <ClassTabContent />
          </div>
          <aside
            className="teacher-secondary"
            aria-label="Thông tin và thông báo lớp"
          >
            <section className="teacher-card teacher-panel teacher-class-info">
              <div className="class-info-heading">
                <h3>
                  <Info size={18} />
                  Thông tin lớp học
                </h3>
                {options && options.classes.find((x) => x.id === id) && (
                  <ClassControls
                    options={options}
                    item={options.classes.find((x) => x.id === id)!}
                    ended={group.ended}
                  />
                )}
              </div>
              <dl>
                {[
                  ["Tên lớp", group.code],
                  ["Khóa học", group.course],
                  ["Cơ sở", group.room],
                  [
                    "Ngày bắt đầu",
                    data.classes
                      .find((c) => c.id === id)
                      ?.starts_on?.split("-")
                      .reverse()
                      .join("/") ?? "—",
                  ],
                  ["Lịch học", `${group.days} · ${group.time}`],
                  ["Trạng thái", group.ended ? "Đã kết thúc" : "Đang dạy"],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {label === "Trạng thái" ? (
                        <span
                          className="teacher-status"
                          data-ended={group.ended}
                        >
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
            <ClassRouteProgress data={data} />
            <section className="teacher-card teacher-panel">
              <h3>
                <Zap size={18} />
                Thao tác nhanh
              </h3>
              <div className="teacher-class-shortcuts">
                {data.permissions?.includes("attendance.manage") && (
                  <AttendanceControl
                    classId={id}
                    sessions={sessions}
                    windows={data.attendanceWindows}
                    ended={group.ended}
                  />
                )}
                {allowedTabs.includes("assignments") && (
                  <ClassTabLink tab="assignments">
                    <span>
                      <ClipboardList size={20} />
                    </span>
                    Bài tập
                  </ClassTabLink>
                )}
                {data.permissions?.includes("notice.create") && (
                  <ComposeClassNotice
                    classId={id}
                    className={group.code}
                    sender={sender}
                  />
                )}
              </div>
            </section>
            <section className="teacher-card teacher-panel teacher-class-announcements">
              <h3>
                <Bell size={18} />
                Thông báo
              </h3>

              {notices.map((n) => (
                <article
                  className="teacher-class-notice"
                  key={n.title + n.publishedAt}
                >
                  <PortalLink href={noticeHref(n, "teacher")}>
                    <h4>{n.title}</h4>
                    <NoticeSource source={n.source} />
                  </PortalLink>
                </article>
              ))}
            </section>
          </aside>
        </div>
      </div>
    </ClassTabs>
  );
}
