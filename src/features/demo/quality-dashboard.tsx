import { useState, type ReactNode } from "react";
import { ArrowDownUp, Bell, BookOpen, CalendarDays, ChevronRight, CircleCheck, ClipboardList, Layers, Target, TriangleAlert, Users, Zap } from "lucide-react";
import { makeDemoLessons, makeRows } from "./teacher-class-page";
import type { TeacherClass } from "./teacher-dashboard";
import "./quality-dashboard.css";

type ClassStatus = "active" | "new" | "closed";
type ReportMetric = "absent" | "missing";
const metricKeys = ["absent", "missing"] as const;
type CareItem = { name: string; classId: string; note: string };

const monthOptions = [
  ["2026-11", "Tháng 11/2026"], ["2026-10", "Tháng 10/2026"],
];
const statusLabels: Record<ClassStatus, string> = {
  active: "Đang học", new: "Mới khai giảng", closed: "Kết thúc trong tháng",
};
const metricLabels = { absent: "Học viên từng nghỉ", missing: "Học viên thiếu bài" };
const reportViews = {
  overview: "Tổng quan",
  classInfo: "Thông tin lớp",
  attendance: "Chuyên cần & bài tập",
  care: "Chăm sóc & QLCL",
  results: "Kết quả kiểm tra",
  branch: "Quỹ lớp & mục khác",
} as const;
type ReportView = keyof typeof reportViews;

type QualityOperations = {
  careContacts: number; lowRatings?: number; quality: number; studentCare: number; assistant: number;
  unfilled: number; pendingAttendance: number; unsatisfiedCenter: number; unsatisfiedTeacher: number;
  resolved: number; noted: number; fund?: number; spent?: number; bachKhoaLessons?: number; belowTarget?: number;
};
const operationSamples: Record<string, QualityOperations> = {
  "2026-11/G1203": { careContacts: 5, quality: 2, studentCare: 1, assistant: 2, unfilled: 1, pendingAttendance: 1, unsatisfiedCenter: 0, unsatisfiedTeacher: 1, resolved: 1, noted: 2, fund: 500000, spent: 120000 },
  "2026-11/G1101": { careContacts: 3, quality: 1, studentCare: 2, assistant: 0, unfilled: 0, pendingAttendance: 0, unsatisfiedCenter: 0, unsatisfiedTeacher: 0, resolved: 0, noted: 1 },
  "2026-11/G1210": { careContacts: 4, quality: 1, studentCare: 1, assistant: 2, unfilled: 2, pendingAttendance: 1, unsatisfiedCenter: 1, unsatisfiedTeacher: 0, resolved: 0, noted: 1 },
  "2026-10/G1203": { careContacts: 2, quality: 1, studentCare: 1, assistant: 0, unfilled: 0, pendingAttendance: 0, unsatisfiedCenter: 0, unsatisfiedTeacher: 0, resolved: 0, noted: 1 },
};
const testSamples: Record<string, { mid: Array<number | null>; final: Array<number | null> }> = {
  G1203: { mid: [7.6, 8, 8.3], final: [] },
  G1101: { mid: [7.9, 8.2, null], final: [] },
  G0903: { mid: [7.8, 7.9, 8.1], final: [8, 8.1, 8.5] },
};

