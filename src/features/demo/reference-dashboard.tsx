"use client";
import { useEffect, useState } from "react";
import { getHomeBannerTime } from "./home-banner-time";
import {
  BookOpen,
  ClipboardList,
  Target,
  Layers,
  Trophy,
  TrendingUp,
  FileBadge,
  History,
  ChevronRight,
  Megaphone,
  CalendarDays,
  Gift,
  Info,
  CheckCircle2,
  Search,
  Bell,
  Sun,
  Sunset,
  Moon,
} from "lucide-react";
type Task = { id: number; title: string; status: string };
type Props = {
  tasks: Task[];
  onTask: (id: number) => void;
  onCourses: () => void;
  onScores: () => void;
  onNotifications: () => void;
  onNotification: (id: number) => void;
};
export function ReferenceHero({
  home = false,
  onSearch,
  onNotifications,
}: {
  home?: boolean;
  onSearch: () => void;
  onNotifications: () => void;
}) {
  if (home) return <HomeBanner />;
  return (
    <header className="reference-hero">
      <div className="reference-person">
        <img
          src="/images/student-avatar.webp"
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
            Better English, Greater Opportunities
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
  onScores,
  onNotifications,
  onNotification,
}: Props) {
  const outstanding = tasks.filter((t) => t.status === "todo").length;
  return (
    <div className="reference-grid">
      <div className="reference-left">
        <div className="reference-overview">
          <section className="card reference-course">
            <Heading icon={BookOpen}>Khóa đang học</Heading>
            <div className="reference-course-body">
              <img
                src="/images/course-blue-book.webp"
                width="768"
                height="432"
                alt="Minh họa sách mở trên những đường cong xanh, tượng trưng cho hành trình học tiếng Anh"
              />
              <div>
                <h3>IELTS Foundation</h3>
                <p>
                  Lớp: IELTS F24.11 <span /> GV: Ms. Lan Anh
                </p>
              </div>
              <button
                className="reference-chevron"
                aria-label="Xem khóa đang học"
                onClick={onCourses}
              >
                <ChevronRight />
              </button>
            </div>
            <span className="reference-course-status">Đang học</span>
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
              value: "7.8",
              label: "Điểm TB hiện tại",
              kind: "gold",
            },
            {
              icon: TrendingUp,
              value: "+0.6",
              label: "So với kỳ trước",
              kind: "green",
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
                onClick={onCourses}
                aria-label="Xem tất cả các khóa đã học"
              >
                <ChevronRight />
              </button>
            }
          >
            Các khóa đã học
          </Heading>
          <div className="reference-history-list">
            {[
              ["General English A2", "7.9"],
              ["General English A1", "8.1"],
              ["Pre-IELTS", "7.6"],
            ].map(([title, score]) => (
              <button
                className="reference-history-row"
                key={title}
                onClick={onCourses}
              >
                <img
                  src="/images/course-mountains.webp"
                  width="78"
                  height="44"
                  alt=""
                />
                <span className="reference-history-name">
                  <strong>{title}</strong>
                </span>
                <span className="reference-history-score">{score}</span>
                <span className="reference-complete">
                  <CheckCircle2 /> Hoàn thành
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
            <th>TB Lesson</th>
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
            {[7.5, 8, 7, 8.5, 7.5].map((n, i) => (
              <td key={i}>{n.toFixed(1)}</td>
            ))}
            <td>…</td>
            <td className="reference-blue-score">7.7</td>
            <td className="reference-purple-score">7.5</td>
            <td className="reference-gray-score">8.2</td>
            <td>
              <span className="reference-total-score">7.8</span>
            </td>
          </tr>
          <tr>
            <th>Trung bình lớp</th>
            <td className="reference-attendance">90%</td>
            {[7, 7.4, 7.2, 7.6, 7.3].map((n, i) => (
              <td key={i}>{n.toFixed(1)}</td>
            ))}
            <td>…</td>
            <td className="reference-blue-score">7.3</td>
            <td className="reference-purple-score">7.1</td>
            <td className="reference-gray-score">7.4</td>
            <td className="reference-blue-score">7.3</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const lessonSamples = [
  7.5, 8, 7, 8.5, 7.5, 8, 7.5, 8, 7, 8.5, 7.5, 8, 7.5, 8, 7, 7.7,
];
const classSamples = [
  7, 7.4, 7.2, 7.6, 7.3, 7.5, 7.1, 7.4, 7.2, 7.6, 7.3, 7.4, 7, 7.5, 7.2, 7.1,
];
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
              <td className="home-absences" aria-label="Nghỉ 3 buổi">
                3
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
                  L{i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr aria-label="Điểm của học viên">
              {Array.from({ length: 25 }, (_, i) => (
                <td key={i}>{lessonSamples[i]?.toFixed(1) ?? "—"}</td>
              ))}
            </tr>
            <tr aria-label="Trung bình lớp">
              {Array.from({ length: 25 }, (_, i) => (
                <td key={i}>{classSamples[i]?.toFixed(1) ?? "—"}</td>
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
              <th scope="col">Lesson</th>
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
              <td>7.7</td>
              <td>7.5</td>
              <td>8.2</td>
              <td>
                <span>7.8</span>
              </td>
            </tr>
            <tr aria-label="Trung bình lớp">
              <td>7.3</td>
              <td>7.1</td>
              <td>7.4</td>
              <td>7.3</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HomeBanner() {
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
          <img
            src="/images/student-avatar.webp"
            width="129"
            height="130"
            alt="Ảnh đại diện học viên mẫu Nguyễn Minh Đức"
          />
          <div className="reference-welcome">
            <p>
              <GreetingIcon aria-hidden="true" />
              {clock?.greeting ?? "Chào bạn,"}
            </p>
            <h1>Nguyễn Minh Đức!</h1>
            <div className="reference-motto">
              Better English, Greater Opportunities
            </div>
          </div>
        </div>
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
