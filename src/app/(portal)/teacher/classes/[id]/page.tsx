import { PortalLink } from "@/features/portal/portal-link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Info,
  Zap,
  Bell,
  Send,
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
import { sampleNotices } from "@/features/portal/sample-notices";
import { NoticeSource } from "@/features/portal/notice-source";
export const dynamic = "force-dynamic";
export default async function TeacherClass({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const tab = classTab(query.tab);
  const data = await loadTeacherClassTab(id, tab);
  const group = data.summaries.find((c) => c.id === id);
  if (!group) notFound();
  const sessions = data.sessions.filter((s) => s.class_id === id);
  return (
    <ClassTabs
      classId={id}
      initialTab={tab}
      initialContent={<ClassPanel data={data} classId={id} tab={tab} />}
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
              <h3>
                <Info size={18} />
                Thông tin lớp học
              </h3>
              <dl>
                {[
                  ["Tên lớp", group.code],
                  ["Khóa học", group.course],
                  ["Cơ sở", group.room],
                  ["Lịch học", `${group.days} · ${group.time}`],
                  ["Sĩ số", `${group.students} học viên`],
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
            <section className="teacher-card teacher-panel teacher-class-progress">
              <h3>
                <CalendarDays size={18} />
                Tình hình lớp
              </h3>
              <div className="teacher-progress-content">
                <div
                  className="teacher-progress-ring"
                  style={{ background: "#e4edfc" }}
                >
                  <span>—</span>
                </div>
                <div>
                  <p>Tiến độ lộ trình</p>
                  <p>
                    <strong>— / {sessions.length}</strong> buổi học
                  </p>
                </div>
              </div>
            </section>
            <section className="teacher-card teacher-panel">
              <h3>
                <Zap size={18} />
                Thao tác nhanh
              </h3>
              <div className="teacher-class-shortcuts">
                <AttendanceControl
                  classId={id}
                  sessions={sessions}
                  windows={data.attendanceWindows}
                  ended={group.ended}
                />
                <ClassTabLink tab="assignments">
                  <span>
                    <ClipboardList size={20} />
                  </span>
                  Bài tập
                </ClassTabLink>
                <button disabled>
                  <span>
                    <Send size={20} />
                  </span>
                  Thông báo
                </button>
              </div>
            </section>
            <section className="teacher-card teacher-panel teacher-class-announcements">
              <h3>
                <Bell size={18} />
                Thông báo
              </h3>
              <div className="teacher-notice-tabs">
                <button disabled>Thông báo lớp</button>
                <PortalLink href="/teacher/notifications">Thông báo ECORP</PortalLink>
              </div>
              {sampleNotices.slice(0, 2).map((n) => (
                <article className="teacher-class-notice" key={n.title}>
                  <h4>{n.title}</h4>
                  <NoticeSource source={n.source} />
                </article>
              ))}
              <button className="teacher-notice-action" disabled>
                Gửi thông báo
              </button>
            </section>
          </aside>
        </div>
      </div>
    </ClassTabs>
  );
}
