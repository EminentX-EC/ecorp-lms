import { useState } from "react";
import {
  Bell, BookOpen, CalendarDays, ChevronRight, CircleCheck, Clock3,
  House, Layers, LayoutGrid, List, Megaphone, TriangleAlert, Users, X,
} from "lucide-react";
import { HomeBanner, type DemoRole } from "./reference-dashboard";
import { TeacherClassPage } from "./teacher-class-page";
import { NotificationsPage, type StudentNotice } from "./student-pages";
import { QualityDashboard } from "./quality-dashboard";
import "./teacher-dashboard.css";
import "./staff-theme.css";

type Track = "IELTS" | "Giao tiếp" | "TOEIC";
export type TeacherClass = {
  id: string;
  code: string;
  course: string;
  track: Track;
  students: number;
  days: string;
  time: string;
  room: string;
  ended?: boolean;
  experience?: boolean;
  teacher?: string;
  openedOn?: string;
  closedOn?: string;
};

const classDetails: Omit<TeacherClass, "code">[] = [
  { id: "G1203", course: "IELTS Foundation", track: "IELTS", students: 20, days: "T2 · T4 · T6", time: "07:30–09:00", room: "Cầu Giấy" },
  { id: "G1101", course: "IELTS Intensive", track: "IELTS", students: 20, days: "T3 · T5", time: "18:00–20:00", room: "Cầu Giấy" },
  { id: "G0312", course: "Level 0: Starter", track: "Giao tiếp", students: 18, days: "T2 · T4 · T6", time: "17:30–19:00", room: "Đống Đa" },
  { id: "G1021", course: "Level 1: Elementary", track: "Giao tiếp", students: 20, days: "T3 · T5", time: "19:30–21:00", room: "Cầu Giấy", experience: true },
  { id: "G0012", course: "TOEIC A", track: "TOEIC", students: 20, days: "T2 · T4 · T6", time: "09:30–11:00", room: "Đống Đa" },
  { id: "G0013", course: "TOEIC B", track: "TOEIC", students: 16, days: "T3 · T5", time: "20:00–21:30", room: "Cầu Giấy" },
];

const currentClasses = classDetails.map(item => ({
  ...item,
  code: item.id,
}));

const endedClasses = ["24.07", "24.06"].flatMap(batch =>
  currentClasses.map((item, index) => ({
    ...item,
    id: item.id + "-" + batch,
    code: `G${batch.slice(-2)}${String(index + 1).padStart(2, "0")}`,
    students: item.students - (index % 3),
    ended: true,
  })),
);

const branchClasses: TeacherClass[] = [
  ...currentClasses.filter(group => group.room === "Cầu Giấy").map(group => ({
    ...group, teacher: "Cô Lan Anh", openedOn: "2026-10-01",
  })),
  ...[
    ["G1210", "Cô Mai Anh", "2026-10-05"],
    ["G1112", "Thầy Minh Khôi", "2026-10-12"],
    ["G0321", "Cô Khánh Linh", "2026-11-02"],
    ["G1031", "Cô Mai Anh", "2026-11-03"],
    ["G0021", "Thầy Minh Khôi", "2026-10-19"],
    ["G0022", "Cô Khánh Linh", "2026-11-10"],
  ].map(([code, teacher, openedOn], index) => ({
    ...currentClasses[index], id: code, code, teacher, openedOn, room: "Cầu Giấy",
  })),
  ...[
    ["G0903", "Cô Mai Anh", "2026-09-01", "2026-11-12"],
    ["G0904", "Thầy Minh Khôi", "2026-09-07", "2026-11-19"],
    ["G0802", "Cô Khánh Linh", "2026-08-03", "2026-10-08"],
  ].map(([code, teacher, openedOn, closedOn], index) => ({
    ...currentClasses[index], id: code, code, teacher, openedOn, closedOn, room: "Cầu Giấy", ended: true,
  })),
];

