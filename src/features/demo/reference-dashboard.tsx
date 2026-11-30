"use client";
import { avatarInitials } from "@/features/portal/presentation";
import { useEffect, useState } from "react";
import { pastCourses } from "./course-pages";
import { getHomeBannerTime } from "./home-banner-time";
import {
  BookOpen,
  ClipboardList,
  Target,
  Layers,
  Trophy,
  CalendarX2,
  FileBadge,
  History,
  ChevronRight,
  Megaphone,
  CalendarDays,
  Gift,
  Info,
  Search,
  Bell,
  Sun,
  Sunset,
  Moon,
} from "lucide-react";
const demoCourseAbsences = 3;
const studentLessonScores = [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1];
const classLessonRates = [
  75, 80, 70, 85, 75, 70, 65, 80, 70, 75, 65, 75, 70, 80, 70, 65,
];
const demoClassDates = [
  "02/11",
  "04/11",
  null,
  "06/11",
  "09/11",
  null,
  "11/11",
  "13/11",
  null,
  "16/11",
  "18/11",
  null,
  "20/11",
  "23/11",
  null,
  "25/11",
];
const studentLessonAverage =
  (studentLessonScores.reduce((sum, score) => sum + score, 0) * 10) /
  studentLessonScores.length;
const classLessonAverage =
  classLessonRates.reduce((sum, rate) => sum + rate, 0) /
  (10 * classLessonRates.length);
const studentTotal = ((studentLessonAverage + 7.5 + 8.2) / 3).toFixed(1);
const classTotal = ((classLessonAverage + 7.1 + 7.4) / 3).toFixed(1);

export type DemoRole = "student" | "teacher" | "qlcl";
const demoRoles: { id: DemoRole; label: string }[] = [
  { id: "student", label: "Học viên" },
  { id: "teacher", label: "Giáo viên" },
  { id: "qlcl", label: "QLCL" },
];

