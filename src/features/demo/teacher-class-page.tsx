import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, BarChart3, Bell, CalendarDays, ChevronRight, ClipboardList, Info, Plus, Send, Users, Zap } from "lucide-react";
import { getHomeBannerTime } from "./home-banner-time";
import type { TeacherClass } from "./teacher-dashboard";
import "./teacher-class-page.css";

type Notice = { title: string; text: string; tag: string };
type DemoLesson = { number: number; recorded: boolean; date: string | null; vlog: boolean; assignmentScored: boolean };
const lessonNumbers = Array.from({ length: 25 }, (_, index) => index + 1);
const vlogLessons = new Set(lessonNumbers.filter(number => number % 3 === 0));
const teachingLessons = lessonNumbers.filter(number => !vlogLessons.has(number));
const demoMonth = "2026-11";

function sampleTeachingDates(group: TeacherClass) {
  const weekdays = new Set(group.days.split(" · ")
    .map(day => Number(day.slice(1)) - 1)
    .filter(day => Number.isInteger(day) && day >= 0 && day <= 6));
  if (weekdays.size === 0) return new Map<number, string>();
  const dates: string[] = [];
  const count = group.ended ? teachingLessons.length : 16;
  const cursor = new Date((group.closedOn ?? (group.ended ? "2026-10-30" : "2026-11-25")) + "T00:00:00Z");
  while (dates.length < count && (!group.openedOn || cursor.toISOString().slice(0, 10) >= group.openedOn)) {
    if (weekdays.has(cursor.getUTCDay())) dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return new Map(dates.reverse().map((date, index) => [teachingLessons[index], date]));
}

const names = [
  "Nguyễn Minh Hoàng", "Trần Linh Chi", "Phạm Văn Dũng", "Lê Hải Hà",
  "Ngô Thanh Tùng", "Vũ Quỳnh Anh", "Đỗ Đức Khánh", "Trịnh Ngọc Mai",
  "Hoàng Nam Phong", "Phạm Thu Trang", "Nguyễn Anh Tú", "Đinh Hà My",
  "Trương Quốc Anh", "Võ Minh Châu", "Bùi Bảo Ngọc", "Nguyễn Khánh Linh",
  "Phan Thùy Dương", "Lý Tuấn Kiệt", "Trần Gia Hân", "Lê Thanh Trúc",
  "Hoàng Đức Anh", "Mai Phương Thảo", "Nguyễn Thế Vinh", "Bùi Ngọc Ánh",
  "Phạm Quang Huy", "Lê Thảo Vy", "Đặng Hải Yến", "Trần Thanh Tâm",
];

const tabs = [
  { key: "grades", label: "Bảng điểm", icon: BarChart3 },
  { key: "roster", label: "Danh sách học viên", icon: Users },
  { key: "attendance", label: "Chuyên cần", icon: CalendarDays },
  { key: "assignments", label: "Bài tập", icon: ClipboardList },
] as const;
type ClassTab = typeof tabs[number]["key"];

const formatScore = (score: number | null) => score === null
  ? "—"
  : score.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function attendanceValue(lesson: DemoLesson, classId: string, index: number) {
  if (!lesson.recorded) return null;
  if (classId === "G1203" && index === 0) return lesson.number >= 19 ? 0 : 1;
  if (classId === "G1203" && index === 1) return [8, 11, 14].includes(lesson.number) ? 0 : 1;
  if (classId === "G1101" && index === 0) return [5, 8, 11, 14].includes(lesson.number) ? 0 : 1;
  return (lesson.number + index * 3) % (7 + index % 5) === 3 ? 0 : 1;
}

export function makeRows(group: TeacherClass, lessons: DemoLesson[]) {
  const nameOffset = group.id === "G1203" ? 0 : group.id === "G1101" ? 2 : 6;
  const scoredAssignments = lessons.filter(lesson => lesson.assignmentScored).length;
  return names.slice(0, group.students).map((_, index) => {
    const person = names[(index + nameOffset) % names.length];
    const attendance = lessons.map(lesson => attendanceValue(lesson, group.id, index));
    const assignmentScores = lessons.map(lesson => lesson.assignmentScored
      ? Number((lesson.number + index * 2) % (5 + index % 6) !== 3)
      : null);
    const earned = assignmentScores.reduce<number>((sum, score) => sum + (score ?? 0), 0);
    const lessonAverage = scoredAssignments > 0 ? earned / scoredAssignments * 10 : null;
    const mid = 6.5 + ((10 + index * 9) % 30) / 10;
    const final = 7 + ((10 + index * 3) % 27) / 10;
    const experience = group.experience ? 7.5 + index % 4 / 2 : null;
    const total = lessonAverage === null
      ? null
      : (lessonAverage + mid + final + (experience ?? 0)) / (experience === null ? 3 : 4);
    return { person, attendance, assignmentScores, missed: attendance.filter(value => value === 0).length, lessonAverage, mid, final, experience, total };
  });
}

export function makeDemoLessons(group: TeacherClass, confirmedDates: Record<number, string> = {}) {
  const sampleDates = sampleTeachingDates(group);
  const scoredCount = group.ended ? 25 : Math.min(15, sampleDates.size + (group.openedOn ? 0 : 3));
  return lessonNumbers.map((number): DemoLesson => ({
    number,
    recorded: sampleDates.has(number),
    date: vlogLessons.has(number) ? null : confirmedDates[number] ?? sampleDates.get(number) ?? null,
    vlog: vlogLessons.has(number),
    assignmentScored: number <= scoredCount,
  }));
}

export function TeacherClassPage({ group, notices, backLabel = "Lớp học", onBack }: {
  group: TeacherClass;
  notices: readonly Notice[];
  backLabel?: string;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<ClassTab>("grades");
  const [noticeTab, setNoticeTab] = useState<"class" | "system">("class");
  const [composing, setComposing] = useState(false);
  const [noticeFeedback, setNoticeFeedback] = useState("");
  const classContent = useRef<HTMLElement>(null);
  const noticePanel = useRef<HTMLElement>(null);
  const lessonScroll = useRef<HTMLDivElement>(null);
  const horizontalBar = useRef<HTMLDivElement>(null);
  const horizontalTrack = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState(demoMonth);
  const careKey = `ecorp-demo-class-care-${group.id}`;
  const [careLog, setCareLog] = useState<{ person: string; note: string; date: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem(careKey) ?? "[]"); }
    catch { return []; }
  });
  const attendanceKey = `ecorp-teacher-class-dates-${group.id}`;
  const [confirmedDates, setConfirmedDates] = useState<Record<number, string>>(() => {
    try {
      const saved = localStorage.getItem(attendanceKey);
      return saved ? JSON.parse(saved) ?? {} : {};
    } catch {
      return {};
    }
  });
  const [attendanceFeedback, setAttendanceFeedback] = useState("");
  const storageKey = `ecorp-teacher-class-notices-${group.id}`;
  const [classNotices, setClassNotices] = useState<Notice[]>(() => {
    const sample = { title: "Chuẩn bị cho buổi học tiếp theo", text: "Các em xem lại ghi chú buổi trước và mang tài liệu đến lớp nhé.", tag: "Lan Anh" };
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) as Notice[] : [sample];
    } catch {
      return [sample];
    }
  });
  const lessons = makeDemoLessons(group, confirmedDates);
  const recorded = lessons.filter(lesson => lesson.date !== null).length;
  const completedVlogs = lessons.filter(lesson => lesson.vlog && (group.ended || (group.openedOn ? lesson.assignmentScored : lesson.number <= 12))).length;
  const completedLessons = recorded + completedVlogs;
  const monthlyLessons = lessons.filter(lesson => lesson.date?.slice(0, 7) === month);
  const years = [...new Set([demoMonth.slice(0, 4), ...lessons.flatMap(lesson => lesson.date ? [lesson.date.slice(0, 4)] : [])])].sort();
  const readyLessons = lessons.filter(lesson => !lesson.vlog && !lesson.date);
  const classProgress = Math.round(completedLessons / lessons.length * 100);
  const rows = makeRows(group, lessons);
  const warningRows = rows.map((row, index) => ({
    ...row,
    index,
    missingHomework: row.assignmentScores.filter(score => score === 0).length,
  })).filter(row => row.missingHomework > 0 || row.missed > 1);
  const warnedNames = new Set(warningRows.map(row => row.person));
  const careCount = new Set(careLog.filter(entry => entry.date.startsWith(month)).map(entry => entry.person)).size;
  const isTableTab = tab === "grades" || tab === "roster" || tab === "attendance";
  const scoreColumns = [
    { label: "Homework", field: "lessonAverage" },
    ...(group.experience ? [{ label: "TB Experience", field: "experience" } as const] : []),
    { label: "Mid", field: "mid" },
    { label: "Final", field: "final" },
    { label: "Tổng kết", field: "total" },
  ] as const;

  useEffect(() => {
    const lessons = lessonScroll.current;
    const bar = horizontalBar.current;
    const track = horizontalTrack.current;
    if (!lessons || !bar || !track) return;

    const resize = () => {
      const left = lessons.getBoundingClientRect().left - bar.getBoundingClientRect().left;
      bar.style.paddingLeft = `${left}px`;
      track.style.width = `${lessons.clientWidth}px`;
      track.style.setProperty("--lesson-scroll-width", `${lessons.scrollWidth}px`);
      track.scrollLeft = lessons.scrollLeft;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(lessons);
    const table = lessons.querySelector("table");
    if (table) observer.observe(table);
    resize();
    return () => observer.disconnect();
  }, [tab]);

  function showClassTab(next: ClassTab) {
    setTab(next);
    classContent.current?.scrollIntoView({ block: "nearest" });
    classContent.current?.focus({ preventScroll: true });
  }

  function openWarning(index: number) {
    showClassTab("grades");
    requestAnimationFrame(() => {
      const row = document.getElementById(`teacher-grade-student-${index}`);
      row?.scrollIntoView({ block: "nearest" });
      row?.focus({ preventScroll: true });
    });
  }

  function addCare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const person = String(data.get("person") ?? "");
    const note = String(data.get("note") ?? "").trim();
    if (!rows.some(row => row.person === person) || !note) return;
    const date = getHomeBannerTime(new Date()).dateTime;
    const next = [...careLog, { person, note, date }];
    try { localStorage.setItem(careKey, JSON.stringify(next)); } catch {}
    setCareLog(next);
    setMonth(date.slice(0, 7));
    event.currentTarget.reset();
  }

  function confirmLessonDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = Number(new FormData(event.currentTarget).get("lesson"));
    if (!readyLessons.some(lesson => lesson.number === number)) return;
    const date = getHomeBannerTime(new Date()).dateTime;
    const updated = { ...confirmedDates, [number]: date };
    setConfirmedDates(updated);
    setMonth(date.slice(0, 7));
    try {
      localStorage.setItem(attendanceKey, JSON.stringify(updated));
      setAttendanceFeedback(`Đã xác nhận L${number} và lưu ngày dạy trên thiết bị này.`);
    } catch {
      setAttendanceFeedback(`Đã xác nhận L${number} trong lượt xem này.`);
    }
  }

  function startNotice() {
    setNoticeTab("class");
    setComposing(true);
    setNoticeFeedback("");
    noticePanel.current?.scrollIntoView({ block: "nearest" });
    requestAnimationFrame(() => noticePanel.current?.querySelector("input")?.focus());
  }

  function addNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get("title") ?? "").trim();
    const text = String(fields.get("text") ?? "").trim();
    if (!title || !text) return;
    const updated = [{ title, text, tag: "Lan Anh" }, ...classNotices];
    setClassNotices(updated);
    setComposing(false);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setNoticeFeedback("Đã lưu thông báo mẫu trên thiết bị này.");
    } catch {
      setNoticeFeedback("Thông báo mẫu chỉ hiển thị trong lượt xem này.");
    }
  }

  return (
    <main className="teacher-class-page">
      <div className="teacher-class-layout">
        <div className="teacher-class-main">
          <nav className="teacher-class-breadcrumb" aria-label="Đường dẫn lớp học">
            <button type="button" onClick={onBack}><ArrowLeft size={16} /> {backLabel}</button>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{group.code}</span>
          </nav>
          <div className="teacher-card teacher-class-tabs" role="group" aria-label="Nội dung lớp">
            {tabs.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
                <Icon size={17} aria-hidden="true" />{label}
              </button>
            ))}
          </div>

          <section className="teacher-card teacher-gradebook" ref={classContent} tabIndex={-1}>
            <div className="teacher-gradebook-heading">
              <h3>{tabs.find(item => item.key === tab)?.label}{tab === "grades" ? " lớp" : ""}</h3>
              {tab === "grades" && <span>Điểm bài tập · thang 1.0</span>}
            </div>
            {tab === "attendance" && !group.ended && <>
              {readyLessons.length > 0 && <form className="teacher-lesson-confirm" onSubmit={confirmLessonDate}>
                <label>Buổi học
                  <select name="lesson" key={readyLessons[0].number} defaultValue={readyLessons[0].number}>
                    {readyLessons.map(lesson => <option key={lesson.number} value={lesson.number}>L{lesson.number}</option>)}
                  </select>
                </label>
                <button type="submit">Xác nhận đã dạy</button>
              </form>}
              {attendanceFeedback && <p className="teacher-lesson-feedback" role="status">{attendanceFeedback}</p>}
            </>}
            {isTableTab ? <>
              <div className="teacher-grade-viewport" role="region" aria-label="Cuộn dọc danh sách học viên" tabIndex={0}>
                <div className="teacher-grade-grid" data-view={tab}>
                  <table className="teacher-grade-names" aria-label="Học viên và số buổi nghỉ">
                    <thead><tr><th scope="col">Học viên</th><th scope="col">Số buổi nghỉ</th></tr></thead>
                    <tbody>{rows.map((row, index) => (
                      <tr key={row.person} id={`teacher-grade-student-${index}`} tabIndex={-1} data-alert={tab !== "roster" && warnedNames.has(row.person)}>
                        <th scope="row" title={row.person}>{row.person}</th>
                        <td data-alert-cell={tab !== "roster" && row.missed > 1}>{row.missed} / {recorded}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                  {tab !== "roster" && (
                    <div className="teacher-grade-scroll" ref={lessonScroll}
                      onScroll={event => { if (horizontalTrack.current) horizontalTrack.current.scrollLeft = event.currentTarget.scrollLeft; }}>
                      <table aria-label={tab === "grades" ? "Điểm bài tập theo Lesson" : "Điểm danh theo Lesson"}>
                        <thead>
                          <tr>{lessons.map(lesson => <th scope="col" key={lesson.number}>
                            <span className="teacher-grade-lesson-label">L{lesson.number}</span>
                            <span className="teacher-grade-lesson-date">
                              {lesson.vlog ? "Vlog" : lesson.date ? (
                                <time dateTime={lesson.date} title={lesson.date.split("-").reverse().join("/")}>
                                  {lesson.date.slice(5).split("-").reverse().join("/")}
                                </time>
                              ) : "—"}
                            </span>
                          </th>)}</tr>
                        </thead>
                        <tbody>{rows.map(row => (
                          <tr key={row.person} aria-label={row.person} data-alert={warnedNames.has(row.person)}>
                            {(tab === "grades" ? row.assignmentScores : row.attendance).map((value, index) => (
                              <td key={lessons[index].number} data-alert-cell={value === 0}>
                                {value === null ? "—" : tab === "grades" ? value.toFixed(1) : value}
                              </td>
                            ))}
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>
                  )}
                  {tab === "grades" && (
                    <table className="teacher-grade-totals" aria-label="Điểm tổng hợp">
                      <thead><tr>{scoreColumns.map(column => <th scope="col" key={column.field} data-grade={column.field}>{column.label}</th>)}</tr></thead>
                      <tbody>{rows.map(row => (
                        <tr key={row.person} aria-label={row.person} data-alert={warnedNames.has(row.person)}>
                          {scoreColumns.map(column => <td key={column.field} data-grade={column.field}>
                            {column.field === "total" ? <span className="grade-total-pill">{formatScore(row.total)}</span> : formatScore(row[column.field])}
                          </td>)}
                        </tr>
                      ))}</tbody>
                    </table>
                  )}
                </div>
              </div>
              {tab !== "roster" && <div className="teacher-grade-bar" ref={horizontalBar}>
                <div className="teacher-grade-track" ref={horizontalTrack} role="region" tabIndex={0}
                  aria-label="Cuộn ngang các cột L1 đến L25"
                  onScroll={event => { if (lessonScroll.current) lessonScroll.current.scrollLeft = event.currentTarget.scrollLeft; }}>
                  <div aria-hidden="true" />
                </div>
              </div>}
            </> : <ul className="teacher-class-items">
              {lessons.map(lesson => (
                <li key={lesson.number}>
                  <strong>Lesson {lesson.number} · Bài tập</strong>
                  <span>{lesson.assignmentScored ? "Đã có điểm" : "Chưa có điểm"}</span>
                </li>
              ))}
            </ul>}
            {tab === "grades" && <details className="teacher-mobile-totals">
              <summary>Điểm tổng hợp</summary>
              {rows.map(row => (
                <div className="teacher-mobile-score" key={row.person}>
                  <strong>{row.person}</strong>
                  <dl>{scoreColumns.map(column => (
                    <div key={column.field} data-grade={column.field}>
                      <dt>{column.label}</dt>
                      <dd>{column.field === "total" ? <span className="grade-total-pill">{formatScore(row.total)}</span> : formatScore(row[column.field])}</dd>
                    </div>
                  ))}</dl>
                </div>
              ))}
            </details>}
          </section>
        </div>

        <aside className="teacher-secondary" aria-label="Thông tin và thông báo lớp">
          <section className="teacher-card teacher-panel teacher-class-info">
            <h3><Info size={18} />Thông tin lớp học</h3>
            <dl>
              <div><dt>Tên lớp</dt><dd><span className="teacher-class-name">{group.code}</span></dd></div>
              <div><dt>Khóa học</dt><dd>{group.course}</dd></div>
              {group.teacher && <div><dt>Giáo viên</dt><dd>{group.teacher}</dd></div>}
              <div><dt>Cơ sở</dt><dd>{group.room}</dd></div>
              <div><dt>Lịch học</dt><dd>{group.days} · {group.time}</dd></div>
              <div><dt>Sĩ số</dt><dd>{group.students} học viên</dd></div>
              <div><dt>Trạng thái</dt><dd><span className="teacher-status" data-ended={!!group.ended}>{group.ended ? "Đã kết thúc" : "Đang dạy"}</span></dd></div>
            </dl>
          </section>
          <section className="teacher-card teacher-panel teacher-class-progress">
            <h3><CalendarDays size={18} />Tình hình lớp</h3>
            <div className="teacher-progress-content">
              <div className="teacher-progress-ring" style={{ background: `conic-gradient(#0c4fb3 ${classProgress}%, #dde9fa 0)` }}
                role="progressbar" aria-label="Tiến độ lộ trình học" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={completedLessons}>
                <span>{classProgress}%</span>
              </div>
              <div>
                <p>Tiến độ lộ trình</p>
                <p><strong>{completedLessons} / {lessons.length}</strong> buổi học</p>
                <p>{recorded} buổi dạy · {completedVlogs} Vlog</p>
              </div>
            </div>
          </section>
          <section className="teacher-card teacher-panel teacher-monthly-lessons">
            <h3><CalendarDays size={18} />Số buổi dạy theo tháng</h3>
            <div>
              <label><span className="sr-only">Tháng thống kê</span>
                <select value={month} onChange={event => setMonth(event.target.value)}>
                  {years.flatMap(year => Array.from({ length: 12 }, (_, index) => {
                    const number = String(index + 1).padStart(2, "0");
                    return <option key={`${year}-${number}`} value={`${year}-${number}`}>Tháng {number}/{year}</option>;
                  }))}
                </select>
              </label>
              <p aria-live="polite"><strong>{monthlyLessons.length}</strong> buổi</p>
            </div>
            <details className="teacher-monthly-dates">
              <summary>Xem ngày dạy</summary>
              {monthlyLessons.length ? <ul>{monthlyLessons.map(lesson => (
                <li key={lesson.number}>L{lesson.number} · {lesson.date?.split("-").reverse().join("/")}</li>
              ))}</ul> : <p>Tháng này chưa có ngày dạy.</p>}
            </details>
          </section>
          {warningRows.length > 0 && <section className="teacher-card teacher-panel">
            <h3><Info size={18} />Học viên cần chú ý</h3>
            <div className="teacher-caution-list">{warningRows.map(row => (
              <button type="button" className="teacher-panel-row" key={row.person} onClick={() => openWarning(row.index)}>
                <span className="teacher-icon"><Info size={15} /></span>
                <span><strong>{row.person}</strong><small>{[
                  row.missingHomework ? `Thiếu ${row.missingHomework} bài` : "",
                  row.missed > 1 ? `Nghỉ ${row.missed} buổi` : "",
                ].filter(Boolean).join(" · ")}</small></span>
                <ChevronRight size={16} />
              </button>
            ))}</div>
          </section>}
          <section className="teacher-card teacher-panel">
            <h3><Users size={18} />Chăm sóc học viên</h3>
            <p><strong>{careCount}</strong> học viên đã được chăm sóc trong tháng đã chọn</p>
            <details className="teacher-care-log">
              <summary>Ghi kết quả chăm sóc</summary>
              <form onSubmit={addCare}>
                <label>Học viên <select name="person" required defaultValue=""><option value="" disabled>Chọn học viên</option>{rows.map(row => <option key={row.person}>{row.person}</option>)}</select></label>
                <label>Kết quả <textarea name="note" required maxLength={500} rows={3} /></label>
                <button type="submit">Lưu kết quả</button>
              </form>
              <ul className="teacher-care-list">{careLog.filter(entry => entry.date.startsWith(month)).map((entry, index) => (
                <li key={index}><strong>{entry.person}</strong> · {entry.note}</li>
              ))}</ul>
            </details>
          </section>
          <section className="teacher-card teacher-panel">
            <h3><Zap size={18} />Thao tác nhanh</h3>
            <div className="teacher-class-shortcuts">
              <button type="button" onClick={() => showClassTab("attendance")}><span><CalendarDays size={20} /></span>Điểm danh</button>
              <button type="button" onClick={() => showClassTab("assignments")}><span><ClipboardList size={20} /></span>Bài tập</button>
              <button type="button" onClick={startNotice}><span><Send size={20} /></span>Thông báo</button>
            </div>
          </section>
          <section className="teacher-card teacher-panel teacher-class-announcements" ref={noticePanel}>
            <h3><Bell size={18} />Thông báo</h3>
            <div className="teacher-notice-tabs" role="group" aria-label="Nguồn thông báo">
              <button type="button" aria-pressed={noticeTab === "class"} onClick={() => setNoticeTab("class")}>Thông báo lớp</button>
              <button type="button" aria-pressed={noticeTab === "system"} onClick={() => setNoticeTab("system")}>Thông báo ECORP</button>
            </div>
            {(noticeTab === "class" ? classNotices : notices).map((notice, index) => (
              <article className="teacher-class-notice" key={`${notice.title}-${index}`}>
                <h4>{notice.title}</h4>
                <p>{notice.text}</p>
                <small>{notice.tag}</small>
              </article>
            ))}
            {noticeTab === "class" && <>
              {composing ? <form className="teacher-class-notice-form" onSubmit={addNotice}>
                <label>Tiêu đề<input name="title" maxLength={100} required /></label>
                <label>Nội dung<textarea name="text" maxLength={1000} rows={3} required /></label>
                <div>
                  <button type="submit" className="teacher-notice-action">Lưu thông báo mẫu</button>
                  <button type="button" onClick={() => setComposing(false)}>Hủy</button>
                </div>
              </form> : <button type="button" className="teacher-notice-action" onClick={startNotice}>
                <Plus size={15} />Đăng thông báo
              </button>}
              {noticeFeedback && <p className="teacher-notice-feedback" role="status">{noticeFeedback}</p>}
            </>}
          </section>
        </aside>
      </div>
    </main>
  );
}