function buildReport(classes: TeacherClass[], month: string) {
  return classes
    .filter(group => group.openedOn && group.openedOn.slice(0, 7) <= month && (!group.closedOn || group.closedOn.slice(0, 7) >= month))
    .map(group => {
      const status: ClassStatus = group.closedOn?.startsWith(month) ? "closed" : group.openedOn?.startsWith(month) ? "new" : "active";
      const lessons = makeDemoLessons(group);
      let assignmentDate: string | null = null;
      const inMonth = lessons.map(lesson => {
        if (lesson.date) assignmentDate = lesson.date;
        return {
          absent: lesson.date?.startsWith(month) === true,
          missing: assignmentDate?.startsWith(month) === true && lesson.assignmentScored,
        };
      });
      const students = makeRows(group, lessons);
      const absent = students.filter(student => student.attendance.some((score, index) => score === 0 && inMonth[index].absent));
      const missing = students.filter(student => student.assignmentScores.some((score, index) => score === 0 && inMonth[index].missing));
      const occurrences = (key: ReportMetric) => students.reduce((count, student) => count + (
        key === "absent" ? student.attendance : student.assignmentScores
      ).filter((score, index) => inMonth[index][key] && score === 0).length, 0);
      const started = group.openedOn ? new Date(group.openedOn + "T00:00:00Z") : null;
      started?.setUTCDate(started.getUTCDate() + 65);
      const average = (field: "lessonAverage" | "total") => {
        const scores = students.map(student => student[field]).filter((score): score is number => score !== null);
        return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
      };
      return {
        group, status, absent, missing,
        taught: inMonth.filter(lesson => lesson.absent).length,
        absentOccurrences: occurrences("absent"), missingOccurrences: occurrences("missing"),
        plannedEnd: started?.toISOString().slice(0, 10),
        operations: operationSamples[month + "/" + group.id],
        tests: month === "2026-11" ? testSamples[group.id] : undefined,
        homeworkScore: average("lessonAverage"),
        overallScore: status === "closed" ? average("total") : null,
      };
    });
}

function rate(count: number, total: number) {
  return total ? count / total : 0;
}

function percent(count: number, total: number) {
  return total ? new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 }).format(rate(count, total)) : "—";
}

const countFormat = new Intl.NumberFormat("vi-VN");
const scoreFormat = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const scoreText = (value?: number | null) => value == null ? "—" : scoreFormat.format(value);
const dateText = (value?: string) => value ? value.split("-").reverse().join("/") : "—";
type ReportRow = ReturnType<typeof buildReport>[number];
type Column = { label: string; value: (row: ReportRow) => string | number | undefined; total?: boolean };
const operationsColumn = (label: string, key: keyof QualityOperations): Column => ({
  label, value: row => row.operations?.[key], total: true,
});
const initialRosterSamples: Record<string, number> = { G1203: 20, G1101: 20, G0013: 18, G0903: 20 };
const groups: Record<Exclude<ReportView, "overview">, Column[]> = {
  classInfo: [
    { label: "Trạng thái", value: row => statusLabels[row.status] },
    { label: "Khai giảng dự kiến", value: row => dateText(row.group.openedOn) },
    { label: "Kết thúc dự kiến", value: row => dateText(row.plannedEnd) },
    { label: "Ca học", value: row => row.group.days + " · " + row.group.time },
    { label: "Số học viên", value: row => initialRosterSamples[row.group.id], total: true },
    { label: "HV hiện tại", value: row => row.group.students, total: true },
  ],
  attendance: [
    { label: "Số buổi dạy", value: row => row.taught, total: true },
    { label: "Lượt HV nghỉ", value: row => row.absentOccurrences, total: true },
    { label: "Lượt thiếu BTVN", value: row => row.missingOccurrences, total: true },
    operationsColumn("TG điền thiếu BTVN", "unfilled"),
    operationsColumn("Buổi lớp chưa điểm danh", "pendingAttendance"),
  ],
  care: [
    operationsColumn("Số lần CSHV", "careContacts"), operationsColumn("1, 2, 3★", "lowRatings"),
    operationsColumn("QLCL", "quality"), operationsColumn("CSHV", "studentCare"), operationsColumn("TG", "assistant"),
    operationsColumn("Không hài lòng ECORP", "unsatisfiedCenter"), operationsColumn("Không hài lòng GV", "unsatisfiedTeacher"),
    operationsColumn("Đã xử lý", "resolved"), operationsColumn("Đã ghi chú", "noted"),
  ],
  results: [
    ...(["mid", "final"] as const).flatMap(period => ["Speaking", "L–R", "Vlog"].map((skill, index) => ({
      label: `${period === "mid" ? "Mid" : "Final"} · ${skill}`, value: (row: ReportRow) => scoreText(row.tests?.[period][index]),
    }))),
    { label: "TB BTVN", value: row => scoreText(row.homeworkScore) },
    { label: "Điểm tổng kết", value: row => scoreText(row.overallScore) },
  ],
  branch: [
    operationsColumn("Quỹ lớp", "fund"), operationsColumn("Quỹ chi", "spent"),
    operationsColumn("Bách Khoa · Số buổi dạy", "bachKhoaLessons"), operationsColumn("Bách Khoa · Số lần không đạt", "belowTarget"),
  ],
};

