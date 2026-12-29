"use client";
import { ContentLoader } from "@/components/loading";
import { ClassReportView } from "@v2/Dashboard";
import { ClassControls } from "@/features/classes/controls";
import { ClassListTable } from "@/features/classes/list-table";
import { useQuery } from "@tanstack/react-query";
import { loadClassReport } from "@/features/classes/data";
import type { ClassOptions, ClassReport } from "@/features/classes/model";
import { PortalLink } from "@/features/portal/portal-link";

import { useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  CircleCheck,
  Clock3,
  Layers,
  LayoutGrid,
  List,
  TriangleAlert,
  Users,
  MapPin,
  X,
  Zap,
  Bell,
  ClipboardList,
} from "lucide-react";
import type { TeacherClassSummary, TeacherWorkspace } from "./teacher-data";
import {
  learningPathColor,
  avatarInitials,
} from "@/features/portal/presentation";
import { classIssueLabel } from "./attention";
import type { NoticeItem } from "@/features/notices/feed";
import { ClassNotices } from "./class-notices";
export function TeacherHome({
  classes,
  care,
  teachingDates,
  assignmentView = false,
  management = false,
  notices,
  options,
  reports,
  viewerId,
  assignmentHref,
}: {
  classes: TeacherClassSummary[];
  care: TeacherWorkspace["care"];
  teachingDates: TeacherWorkspace["teachingDates"];
  assignmentView?: boolean;
  management?: boolean;
  notices: NoticeItem[];
  options: ClassOptions | null;
  reports?: ClassReport[];
  viewerId?: string;
  assignmentHref: string;
}) {
  const [track, setTrack] = useState("Tất cả"),
    [course, setCourse] = useState(""),
    [ended, setEnded] = useState(false),
    [listView, setListView] = useState(false),
    [attention, setAttention] = useState(false),
    [branch, setBranch] = useState("");
  const careList = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = careList.current;
    if (!list || list.children.length <= 3) return;
    const rows = Array.from(list.children).slice(0, 3);
    const measure = () => {
      const height = rows[2].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top;
      list.style.maxHeight = Math.ceil(height) + "px";
    };
    measure();
    const observer = new ResizeObserver(measure);
    rows.forEach(row => observer.observe(row));
    return () => {
      observer.disconnect();
      list.style.removeProperty("max-height");
    };
  }, [care, management]);
  const history = useQuery({
    queryKey: ["summary", viewerId],
    queryFn: loadClassReport,
    enabled: !!viewerId && listView && (ended || management),
  });
  const current = classes.filter((c) => !c.ended),
    closed = classes.filter((c) => c.ended);
  const activity = ended ? closed : current;
  const trackClasses = activity.filter(
    (c) => track === "Tất cả" || c.track === track,
  );
  const courses = [...new Set(trackClasses.map((c) => c.course))];
  const shown = trackClasses.filter(
    (c) =>
      (!branch || c.room === branch) &&
      (!course || c.course === course) &&
      (!attention || c.attention),
  );
  function chooseStatus(value: boolean) {
    setEnded(value);
    setCourse("");
    setAttention(false);
  }
  return (
    <div className={`teacher-layout ${management ? "teacher-management" : ""}`}>
      <div className="teacher-primary">
        <div className="class-index-heading">
          <h1>Lớp học</h1>
          {management && options && <ClassControls options={options} />}
        </div>
        <section
          className="teacher-stats"
          aria-label={management ? "Tổng quan lớp học" : "Tổng quan giảng dạy"}
        >
          <button
            className="teacher-card teacher-stat"
            onClick={() => {
              chooseStatus(false);
              setTrack("Tất cả");
            }}
          >
            <span className="teacher-icon">
              <Layers size={19} />
            </span>
            <span>
              <small>
                {management ? "Lớp đang hoạt động" : "Lớp đang dạy"}
              </small>
              <strong>{current.length}</strong>
            </span>
          </button>
          <div className="teacher-card teacher-stat">
            <span className="teacher-icon">
              <Users size={19} />
            </span>
            <span>
              <small>Học viên đang học</small>
              <strong>{current.reduce((n, c) => n + c.students, 0)}</strong>
            </span>
          </div>
          <button
            className="teacher-card teacher-stat"
            onClick={() => {
              chooseStatus(true);
              setTrack("Tất cả");
            }}
          >
            <span className="teacher-icon">
              <CircleCheck size={19} />
            </span>
            <span>
              <small>Lớp đã kết thúc</small>
              <strong>{closed.length}</strong>
            </span>
          </button>
          <button
            className="teacher-card teacher-stat teacher-stat-attention"
            aria-pressed={attention}
            onClick={() => {
              setEnded(false);
              setTrack("Tất cả");
              setCourse("");
              setAttention(!attention);
            }}
          >
            <span className="teacher-icon">
              <TriangleAlert size={19} />
            </span>
            <span>
              <small>Lớp cần chú ý</small>
              <strong>{current.filter((c) => c.attention).length}</strong>
            </span>
          </button>
        </section>
        <section className="teacher-classes" aria-label="Lớp học">
          <div className="teacher-card teacher-filters">
            <div
              className="teacher-tracks"
              role="group"
              aria-label="Lọc lộ trình"
            >
              {["Tất cả", "Giao tiếp", "TOEIC", "IELTS"].map((t) => (
                <button
                  key={t}
                  aria-pressed={track === t}
                  onClick={() => {
                    setTrack(t);
                    setCourse("");
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            {management && (
              <label>
                Cơ sở
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                >
                  <option value="">Tất cả cơ sở</option>
                  {[...new Set(classes.map((c) => c.room))].map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
            )}
            <CoursePicker courses={courses} value={course} onChange={setCourse} />

            <div
              role="group"
              aria-label="Trạng thái lớp"
              className="teacher-status-filters"
            >
              <button aria-pressed={!ended} onClick={() => chooseStatus(false)}>
                <BookOpen size={16} />
                {management ? "Lớp đang hoạt động" : "Lớp đang dạy"} (
                {current.length})
              </button>
              <button aria-pressed={ended} onClick={() => chooseStatus(true)}>
                <CircleCheck size={16} />
                Đã kết thúc ({closed.length})
              </button>
            </div>
            <div
              role="group"
              aria-label="Cách hiển thị"
              className="teacher-view-toggle"
            >
              <button
                aria-label="Dạng lưới"
                aria-pressed={!listView}
                onClick={() => setListView(false)}
              >
                <LayoutGrid size={17} />
              </button>
              <button
                aria-label="Dạng danh sách"
                aria-pressed={listView}
                onClick={() => setListView(true)}
              >
                <List size={18} />
              </button>
            </div>
          </div>
          {attention && (
            <button
              className="teacher-filter-clear"
              onClick={() => setAttention(false)}
            >
              Đang lọc lớp cần chú ý<X size={14} />
            </button>
          )}
          {listView && !shown.length ? null : listView &&
            !management &&
            !ended ? (
            <ClassReportView ids={shown.map((c) => c.id)} />
          ) : listView && history.isError ? (
            <button onClick={() => history.refetch()}>Tải lại báo cáo</button>
          ) : listView && !reports && history.isPending ? (
            <ContentLoader label="Đang tải báo cáo" />
          ) : listView ? (
            <ClassListTable
              classes={shown}
              reports={reports ?? history.data ?? []}
              options={options}
            />
          ) : (
            <div
              className={`teacher-class-grid ${listView ? "teacher-class-grid--list" : ""}`}
            >
              {shown.map((c) => (
                <div className="class-card-shell" key={c.id}>
                  <PortalLink
                    href={`/teacher/classes/${c.id}${assignmentView ? "?tab=assignments" : ""}`}
                    className="teacher-card teacher-class"
                    data-class-track={learningPathColor(c.track)}
                    key={c.id}
                  >
                    <div className="teacher-class-pills">
                      <span className="teacher-pill" data-track={c.track}>
                        {c.track}
                      </span>
                      <span className="teacher-status" data-ended={c.ended}>
                        {c.ended
                          ? "Đã kết thúc"
                          : management
                            ? "Đang hoạt động"
                            : "Đang dạy"}
                      </span>
                    </div>
                    <h3>
                      {c.course} - {c.code}
                    </h3>
                    <div className="teacher-class-facts">
                      <div>
                        <span>
                          <MapPin size={15} />
                          {c.room}
                        </span>
                        <span>
                          <Users size={15} />
                          {c.students} học viên
                        </span>
                      </div>
                      <div>
                        <span>
                          <CalendarDays size={15} />
                          {c.days}
                        </span>
                        <span>
                          <Clock3 size={15} />
                          {c.time}
                        </span>
                      </div>
                    </div>
                    <div
                      className="teacher-class-bottom"
                      data-attention={Boolean(
                        c.homeworkCount || c.absenceCount,
                      )}
                    >
                      <span>
                        {Boolean(c.homeworkCount || c.absenceCount) && (
                          <TriangleAlert size={15} />
                        )}
                        {classIssueLabel(c.homeworkCount, c.absenceCount)}
                      </span>
                      <ChevronRight size={17} />
                    </div>
                  </PortalLink>
                  {options && options.classes.find((x) => x.id === c.id) && (
                    <ClassControls
                      options={options}
                      item={options.classes.find((x) => x.id === c.id)!}
                      ended={c.ended}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          {!shown.length && (
            <p className="teacher-card teacher-empty" role="status">
              Không có lớp phù hợp với bộ lọc.
            </p>
          )}
        </section>
      </div>
      <aside
        className="teacher-secondary"
        aria-label={management ? "Thông tin quản lý" : "Thông tin giảng dạy"}
      >
        {management && options && (
          <section className="teacher-card teacher-panel">
            <h2>
              <Zap size={20} />
              Thao tác nhanh
            </h2>
            <div className="teacher-class-shortcuts">
              <ClassControls options={options} quick />
              <PortalLink href="/teacher/notifications">
                <span>
                  <Bell size={20} />
                </span>
                Thông báo
              </PortalLink>
              <PortalLink href={assignmentHref}>
                <span>
                  <ClipboardList size={20} />
                </span>
                Bài tập
              </PortalLink>
            </div>
          </section>
        )}
        <ClassNotices notices={notices} classes={current} dates={management ? [] : teachingDates} management={management} />
        {!management && (
          <>
            <section className="teacher-card teacher-panel care-summary">
              <h2><Users size={20} />Học viên cần chăm sóc</h2>
              <div ref={careList} className="care-summary-list" tabIndex={care.length > 3 ? 0 : undefined}>
              {care.map(c => (
                <div key={c.studentId} className="teacher-panel-row teacher-care-row">
                  <span className="teacher-initials">{avatarInitials(c.name)}</span>
                  <div>
                    <strong>{c.name}</strong>
                    {c.missing > 0 && <small>Chưa hoàn thành bài: <b>{c.missing}</b></small>}
                    {c.absences > 0 && <small>Nghỉ nhiều: <b>{c.absences}</b></small>}
                    {c.low > 0 && <small>Điểm dưới 6: <b>{c.low}</b></small>}
                    <div className="care-class-links">
                      {c.rows.map(e => <PortalLink key={e.id} href={`/teacher/classes/${e.classId}?tab=care&student=${e.id}`}
                        aria-label={`Chăm sóc ${c.name} lớp ${e.code}`}>{e.code}<ChevronRight size={12}/></PortalLink>)}
                    </div>
                  </div>
                </div>
              ))}
              </div>
              {!care.length && <p className="teacher-empty">—</p>}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}

function CoursePicker({courses, value, onChange}: {
  courses: string[]; value: string; onChange: (course: string) => void;
}) {
  const [query, setQuery] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  return (
    <div className="course-picker" data-filled={!!value}>
      <button type="button" popoverTarget="class-course-options" aria-label={`Khóa học: ${value || "Tất cả"}`}
        onClick={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          const style = panel.current!.style;
          style.width = Math.max(210, rect.width) + "px";
          style.left = Math.min(rect.left, innerWidth - Math.max(210, rect.width) - 8) + "px";
          const above = innerHeight - rect.bottom < 190 && rect.top > innerHeight / 2;
          style.top = above ? "auto" : rect.bottom + 5 + "px";
          style.bottom = above ? innerHeight - rect.top + 5 + "px" : "auto";
          style.maxHeight = Math.min(285, (above ? rect.top : innerHeight - rect.bottom) - 12) + "px";
          setQuery("");
        }}>
        <span>Khóa học</span><strong>{value || "Chưa chọn"}</strong><ChevronDown size={15}/>
      </button>
      <div popover="auto" id="class-course-options" ref={panel}
        onToggle={e => { if (e.newState === "open") panel.current?.querySelector("input")?.focus(); }}>
        <input aria-label="Tìm khóa học" placeholder="Tìm khóa học" value={query} onChange={e => setQuery(e.target.value)}/>
        {["", ...courses].filter(c => !c || c.toLowerCase().includes(query.trim().toLowerCase())).map(c =>
          <button type="button" key={c} aria-pressed={c === value} onClick={() => {
            onChange(c);
            panel.current?.hidePopover();
          }}>{c || "Tất cả khóa học"}</button>)}
      </div>
    </div>
  );
}