type Task = { id: number; title: string; status: string };
type Props = {
  tasks: Task[];
  onTask: (id: number) => void;
  onCourses: () => void;
  onHistory: () => void;
  onScores: () => void;
  onNotifications: () => void;
  onNotification: (id: number) => void;
};
export function ReferenceHero({
  home = false,
  onSearch,
  onNotifications,
  onSwitchRole,
}: {
  home?: boolean;
  onSearch: () => void;
  onNotifications: () => void;
  onSwitchRole?: (role: DemoRole) => void;
}) {
  if (home) return <HomeBanner onSwitchRole={onSwitchRole} />;
  return (
    <header className="reference-hero">
      <div className="reference-person">
        <img
          src="/images/student-avatar.jpg"
          width="129"
          height="130"
          alt="Ảnh đại diện học viên mẫu Nguyễn Minh Đức"
        />
        <div className="reference-welcome">
          <p>
            <Sun aria-hidden="true" /> Chào buổi sáng,
          </p>
          <h1>Nguyễn Minh Đức!</h1>
          <div className="reference-motto">
            With ECORP, be your better version.
          </div>
        </div>
      </div>
      <div className="reference-header-actions">
        <button aria-label="Tìm bài tập" onClick={onSearch}>
          <Search />
        </button>
        <button aria-label="Xem thông báo" onClick={onNotifications}>
          <Bell />
          <i />
        </button>
      </div>
    </header>
  );
}
function Heading({
  icon: Icon,
  children,
  action,
}: {
  icon: typeof BookOpen;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="reference-card-heading">
      <h2>
        <span className="reference-heading-icon">
          <Icon />
        </span>
        {children}
      </h2>
      {action}
    </div>
  );
}
export function ReferenceDashboard({
  tasks,
  onTask,
  onCourses,
  onHistory,
  onScores,
  onNotifications,
  onNotification,
}: Props) {
  const outstanding = tasks.filter((t) => t.status === "todo").length;
  return (
    <div className="reference-grid">
      <div className="reference-left">
        <div className="reference-stats">
          {[
            {
              icon: BookOpen,
              value: "1",
              label: "Khóa đang học",
              kind: "blue",
            },
            {
              icon: Layers,
              value: "3",
              label: "Khóa đã hoàn thành",
              kind: "blue",
            },
            {
              icon: Trophy,
              value: studentTotal,
              label: "Điểm TB hiện tại",
              kind: "gold",
            },
            {
              icon: CalendarX2,
              value: String(demoCourseAbsences),
              label: "Buổi nghỉ khóa này",
              kind: "blue",
            },
          ].map(({ icon: Icon, value, label, kind }) => (
            <section className={`card reference-stat ${kind}`} key={label}>
              <span>
                <Icon />
              </span>
              <div>
                <strong>{value}</strong>
                <p>{label}</p>
              </div>
            </section>
          ))}
        </div>
        <div className="reference-overview">
          <section className="card reference-course">
            <Heading
              icon={BookOpen}
              action={<span className="reference-course-status">Đang học</span>}
            >
              Khóa đang học
            </Heading>
            <div className="reference-course-body">
              <div>
                <h3>IELTS Foundation</h3>
                <p>
                  Lớp: <strong>IELTS F24.11</strong> <span /> GV:{" "}
                  <strong>Ms. Lan Anh</strong>
                </p>
              </div>
              <button
                type="button"
                className="reference-course-action"
                onClick={onCourses}
              >
                Vào khóa học <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </section>
          <section className="card reference-progress">
            <Heading icon={Target}>Tiến độ khóa học</Heading>
            <div className="reference-progress-content">
              <div className="reference-ring">
                <strong>64%</strong>
              </div>
              <div className="reference-progress-detail">
                <p>
                  <strong>16</strong> / 25 bài học
                </p>
                <div className="reference-track">
                  <span />
                </div>
              </div>
            </div>
          </section>
        </div>
        <section className="card reference-grades">
          <Heading
            icon={FileBadge}
            action={
              <button
                className="reference-chevron"
                aria-label="Xem chi tiết bảng điểm"
                onClick={onScores}
              >
                <ChevronRight />
              </button>
            }
          >
            Bảng điểm khóa học: IELTS Foundation
          </Heading>
          <ReferenceGradebook scrollLessons />
        </section>
        <section className="card reference-history">
          <Heading
            icon={History}
            action={
              <button
                className="reference-chevron"
                onClick={onHistory}
                aria-label="Xem tất cả các khóa đã học"
              >
                <ChevronRight />
              </button>
            }
          >
            Các khóa đã học
          </Heading>
          <div
            className="reference-history-track"
            role="group"
            aria-label="Các khóa đã học"
          >
            {pastCourses.map(({ title, track }) => (
              <button
                type="button"
                className="reference-history-banner"
                data-track={track}
                key={title}
                onClick={onHistory}
              >
                <BookOpen aria-hidden="true" />
                <span className="history-course-copy">
                  <strong>{title}</strong>
                  <span className="history-completion-label">
                    Hoàn thành <b>100%</b>
                  </span>
                  <span
                    className="history-completion-track"
                    role="progressbar"
                    aria-label={`Tiến độ ${title}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={100}
                  >
                    <span />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
      <aside className="reference-right">
        <section className="card reference-tasks">
          <Heading
            icon={ClipboardList}
            action={<span className="reference-task-count">{outstanding}</span>}
          >
            Bài tập cần làm
          </Heading>
          <div>
            {tasks.map((t, i) => (
              <button
                className="reference-task-row"
                key={t.id}
                onClick={() => onTask(t.id)}
              >
                <span className="reference-task-icon">
                  <ClipboardList aria-hidden="true" />
                </span>
                <span>{t.title}</span>
                <small className="reference-check-now">Check ngay</small>
              </button>
            ))}
          </div>
        </section>
        <section className="card reference-notifications">
          <Heading
            icon={Megaphone}
            action={
              <button
                className="reference-chevron"
                onClick={onNotifications}
                aria-label="Xem tất cả thông báo ECORP"
              >
                <ChevronRight />
              </button>
            }
          >
            Thông báo từ ECORP
          </Heading>
          <div className="reference-notification-list">
            {[
              {
                icon: CalendarDays,
                title: "Lịch khai giảng khóa IELTS tháng 12",
                text: "Đăng ký sớm để nhận học phí lên đến 15%.",
                time: "Hôm qua",
                kind: "calendar",
              },
              {
                icon: Gift,
                title: "Sự kiện: Speaking Club – Chủ đề “Travel”",
                text: "Thứ 7, 23/11 tại ECORP Cầu Giấy.",
                time: "2 ngày trước",
                kind: "gift",
              },
              {
                icon: Info,
                title: "Thông báo lịch nghỉ lễ 24/11",
                text: "ECORP nghỉ 01 ngày – Ngày Văn hóa Việt Nam.",
                time: "3 ngày trước",
                kind: "info",
              },
            ].map(({ icon: Icon, title, text, time, kind }, i) => (
              <button
                key={title}
                className={`reference-notification-row ${kind}`}
                onClick={() => onNotification(i)}
              >
                <span className="reference-notice-icon">
                  <Icon />
                </span>
                <span className="reference-notice-copy">
                  {i === 0 && <em>New</em>}
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <small>{time}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      </aside>
    </div>
  );
}

export function ReferenceGradebook({
  scrollLessons = false,
}: {
  scrollLessons?: boolean;
}) {
  if (scrollLessons) return <HomeGradebook />;
  return (
    <div className="reference-table-scroll">
      <table className="reference-grade-table">
        <colgroup>
          <col className="row-label" />
          <col className="attendance-col" />
          {[1, 2, 3, 4, 5].map((i) => (
            <col key={i} />
          ))}
          <col className="ellipsis-col" />
          <col className="lesson-col" />
          <col className="mid-col" />
          <col className="final-col" />
          <col className="overall-col" />
        </colgroup>
        <thead>
          <tr>
            <th aria-label="Loại điểm" />
            <th>Điểm danh</th>
            {[1, 2, 3, 4, 5].map((i) => (
              <th key={i}>L{i}</th>
            ))}
            <th>…</th>
            <th>Homework</th>
            <th>Mid Test</th>
            <th>Final Test</th>
            <th>Tổng kết</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Điểm</th>
            <td className="reference-attendance">
              22/25
              <br />
              (88%)
            </td>
            {studentLessonScores.slice(0, 5).map((score, i) => (
              <td key={i}>{score ? "1.0" : "0"}</td>
            ))}
            <td>…</td>
            <td className="reference-blue-score">
              {studentLessonAverage.toFixed(1)}
            </td>
            <td className="reference-purple-score">7.5</td>
            <td className="reference-gray-score">8.2</td>
            <td>
              <span className="reference-total-score">{studentTotal}</span>
            </td>
          </tr>
          <tr>
            <th>Trung bình lớp</th>
            <td className="reference-attendance">90%</td>
            {classLessonRates.slice(0, 5).map((rate, i) => (
              <td key={i}>{rate}%</td>
            ))}
            <td>…</td>
            <td className="reference-blue-score">
              {classLessonAverage.toFixed(1)}
            </td>
            <td className="reference-purple-score">7.1</td>
            <td className="reference-gray-score">7.4</td>
            <td className="reference-blue-score">{classTotal}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function HomeGradebook() {
  return (
    <div
      className="home-gradebook"
      role="group"
      aria-label="Bảng điểm mẫu: chỉ các cột Lesson cuộn ngang"
    >
      <div className="home-grade-fixed home-grade-left">
        <table aria-label="Thông tin hàng và số buổi nghỉ">
          <colgroup>
            <col className="home-label-col" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th aria-label="Loại điểm" />
              <th>Nghỉ</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Điểm</th>
              <td
                className="home-absences"
                aria-label={`Nghỉ ${demoCourseAbsences} buổi`}
              >
                {demoCourseAbsences}
              </td>
            </tr>
            <tr>
              <th scope="row">TB Lớp</th>
              <td
                className="home-absences"
                aria-label="Chưa có số liệu nghỉ trung bình lớp"
              >
                —
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div
        className="home-lessons-scroll"
        tabIndex={0}
        role="region"
        aria-label="Điểm Lesson L1 đến L25. Cuộn ngang để xem các buổi học."
      >
        <table aria-label="Điểm các buổi học L1 đến L25">
          <thead>
            <tr>
              {Array.from({ length: 25 }, (_, i) => (
                <th scope="col" key={i}>
                  <span className="home-lesson-number">L{i + 1}</span>
                  <span className="home-lesson-date">
                    {(i + 1) % 3 === 0 ? "Vlog" : (demoClassDates[i] ?? "—")}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr aria-label="Điểm của học viên">
              {Array.from({ length: 25 }, (_, i) => (
                <td key={i}>
                  {i >= studentLessonScores.length
                    ? "—"
                    : studentLessonScores[i]
                      ? "1.0"
                      : "0"}
                </td>
              ))}
            </tr>
            <tr aria-label="Trung bình lớp">
              {Array.from({ length: 25 }, (_, i) => (
                <td key={i}>
                  {i >= classLessonRates.length
                    ? "—"
                    : `${classLessonRates[i]}%`}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="home-grade-fixed home-grade-summary">
        <table aria-label="Điểm tổng hợp cố định">
          <colgroup>
            <col className="home-summary-lesson" />
            <col className="home-summary-mid" />
            <col className="home-summary-final" />
            <col className="home-summary-total" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Homework</th>
              <th scope="col">
                Mid
                <br />
                Test
              </th>
              <th scope="col">
                Final
                <br />
                Test
              </th>
              <th scope="col">
                Tổng
                <br />
                kết
              </th>
            </tr>
          </thead>
          <tbody>
            <tr aria-label="Điểm của học viên">
              <td>{studentLessonAverage.toFixed(1)}</td>
              <td>7.5</td>
              <td>8.2</td>
              <td>
                <span className="grade-total-pill">{studentTotal}</span>
              </td>
            </tr>
            <tr aria-label="Trung bình lớp">
              <td>{classLessonAverage.toFixed(1)}</td>
              <td>7.1</td>
              <td>7.4</td>
              <td>{classTotal}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HomeBanner({
  teacher = false,
  quality = false,
  onSwitchRole,
  name,
}: {
  name?: string;
  teacher?: boolean;
  quality?: boolean;
  onSwitchRole?: (role: DemoRole) => void;
} = {}) {
  const [clock, setClock] = useState<ReturnType<
    typeof getHomeBannerTime
  > | null>(null);
  useEffect(() => {
    const update = () => setClock(getHomeBannerTime(new Date()));
    update();
    const interval = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const GreetingIcon =
    clock?.period === "evening"
      ? Moon
      : clock?.period === "afternoon"
        ? Sunset
        : Sun;
  return (
    <header className="reference-hero home-banner">
      <div className="home-banner-inner">
        <div className="reference-person">
          {name ? (
            <span
              className="live-person-initial"
              aria-label="Ảnh đại diện chưa thiết lập"
            >
              {avatarInitials(name)}
            </span>
          ) : (
            <>
              <img
                src={
                  teacher
                    ? "/images/lan-anh-avatar.jpg"
                    : "/images/student-avatar.jpg"
                }
                width="129"
                height="130"
                alt={
                  quality
                    ? ""
                    : teacher
                      ? "Ảnh đại diện giáo viên mẫu Lan Anh"
                      : "Ảnh đại diện học viên mẫu Nguyễn Minh Đức"
                }
              />
            </>
          )}
          <div className="reference-welcome">
            <p>
              <GreetingIcon aria-hidden="true" />
              {clock?.greeting ?? "Chào bạn,"}
            </p>
            <h1>
              {name ??
                (quality
                  ? "Quản lý chất lượng"
                  : teacher
                    ? "Ms. Lan Anh"
                    : "Nguyễn Minh Đức!")}
            </h1>
            <div className="reference-motto">
              {quality
                ? "Cơ sở Cầu Giấy"
                : "With ECORP, be your better version."}
            </div>
          </div>
        </div>
        {onSwitchRole && (
          <div
            className="demo-role-actions"
            role="group"
            aria-label="Đổi giao diện demo"
          >
            {demoRoles
              .filter(
                (role) =>
                  role.id !==
                  (quality ? "qlcl" : teacher ? "teacher" : "student"),
              )
              .map((role) => (
                <button
                  key={role.id}
                  type="button"
                  className="demo-role-switch"
                  onClick={() => onSwitchRole(role.id)}
                >
                  Xem giao diện {role.label}
                </button>
              ))}
          </div>
        )}
        <div
          className="home-date-frame"
          aria-label="Ngày hiện tại theo giờ Việt Nam"
        >
          <CalendarDays aria-hidden="true" />
          <time dateTime={clock?.dateTime}>
            {clock?.dateLabel ?? "Đang cập nhật ngày…"}
          </time>
        </div>
      </div>
    </header>
  );
}