function columnTotal(rows: ReportRow[], column: Column) {
  const values = rows.map(column.value).filter((value): value is number => typeof value === "number");
  return values.length ? countFormat.format(values.reduce((sum, value) => sum + value, 0)) : "—";
}

export function QualityDashboard({ classes, care, teacher, teachers, onTeacher, onOpenClass, announcements, onOpenClasses, onOpenNotifications }: {
  classes: TeacherClass[];
  care: CareItem[];
  teacher: string;
  teachers: string[];
  onTeacher: (teacher: string) => void;
  onOpenClass: (group: TeacherClass) => void;
  announcements: ReactNode;
  onOpenClasses: () => void;
  onOpenNotifications: () => void;
}) {
  const [month, setMonth] = useState("2026-11");
  const [status, setStatus] = useState<ClassStatus | "all">("all");
  const [metric, setMetric] = useState<ReportMetric | null>(null);
  const [view, setView] = useState<ReportView>("overview");
  const [sort, setSort] = useState<{ key: ReportMetric; descending: boolean } | null>(null);
  const report = buildReport(classes.filter(group => !teacher || group.teacher === teacher), month);
  const statuses = {
    active: report.filter(row => row.status === "active").length,
    new: report.filter(row => row.status === "new").length,
    closed: report.filter(row => row.status === "closed").length,
  };
  const currentStudents = report.reduce((sum, row) => row.status === "closed" ? sum : sum + row.group.students, 0);
  const totalStudents = report.reduce((sum, row) => sum + row.group.students, 0);
  const visible = report.filter(row => status === "all" || row.status === status);
  if (sort) {
    const { key, descending } = sort;
    visible.sort((left, right) => {
      const difference = rate(left[key].length, left.group.students) - rate(right[key].length, right.group.students);
      return descending ? -difference : difference;
    });
  }
  const careRows = care.flatMap(item => {
    const row = report.find(({ group }) => group.id === item.classId);
    return row ? [{ ...item, group: row.group }] : [];
  });
  const detailRows = metric ? report.flatMap(row => row[metric].map(student => ({ name: student.person, group: row.group }))) : [];
  const overview = view === "overview";
  const columns = overview ? [] : view === "care"
    ? [{ label: "HV cần chú ý", value: (row: ReportRow) => careRows.filter(item => item.classId === row.group.id).length, total: true }, ...groups.care]
    : groups[view];
  const visibleStudents = visible.reduce((sum, row) => sum + row.group.students, 0);
  const pendingAttendance = columnTotal(report, operationsColumn("", "pendingAttendance"));
  const incompleteHomework = columnTotal(report, operationsColumn("", "unfilled"));

  function openReportView(next: ReportView) {
    setView(next);
    document.getElementById("quality-followup")?.scrollIntoView({ block: "nearest" });
  }

  function openMetric(key: ReportMetric) {
    const next = metric === key ? null : key;
    setMetric(next);
    if (next) {
      requestAnimationFrame(() => document.getElementById("quality-metric-result")?.scrollIntoView({ block: "nearest" }));
    }
  }

  return <main className="quality-dashboard quality-report-layout">
    <div className="quality-report-main">
    <header className="teacher-card quality-report-heading">
      <div><h2>Tổng kết cơ sở</h2><p>Cầu Giấy · Dữ liệu mẫu</p></div>
      <div className="teacher-filters quality-report-filters">
        <label>Tháng <select value={month} onChange={event => setMonth(event.target.value)}>
          {monthOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label>Giáo viên <select value={teacher} onChange={event => onTeacher(event.target.value)}>
          <option value="">Tất cả giáo viên</option>
          {teachers.map(name => <option key={name}>{name}</option>)}
        </select></label>
      </div>
    </header>

    <section className="quality-overview" aria-label="Tổng quan tháng">
      {([
        { key: "active", label: "Lớp đang học", icon: Layers },
        { key: "new", label: "Mới khai giảng", icon: CalendarDays },
        { key: "closed", label: "Kết thúc trong tháng", icon: CircleCheck },
      ] as const).map(({ key, label, icon: Icon }) => (
        <button type="button" key={key} className="teacher-card quality-overview-item"
          aria-pressed={status === key} onClick={() => setStatus(status === key ? "all" : key)}>
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span><strong>{statuses[key]}</strong>
        </button>
      ))}
      <div className="teacher-card quality-overview-item">
        <Users size={16} aria-hidden="true" />
        <span>Học viên hiện tại</span><strong>{currentStudents}</strong>
      </div>
    </section>

    {metric && <section className="teacher-card quality-table-card" id="quality-metric-result" aria-label={metricLabels[metric]}>
      <h2><BookOpen size={19} />{metricLabels[metric]}</h2>
      {detailRows.length ? <div className="quality-student-scroll">
        <ul className="quality-student-list">{detailRows.map(({ name, group }) => (
          <li key={group.id + name}><button type="button" onClick={() => onOpenClass(group)}>
            <strong>{name}</strong><span>{group.code} · {group.teacher}</span><ChevronRight size={15} aria-hidden="true" />
          </button></li>
        ))}</ul>
      </div> : <p className="quality-empty">Không có học viên trong nhóm này.</p>}
    </section>}

    <section className="teacher-card quality-table-card" id="quality-followup" aria-label="Theo dõi lớp">
      <div className="quality-table-heading">
        <h2><BookOpen size={19} />Theo dõi lớp</h2>
        <label className="sr-only" htmlFor="quality-class-status">Trạng thái lớp báo cáo</label>
        <select id="quality-class-status" value={status} onChange={event => setStatus(event.target.value as ClassStatus | "all")}>
          <option value="all">Tất cả trạng thái</option>
          {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <div className="quality-report-tabs teacher-class-tabs" role="group" aria-label="Nhóm cột báo cáo">
        {(Object.keys(reportViews) as ReportView[]).map(key => <button type="button" key={key}
          aria-pressed={view === key} onClick={() => setView(key)}>{reportViews[key]}</button>)}
      </div>
      {visible.length ? <div className="quality-table-wrap quality-report-scroll" role="region" tabIndex={0} aria-label="Bảng chi tiết lớp">
        <table className="quality-table quality-followup-table" data-wide={!overview}>
          <thead><tr><th scope="col">Lớp</th><th scope="col">Giáo viên</th>{overview ? <>
            <th scope="col">Trạng thái</th><th scope="col">HV hiện tại</th>
            {(["absent", "missing"] as const).map(key => (
              <th scope="col" key={key} aria-sort={sort?.key === key ? sort.descending ? "descending" : "ascending" : "none"}>
                <button type="button" onClick={() => setSort({ key, descending: sort?.key !== key || !sort.descending })}>
                  {key === "absent" ? "HV từng nghỉ" : "HV thiếu bài"} <ArrowDownUp size={13} aria-hidden="true" />
                </button>
              </th>
            ))}
          </> : columns.map(column => <th key={column.label} scope="col">{column.label}</th>)}</tr></thead>
          <tbody>{visible.map(row => {
            const { group, status: rowStatus, absent, missing } = row;
            return (
            <tr key={group.id}>
              <th scope="row"><button type="button" onClick={() => onOpenClass(group)}><strong>{group.code}</strong></button></th>
              <td>{group.teacher}</td>{overview ? <><td><span className="teacher-status" data-ended={rowStatus === "closed"}>{statusLabels[rowStatus]}</span></td>
              <td>{group.students}</td>
              <td><strong>{percent(absent.length, group.students)}</strong><small>{absent.length}/{group.students} học viên</small></td>
              <td><strong>{percent(missing.length, group.students)}</strong><small>{missing.length}/{group.students} học viên</small></td>
              </> : columns.map(column => {
                const value = column.value(row);
                return <td key={column.label}>{typeof value === "number" ? countFormat.format(value) : value ?? "—"}</td>;
              })}
            </tr>
          );})}</tbody>
          <tfoot><tr>
            <th scope="row">Tổng · {visible.length} lớp</th><td />
            {overview ? <><td /><td>{visibleStudents}</td>
              <td>{percent(visible.reduce((sum, row) => sum + row.absent.length, 0), visibleStudents)}</td>
              <td>{percent(visible.reduce((sum, row) => sum + row.missing.length, 0), visibleStudents)}</td>
            </> : columns.map(column => <td key={column.label}>{column.total ? columnTotal(visible, column) : "—"}</td>)}
          </tr></tfoot>
        </table>
      </div> : <p className="quality-empty">Không có lớp phù hợp với bộ lọc.</p>}
      {!overview && <p className="quality-report-note">— Chưa có dữ liệu mẫu. Số tổng chỉ cộng các lớp có dữ liệu.</p>}
    </section>

    <section className="teacher-card quality-table-card" aria-label="Học viên cần chú ý">
      <h2><TriangleAlert size={19} />Học viên cần chú ý</h2>
      {careRows.length ? <div className="quality-table-wrap"><table className="quality-table">
        <thead><tr><th scope="col">Học viên</th><th scope="col">Lớp</th><th scope="col">Giáo viên</th><th scope="col">Ghi chú</th></tr></thead>
        <tbody>{careRows.map(({ name, group, note }) => (
          <tr key={group.id + name}><th scope="row">{name}</th>
            <td><button type="button" onClick={() => onOpenClass(group)}>{group.code}</button></td><td>{group.teacher}</td><td>{note}</td>
          </tr>
        ))}</tbody>
      </table></div> : <p className="quality-empty">Chưa có học viên được đánh dấu trong phạm vi đang xem.</p>}
    </section>
    </div>
    <aside className="teacher-secondary quality-report-sidebar" aria-label="Thông tin bên cạnh báo cáo">
      <section className="teacher-card teacher-panel quality-side-panel">
        <h2><ClipboardList size={18} />Chuyên cần &amp; bài tập</h2>
        {metricKeys.map(key => {
          const count = report.reduce((sum, row) => sum + row[key].length, 0);
          return <button className="quality-side-link quality-side-metric" key={key} type="button"
            aria-expanded={metric === key} aria-controls="quality-metric-result" onClick={() => openMetric(key)}>
            <span>{metricLabels[key]}<small>{count}/{totalStudents} học viên</small></span>
            <strong>{percent(count, totalStudents)}</strong>
            <ChevronRight size={15} aria-hidden="true" />
          </button>;
        })}
      </section>
      {announcements}
      <section className="teacher-card teacher-panel quality-side-panel">
        <h2><Zap size={18} />Thao tác nhanh</h2>
        <div className="teacher-class-shortcuts">
          <button type="button" onClick={onOpenClasses}><span><BookOpen size={19} /></span>Lớp học</button>
          <button type="button" onClick={() => openReportView("overview")}><span><ClipboardList size={19} /></span>Theo dõi lớp</button>
          <button type="button" onClick={onOpenNotifications}><span><Bell size={19} /></span>Thông báo</button>
        </div>
      </section>
      <section className="teacher-card teacher-panel quality-side-panel">
        <h2><TriangleAlert size={18} />Cần theo dõi trong tháng</h2>
        <button type="button" className="quality-side-link" onClick={() => openReportView("attendance")}>
          <span>Buổi lớp chưa điểm danh</span><strong>{pendingAttendance}</strong><ChevronRight size={15} />
        </button>
        <button type="button" className="quality-side-link" onClick={() => openReportView("attendance")}>
          <span>TG điền thiếu BTVN</span><strong>{incompleteHomework}</strong><ChevronRight size={15} />
        </button>
        <button type="button" className="quality-side-link" onClick={() => openReportView("care")}>
          <span>Học viên cần chú ý</span><strong>{careRows.length}</strong><ChevronRight size={15} />
        </button>
      </section>
      <section className="teacher-card teacher-panel quality-side-panel">
        <h2><Target size={18} />Mục tiêu chất lượng</h2>
        <dl>
          <div><dt>Điểm bài tập về nhà</dt><dd>8,0</dd></div>
          <div><dt>HV làm BTVN đủ điểm</dt><dd>80%</dd></div>
          <div><dt>HV điểm danh</dt><dd>80%</dd></div>
        </dl>
      </section>
    </aside>
  </main>;
}