const care = [
  { initials: "NM", name: "Nguyễn Minh Hoàng", classId: "G1203", note: "Nghỉ 4 buổi liên tiếp" },
  { initials: "TL", name: "Trần Linh Chi", classId: "G1203", note: "Nghỉ 3 buổi trong tháng" },
  { initials: "PV", name: "Phạm Văn Dũng", classId: "G1101", note: "Nghỉ 4 buổi trong tháng" },
];
const notices: StudentNotice[] = [
  { title: "Lịch khai giảng IELTS tháng 12", text: "Lịch lớp mới và các khung giờ giảng dạy đã được cập nhật để giáo viên theo dõi.", tag: "Đào tạo", time: "23/11/2026" },
  { title: "Speaking Club · Travel", text: "Buổi sinh hoạt Speaking Club chủ đề Travel tại ECORP Cầu Giấy.", tag: "Sự kiện", time: "20/11/2026" },
];
const tracks = ["Tất cả", "IELTS", "Giao tiếp", "TOEIC"] as const;
const nav = [
  { id: "teacher-home", label: "Dashboard", icon: House },
  { id: "teacher-classes", label: "Lớp học", icon: BookOpen },
  { id: "teacher-notices", label: "Thông báo", icon: Bell },
] as const;
type NavigationId = typeof nav[number]["id"];

