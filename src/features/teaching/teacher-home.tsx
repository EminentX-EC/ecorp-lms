"use client";
import { PortalLink } from "@/features/portal/portal-link";

import { useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock3,
  Layers,
  LayoutGrid,
  List,
  TriangleAlert,
  Users,
  MapPin,
  X,
} from "lucide-react";
import type { TeacherClassSummary, TeacherWorkspace } from "./teacher-data";
import {
  learningPathColor,
  avatarInitials,
} from "@/features/portal/presentation";
import { classIssueLabel } from "./attention";
import type { NoticeItem } from "@/features/notices/feed";
import { NoticePanel } from "@/features/notices/notice-panel";
export function TeacherHome({
  classes,
  care,
  upcoming,
  assignmentView = false,
  management = false,
  notices,
}: {
  classes: TeacherClassSummary[];
  care: TeacherWorkspace["care"];
  upcoming: TeacherWorkspace["upcoming"];
  assignmentView?: boolean;
  management?: boolean;
  notices: NoticeItem[];
}) {
  const [track, setTrack] = useState("Tất cả"),
    [course, setCourse] = useState(""),
    [ended, setEnded] = useState(false),
    [listView, setListView] = useState(false),
    [attention, setAttention] = useState(false);
  const current = classes.filter((c) => !c.ended),
    closed = classes.filter((c) => c.ended);
  const activity = ended ? closed : current;
  const trackClasses = activity.filter(
    (c) => track === "Tất cả" || c.track === track,
  );
  const courses = [...new Set(trackClasses.map((c) => c.course))];
  const shown = trackClasses.filter(
    (c) => (!course || c.course === course) && (!attention || c.attention),
  );
  function chooseStatus(value: boolean) {
    setEnded(value);
    setCourse("");
    setAttention(false);
  }
  return (
    <div className={`teacher-layout ${management ? "teacher-management" : ""}`}>
      <div className="teacher-primary">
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
              <strong>Lộ trình</strong>
              {["Tất cả", "IELTS", "Giao tiếp", "TOEIC"].map((t) => (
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
            <label>
              Khóa học
              <select
                value={course}
                onChange={(e) => setCourse(e.target.value)}
              >
                <option value="">Tất cả khóa học</option>
                {courses.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="teacher-class-toolbar">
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
          <div
            className={`teacher-class-grid ${listView ? "teacher-class-grid--list" : ""}`}
          >
            {shown.map((c) => (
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
                  data-attention={Boolean(c.homeworkCount || c.absenceCount)}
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
            ))}
          </div>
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
        <NoticePanel notices={notices} />
        {!management && (
          <>
            <section className="teacher-card teacher-panel teacher-schedule">
              <h2>
                <CalendarDays size={20} />
                Lịch giảng dạy
              </h2>
              {current.slice(0, 3).map((c) => (
                <PortalLink
                  className="teacher-panel-row"
                  href={`/teacher/classes/${c.id}`}
                  key={c.id}
                  aria-label={`Lịch lớp ${c.code}`}
                >
                  <span className="teacher-icon">
                    <Clock3 size={17} />
                  </span>
                  <span className="teacher-schedule-copy">
                    <strong>
                      {c.code} - {c.course}
                    </strong>
                    <small>
                      {c.days} | {c.time}
                    </small>
                  </span>
                  <span className="portal-round-arrow" aria-hidden="true">
                    <ChevronRight size={15} />
                  </span>
                </PortalLink>
              ))}
              {!current.length && <p className="teacher-empty">—</p>}
            </section>
            <section className="teacher-card teacher-panel">
              <h2>
                <Users size={20} />
                Học viên cần chăm sóc
              </h2>
              {care.map((c) => (
                <PortalLink
                  key={c.id}
                  className="teacher-panel-row teacher-care-row"
                  href={`/teacher/classes/${c.classId}?tab=care&student=${c.id}`}
                >
                  <span className="teacher-initials">
                    {avatarInitials(c.name)}
                  </span>
                  <span>
                    <strong>{c.name}</strong>
                    <small>{c.note}</small>
                  </span>
                  <ChevronRight size={15} />
                </PortalLink>
              ))}
              {!care.length && <p className="teacher-empty">—</p>}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
