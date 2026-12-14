"use client";
import { useState } from "react";
import { StudentAttendance } from "@/features/attendance/student-attendance";
import { noticeHref } from "@/features/notices/sender";
import { lessonCompletion } from "@/features/learning/lesson-completion";
import { PortalLink } from "@/features/portal/portal-link";
import {
  LockKeyhole,
  BookOpen,
  Layers,
  Trophy,
  CalendarX2,
  ClipboardList,
  FileBadge,
  History,
  Target,
  Megaphone,
  ChevronRight,
  CalendarDays,
  Gift,
  Info,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { loadStudentDashboard } from "./dashboard-data";
import { learningPathColor } from "./presentation";
import type { NoticeItem } from "@/features/notices/feed";
import { NoticeSource } from "@/features/portal/notice-source";
import "./student-dashboard.css";
export type DashboardData = Awaited<ReturnType<typeof loadStudentDashboard>>;
export function Heading({
  icon: Icon,
  children,
  action,
}: {
  icon: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="reference-card-heading">
      <h2>
        <span className="reference-heading-icon">
          <Icon aria-hidden="true" />
        </span>
        {children}
      </h2>
      {action}
    </div>
  );
}
function Arrow({ href, label }: { href: string; label: string }) {
  return (
    <PortalLink href={href} className="reference-chevron" aria-label={label}>
      <ChevronRight />
    </PortalLink>
  );
}
const score = (n: number | null | undefined) =>
  n == null ? "—" : n.toFixed(1);
export function StudentDashboard(
  data: DashboardData & { notices: NoticeItem[] },
) {
  const { courses, scores, completed } = data;
  const [chosen, choose] = useState("");
  const course = courses.find((c) => c.id === chosen) ?? courses[0];
  const stats = data.stats.find((s) => s.classId === course?.id);
  const tasks = data.tasks
    .filter((t) => t.classId === course?.id)
    .sort(
      (a, b) =>
        Number(a.submitted) - Number(b.submitted) ||
        Number(a.status === "locked") - Number(b.status === "locked") ||
        (a.dueAt ?? "").localeCompare(b.dueAt ?? ""),
    );
  const result = scores.find((s) => s.classId === course?.id);
  const percent = course?.sessions.length
    ? Math.round((course.completedLessons / course.sessions.length) * 100)
    : 0;
  const todo = tasks.filter((t) => !t.submitted && t.status !== "locked");
  return (
    <>
      <div className="student-quick">
        {courses.length > 1 ? (
          <label>
            Lớp học
            <select
              value={course.id}
              onChange={(event) => choose(event.target.value)}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <strong>
            {course ? course.name + " · " + course.title : "Tổng quan học tập"}
          </strong>
        )}
        <StudentAttendance />
      </div>
      <div className="reference-grid live-dashboard">
        <div className="reference-left">
          <div className="reference-stats">
            {[
              {
                icon: BookOpen,
                value: courses.length,
                label: "Khóa đang học",
                tone: "blue",
              },
              {
                icon: Layers,
                value: completed.length,
                label: "Khóa đã hoàn thành",
                tone: "green",
              },
              {
                icon: Trophy,
                value: score(result?.overall),
                label: "Điểm TB hiện tại",
                tone: "gold",
              },
              {
                icon: CalendarX2,
                value: stats?.missed ?? "—",
                label: "Buổi nghỉ khóa này",
                tone: "blue",
              },
            ].map(({ icon: Icon, value, label, tone }) => (
              <section
                key={label}
                className="card reference-stat"
                data-stat-tone={tone}
              >
                <span className="portal-stat-icon">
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
                action={
                  course && (
                    <span className="reference-course-status">Đang học</span>
                  )
                }
              >
                Khóa đang học
              </Heading>
              <div className="reference-course-body">
                <div>
                  <h3>
                    <PortalLink
                      href={course ? `/courses/${course.id}` : "/courses"}
                    >
                      {course?.title ?? "Chưa có khóa đang học"}
                    </PortalLink>
                  </h3>
                  <p>
                    Lớp: <strong>{course?.name ?? "—"}</strong>
                  </p>
                </div>
                <PortalLink
                  className="reference-course-action"
                  href={course ? `/courses/${course.id}` : "/courses"}
                >
                  Vào khóa học <ChevronRight />
                </PortalLink>
              </div>
            </section>
            <section className="card reference-progress">
              <Heading icon={Target}>Tiến độ khóa học</Heading>
              <div className="reference-progress-content">
                <div
                  className="reference-ring"
                  style={{
                    background: `conic-gradient(#1265ff ${percent}%, #eaf1ff 0)`,
                  }}
                  role="progressbar"
                  aria-label="Tiến độ khóa học"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                >
                  <strong>{percent}%</strong>
                </div>
                <div className="reference-progress-detail">
                  <p>
                    <strong>{course?.completedLessons ?? 0}</strong> /{" "}
                    {course?.sessions.length ?? 0} bài học
                  </p>
                  <div className="reference-track">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
              </div>
            </section>
          </div>
          <section className="card reference-grades" id="grades">
            <Heading icon={FileBadge}>
              Bảng điểm khóa học{course ? `: ${course.title}` : ""}
            </Heading>
            <div
              className="home-gradebook"
              role="group"
              aria-label="Bảng điểm; chỉ các cột Lesson cuộn ngang"
            >
              <div className="home-grade-fixed home-grade-left">
                <table
                  className="portal-table"
                  aria-label="Loại điểm và số buổi nghỉ"
                >
                  <colgroup>
                    <col className="home-label-col" />
                    <col />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col">Kết quả</th>
                      <th>Nghỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Điểm</th>
                      <td className="home-absences">{stats?.missed ?? "—"}</td>
                    </tr>
                    <tr>
                      <th scope="row">TB Lớp</th>
                      <td className="home-absences">
                        {score(stats?.averageMissed)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div
                className="home-lessons-scroll"
                tabIndex={0}
                role="region"
                aria-label="Cuộn ngang các Lesson"
              >
                <table className="portal-table" aria-label="Điểm từng Lesson">
                  <thead>
                    <tr>
                      {course?.sessions.map((s) => (
                        <th key={s.id}>L{s.number}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {course?.sessions.map((s) => (
                        <td key={s.id}>
                          {lessonCompletion(
                            tasks
                              .filter(
                                (t) =>
                                  t.sessionId === s.id &&
                                  t.classId === course?.id,
                              )
                              .map((t) => t.status),
                          ) ?? "—"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      {course?.sessions.map((s) => (
                        <td
                          key={s.id}
                          title="Điểm trung bình đã công bố (thang 10)"
                        >
                          {score(stats?.lessons?.[s.number])}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="home-grade-fixed home-grade-summary">
                <table
                  className="portal-table"
                  aria-label="Điểm tổng hợp cố định"
                >
                  <colgroup>
                    <col className="home-summary-lesson" />
                    <col className="home-summary-mid" />
                    <col className="home-summary-final" />
                    <col className="home-summary-total" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>Lesson</th>
                      <th>
                        Mid
                        <br />
                        Test
                      </th>
                      <th>
                        Final
                        <br />
                        Test
                      </th>
                      <th>
                        Tổng
                        <br />
                        kết
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {[
                        result?.lesson_average,
                        result?.mid,
                        result?.final,
                        result?.overall,
                      ].map((v, i) => (
                        <td key={i}>
                          {i === 3 && v != null ? (
                            <span className="reference-total-score">
                              {score(v)}
                            </span>
                          ) : (
                            score(v)
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      {[0, 1, 2, 3].map((i) => (
                        <td key={i}>{score(stats?.averages?.[i])}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <p className="student-grade-key">
              L1, L2… · 1 hoàn thành, 0 chưa hoàn thành, — chưa có kết quả. TB
              lớp tính theo điểm đã công bố trên thang 10.
            </p>
            <details className="student-grade-totals-mobile">
              <summary>Điểm tổng hợp</summary>
              <dl>
                {[
                  ["Lesson", result?.lesson_average],
                  ["Midterm", result?.mid],
                  ["Final", result?.final],
                  ["Tổng kết", result?.overall],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <dt>{label}</dt>
                    <dd>{score(value as number | null | undefined)}</dd>
                  </div>
                ))}
              </dl>
            </details>
            {result && (
              <p className="live-data-note">Điểm đã được giáo viên công bố.</p>
            )}
          </section>
          <section className="card reference-history">
            <Heading
              icon={History}
              action={
                <Arrow href="/information" label="Xem lịch sử khóa học" />
              }
            >
              Các khóa đã học
            </Heading>
            <div className="reference-history-track">
              {completed.map(({ title, path }) => (
                <PortalLink
                  className="reference-history-banner"
                  data-track={learningPathColor(path)}
                  key={title}
                  href="/information"
                >
                  <BookOpen />
                  <span className="history-course-copy">
                    <strong>{title}</strong>
                    <span className="history-completion-label">
                      Hoàn thành <b>100%</b>
                    </span>
                    <span
                      className="history-completion-track"
                      role="progressbar"
                      aria-label={`Hoàn thành ${title}`}
                      aria-valuenow={100}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span />
                    </span>
                  </span>
                </PortalLink>
              ))}
            </div>
            {!completed.length && (
              <p className="live-empty">Chưa có khóa hoàn thành.</p>
            )}
          </section>
        </div>
        <aside className="reference-right">
          <section className="card reference-tasks">
            <Heading
              icon={ClipboardList}
              action={
                <span className="reference-task-count">{todo.length}</span>
              }
            >
              Bài tập cần làm
            </Heading>
            {tasks.map((t) => (
              <PortalLink
                key={t.id}
                className="reference-task-row"
                href={`/assignments/${t.id}`}
              >
                <span className="reference-task-icon">
                  <ClipboardList />
                </span>
                <span className="live-task-copy">
                  <strong>{t.title}</strong>
                  <small>
                    {t.submitted
                      ? "Đã nộp · Xem bài làm"
                      : t.status === "locked"
                        ? "Locked"
                        : t.status === "not_completed"
                          ? "Chưa hoàn thành"
                          : t.dueAt
                            ? `Hạn: ${new Date(t.dueAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}`
                            : "Chưa mở bài"}
                  </small>
                </span>
                <small className="reference-check-now">
                  {t.status === "locked" ? (
                    <LockKeyhole size={14} aria-label="Bài đang khóa" />
                  ) : t.submitted ? (
                    "Xem bài"
                  ) : (
                    "Check ngay"
                  )}
                </small>
              </PortalLink>
            ))}
            {!tasks.length && (
              <p className="live-empty">Chưa có bài tập được giao.</p>
            )}
            <PortalLink className="live-link" href="/courses">
              Tất cả bài học <ChevronRight size={15} />
            </PortalLink>
          </section>
          <section className="card reference-notifications">
            <Heading
              icon={Megaphone}
              action={
                <Arrow href="/notifications" label="Xem tất cả thông báo" />
              }
            >
              Thông báo
            </Heading>

            {data.notices.slice(0, 4).map((n, i) => {
              const Icon = [CalendarDays, Gift, Info][i] ?? Info;
              return (
                <PortalLink
                  href={
                    noticeHref(n, "student") +
                    "&notice=" +
                    encodeURIComponent(n.id ?? "system:" + n.publishedAt)
                  }
                  key={n.id ?? n.title}
                  className={`reference-notification-row ${["calendar", "gift", "info"][i] ?? "info"}`}
                >
                  <span className="reference-notice-icon">
                    <Icon />
                  </span>
                  <span className="reference-notice-copy">
                    <strong>{n.title}</strong>
                    <NoticeSource source={n.source} />
                  </span>
                </PortalLink>
              );
            })}
          </section>
        </aside>
      </div>
    </>
  );
}