export function TeacherDashboard({ onSwitchRole, quality = false }: { onSwitchRole: (role: DemoRole) => void; quality?: boolean }) {
  const [track, setTrack] = useState<typeof tracks[number]>("Tất cả");
  const [course, setCourse] = useState("");
  const [ended, setEnded] = useState(false);
  const [listView, setListView] = useState(false);
  const [attention, setAttention] = useState(false);
  const [activeNav, setActiveNav] = useState<NavigationId>("teacher-home");
  const [selectedClass, setSelectedClass] = useState<TeacherClass | null>(null);
  const [classBack, setClassBack] = useState<NavigationId>("teacher-classes");
  const [noticeIndex, setNoticeIndex] = useState<number | null>(null);
  const [teacher, setTeacher] = useState("");
  const showingNotices = activeNav === "teacher-notices";
  const showingReport = quality && activeNav === "teacher-home";
  const needsAttention = new Set(care.map(item => item.classId));
  const activeClasses = quality ? branchClasses.filter(item => !item.ended && (!teacher || item.teacher === teacher)) : currentClasses;
  const closedClasses = quality ? branchClasses.filter(item => item.ended && (!teacher || item.teacher === teacher)) : endedClasses;
  const teachers = [...new Set(branchClasses.flatMap(item => item.teacher ? [item.teacher] : []))];
  const activity = ended ? closedClasses : activeClasses;
  const trackClasses = activity.filter(item => track === "Tất cả" || item.track === track);
  const courses = [...new Set(trackClasses.map(item => item.course))];
  const shown = trackClasses.filter(item => (!course || item.course === course) && (!attention || needsAttention.has(item.id)));
  const totalStudents = currentClasses.reduce((sum, item) => sum + item.students, 0);

  function goTo(id: NavigationId, index: number | null = null) {
    setActiveNav(id);
    setSelectedClass(null);
    setNoticeIndex(index);
    const anchor = id === "teacher-notices" ? "teacher-home" : id;
    requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView({ block: "start" }));
  }

  function chooseStatus(isEnded: boolean) {
    setEnded(isEnded);
    setCourse("");
    setAttention(false);
  }

  function openClass(value: TeacherClass) {
    setClassBack(showingReport ? "teacher-home" : "teacher-classes");
    setSelectedClass(value);
    setActiveNav("teacher-classes");
    window.scrollTo(0, 0);
  }

  function chooseTeacher(value: string) {
    setTeacher(value);
    setCourse("");
  }

  function renderNav(mobile: boolean) {
    return nav.map(({ id, label, icon: Icon }) => (
      <button key={id} type="button"
        className={mobile ? (activeNav === id ? "selected" : "") : "demo-nav " + (activeNav === id ? "active" : "")}
        aria-label={label} aria-current={activeNav === id ? "location" : undefined} onClick={() => goTo(id)}>
        <Icon size={20} aria-hidden="true" /><span>{label}</span>
      </button>
    ));
  }

  const announcements = (
    <section className="teacher-card teacher-panel" id="teacher-notices">
      <h2><Megaphone size={20} />Thông báo từ ECORP</h2>
      {notices.map((notice, index) => <button type="button" className="teacher-panel-row" key={notice.title}
        onClick={() => goTo("teacher-notices", index)}>
        <span className="teacher-icon"><Bell size={17} /></span>
        <span><strong>{notice.title}</strong><small>{notice.tag}</small></span>
        <ChevronRight size={15} aria-hidden="true" />
      </button>)}
    </section>
  );

  return (
    <div className={"demo-root reference-demo reference-home teacher-demo" + (selectedClass || showingNotices ? " sidebar-collapsed" : "")}>
      <div className="app-shell">
        <aside className="sidebar">
          <button type="button" className="brand" onClick={() => goTo("teacher-home")}>
            <img className="reference-logo" src="/images/ecorp-logo.png" alt="ECORP" width="778" height="302" />
            <img className="compact-ecorp-logo" src="/images/ecorp-symbol.png" alt="ECORP" width="40" height="40" />
          </button>
          <nav aria-label={quality ? "Menu QLCL" : "Menu giáo viên"}>{renderNav(false)}</nav>
        </aside>
        <nav className="mobile-bottom-nav" aria-label={quality ? "Menu QLCL trên điện thoại" : "Menu giáo viên trên điện thoại"}>{renderNav(true)}</nav>
        <div className="main-shell" id="teacher-home">
          <HomeBanner teacher quality={quality} onSwitchRole={onSwitchRole} />
          {quality && <div hidden={!showingReport}>
            <QualityDashboard classes={branchClasses} care={care} teacher={teacher} teachers={teachers}
              onTeacher={chooseTeacher} onOpenClass={openClass} announcements={announcements}
              onOpenClasses={() => goTo("teacher-classes")} onOpenNotifications={() => goTo("teacher-notices")} />
          </div>}
          {showingReport ? null : showingNotices ? (
            <main><NotificationsPage key={noticeIndex ?? "all"} items={notices} audience="teacher" initialSelected={noticeIndex} /></main>
          ) : selectedClass ? (
            <TeacherClassPage key={selectedClass.id} group={selectedClass} notices={notices}
              backLabel={classBack === "teacher-home" ? "Dashboard" : "Lớp học"} onBack={() => goTo(classBack)} />
          ) : <main className={quality ? "teacher-layout quality-classes-layout" : "teacher-layout"}>
            <div className="teacher-primary">
              {!quality && <section className="teacher-stats" aria-label="Tổng quan giảng dạy">
                <button className="teacher-card teacher-stat" onClick={() => { chooseStatus(false); setTrack("Tất cả"); goTo("teacher-classes"); }}>
                  <span className="teacher-icon"><Layers size={19} /></span><span><small>Lớp đang dạy</small><strong>{currentClasses.length}</strong></span>
                </button>
                <div className="teacher-card teacher-stat">
                  <span className="teacher-icon"><Users size={19} /></span><span><small>Học viên đang học</small><strong>{totalStudents}</strong></span>
                </div>
                <button className="teacher-card teacher-stat" onClick={() => { chooseStatus(true); setTrack("Tất cả"); goTo("teacher-classes"); }}>
                  <span className="teacher-icon"><CircleCheck size={19} /></span><span><small>Lớp đã kết thúc</small><strong>{endedClasses.length}</strong></span>
                </button>
                <button className="teacher-card teacher-stat teacher-stat-attention" aria-pressed={attention}
                  onClick={() => { chooseStatus(false); setTrack("Tất cả"); setAttention(!attention); goTo("teacher-classes"); }}>
                  <span className="teacher-icon"><TriangleAlert size={19} /></span><span><small>Lớp cần chú ý</small><strong>{needsAttention.size}</strong></span>
                </button>
              </section>}

              <section id="teacher-classes" className="teacher-classes" aria-label="Lớp học">
                {quality && <h2 className="quality-section-title">Lớp học cơ sở Cầu Giấy</h2>}
                <div className="teacher-card teacher-filters">
                  <div className="teacher-tracks" role="group" aria-label="Lọc lộ trình">
                    <strong>Lộ trình</strong>
                    {tracks.map(item => <button type="button" key={item} aria-pressed={track === item}
                      onClick={() => { setTrack(item); setCourse(""); }}>{item}</button>)}
                  </div>
                  <label>Khóa học
                    <select value={course} onChange={event => setCourse(event.target.value)}>
                      <option value="">Tất cả khóa học</option>
                      {courses.map(item => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  {quality && <label>Giáo viên
                    <select value={teacher} onChange={event => chooseTeacher(event.target.value)}>
                      <option value="">Tất cả giáo viên</option>
                      {teachers.map(name => <option key={name}>{name}</option>)}
                    </select>
                  </label>}
                </div>
                <div className="teacher-class-toolbar">
                  <div role="group" aria-label="Trạng thái lớp" className="teacher-status-filters">
                    <button type="button" aria-pressed={!ended} onClick={() => chooseStatus(false)}><BookOpen size={16} />Lớp đang dạy ({activeClasses.length})</button>
                    <button type="button" aria-pressed={ended} onClick={() => chooseStatus(true)}><CircleCheck size={16} />Đã kết thúc ({closedClasses.length})</button>
                  </div>
                  <div role="group" aria-label="Cách hiển thị" className="teacher-view-toggle">
                    <button type="button" aria-label="Dạng lưới" aria-pressed={!listView} onClick={() => setListView(false)}><LayoutGrid size={17} /></button>
                    <button type="button" aria-label="Dạng danh sách" aria-pressed={listView} onClick={() => setListView(true)}><List size={18} /></button>
                  </div>
                </div>
                {attention && <button type="button" className="teacher-filter-clear" onClick={() => setAttention(false)}>Đang lọc lớp cần chú ý <X size={14} /></button>}
                <div className={"teacher-class-grid" + (listView ? " teacher-class-grid--list" : "")}>
                  {shown.map(item => {
                    const flagged = care.filter(entry => entry.classId === item.id).length;
                    return (
                      <button type="button" key={item.id} className="teacher-card teacher-class"
                        onClick={() => openClass(item)}>
                        <div className="teacher-class-pills">
                          <span className="teacher-pill" data-track={item.track}>{item.track}</span>
                          <span className="teacher-status" data-ended={!!item.ended}>{item.ended ? "Đã kết thúc" : "Đang dạy"}</span>
                        </div>
                        <h3>{item.course} - {item.code}</h3>
                        {quality && <span className="quality-class-teacher">{item.teacher}</span>}
                        <div className="teacher-class-meta">
                          <span><Users size={15} />{item.students} học viên</span>
                          <span><CalendarDays size={15} />{item.days}</span>
                          <span><Clock3 size={15} />{item.time}</span>
                        </div>
                        <div className="teacher-class-bottom" data-attention={flagged > 0}>
                          <span>{flagged ? <><TriangleAlert size={15} />{flagged} học viên nghỉ nhiều</> : item.room}</span>
                          <ChevronRight size={17} aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
                {!shown.length && <p className="teacher-card teacher-empty" role="status">Không có lớp phù hợp với bộ lọc.</p>}
              </section>
            </div>

            {!quality && <aside className="teacher-secondary" aria-label="Thông tin giảng dạy">
              {announcements}
              <section className="teacher-card teacher-panel teacher-schedule" id="teacher-schedule">
                <h2><CalendarDays size={20} />Lịch giảng dạy</h2>
                {currentClasses.slice(0, 2).map(item => <button type="button" className="teacher-panel-row" key={item.id}
                  onClick={() => openClass(item)}>
                  <span className="teacher-icon"><Clock3 size={17} /></span>
                  <span><strong>{item.course} - {item.code}</strong><small>{item.days} · {item.time}</small></span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>)}
              </section>
              <section className="teacher-card teacher-panel" id="teacher-care">
                <h2><Users size={20} />Học viên cần chăm sóc</h2>
                {care.map(item => <button type="button" className="teacher-panel-row teacher-care-row" key={item.name}
                  onClick={() => {
                    const related = currentClasses.find(group => group.id === item.classId);
                    if (related) openClass(related);
                  }}>
                  <span className="teacher-initials">{item.initials}</span>
                  <span><strong>{item.name}</strong><small>{item.note}</small></span>
                  <ChevronRight size={15} aria-hidden="true" />
                </button>)}
              </section>
            </aside>}
          </main>}
        </div>
      </div>
    </div>
  );
}
