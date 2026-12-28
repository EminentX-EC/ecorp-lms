"use client";
import { displayScore as score } from "@/lib/score";
import { useStudentClass, RememberClass } from "./student-class";
import { noticeHref } from "@/features/notices/sender";
import { PortalLink } from "@/features/portal/portal-link";
import {
  BookOpen,
  ListChecks,
  Trophy,
  CalendarX2,
  ClipboardList,
  FileBadge,
  Clock3,
  TriangleAlert,
  CircleCheck,
  Megaphone,
  ChevronRight,
  CalendarDays,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { loadStudentStats, type loadStudentDashboard } from "./dashboard-data";
import { learningPathColor } from "./presentation";
import type { NoticeItem } from "@/features/notices/feed";
import { NoticeIcon } from "@/features/notices/notice-icon";
import { NoticeSource } from "@/features/portal/notice-source";
import "./student-dashboard.css";
import "./student-focus.css";
import { minhDucDemo } from "./student-demo";
import { StudentTrend } from "./student-trend";
import { draftProgress } from "@/features/learning/draft-progress";
import { StudentAttendance } from "@/features/attendance/student-attendance";
import { useEffect, useState } from "react";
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
export function StudentDashboard(
  data: DashboardData & { notices: NoticeItem[] },
) {
  const { courses, scores } = data;
  const { id: chosen, select: choose } = useStudentClass();
  const course = courses.find((c) => c.id === chosen) ?? courses[0];
  const [real, setReal] = useState(false);
  const [showDemoTasks, setShowDemoTasks] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const sample = minhDucDemo(data.email, course?.name, now);
  const demo = real ? null : sample;
  const report = useQuery({
    queryKey: ["summary", data.userId, "student-stats"],
    queryFn: loadStudentStats,
    refetchInterval: 60000,
    retry: false,
  });
  const stats = demo?.stats ?? report.data?.find((s) => s.classId === course?.id);
  const tasks = data.tasks.filter((t) => t.classId === course?.id);
  const result = demo?.result ?? scores.find((s) => s.classId === course?.id);
  const opened = tasks.filter((t) => t.status !== "locked");
  const done =
    demo?.done ?? opened.filter((t) => t.status === "completed").length;
  const deadline = (t: (typeof tasks)[number]) =>
    t.dueAt ? Date.parse(t.dueAt) : Infinity;
  const upcoming = opened
    .filter((t) => !t.submitted && t.status !== "completed")
    .sort((a, b) => deadline(a) - deadline(b));
  const failed = opened.filter(
    (t) => t.submitted && t.status === "not_completed",
  );
  const urgent = upcoming.filter(
    (t) => deadline(t) > now && deadline(t) - now <= 86400000,
  );
  const late = upcoming.filter((t) => deadline(t) <= now);
  const focus = urgent[0] ?? upcoming[0] ?? failed[0];
  const allDone = opened.length > 0 && done === opened.length;
  const draft =
    focus && !focus.submitted ? draftProgress(focus.draftKey) : null;
  const attendance =
    data.attendance?.filter((a) => a.class_id === course?.id) ?? [];
  const active = attendance.find(
    (a) =>
      a.is_open &&
      !a.checked_at &&
      (!a.closes_at || Date.parse(a.closes_at) > now),
  );
  const priority = active
    ? "attendance"
    : !focus
      ? allDone
        ? "done"
        : "idle"
      : focus.submitted
        ? "review"
        : deadline(focus) <= now
          ? "late"
          : urgent.length
            ? "soon"
            : "todo";
  const next =
    demo?.next ??
    attendance
      .filter(
        (a) => !a.is_open && !a.checked_at && Date.parse(a.starts_at) > now,
      )
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
  const attended =
    demo?.attended ??
    attendance.filter((a) => a.checked_at && !a.is_open).length;
  const total =
    stats?.missed == null || (!data.attendance && !demo)
      ? 0
      : attended + stats.missed;
  const percentage = (num: number, den: number) =>
    den ? Math.round((num * 100) / den) + "%" : "—";
  const vnDate = (ts: number) =>
    new Date(ts).toLocaleDateString("en-GB", { timeZone: "Asia/Ho_Chi_Minh" });
  const time = (date: string) => {
    const ts = Date.parse(date);
    const day = vnDate(ts) === vnDate(now) ? "hôm nay" : vnDate(ts).slice(0, 5);
    return (
      day +
      ", " +
      new Date(ts).toLocaleTimeString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  };
  const warnings = demo
    ? demo.failed.map((l) => ({
        title: "Lesson " + l.number + " · Chưa đạt",
        detail: score(l.score) + "/10 · Ôn lại bài học",
        href: courseHrefForLesson(l.number),
      }))
    : [
        ...(stats?.missed != null && stats.missed >= 2
          ? [
              {
                title: `Đã nghỉ ${stats.missed} buổi`,
                detail: total
                  ? `Chuyên cần còn ${percentage(attended, total)}`
                  : "Xem thông tin khóa học",
                href: "/information",
                critical: true,
              },
            ]
          : []),
        ...late.map((t) => ({
          title: t.title,
          detail: "Quá hạn · Vẫn có thể nộp",
          critical: true,
          href: "/assignments/" + t.id,
        })),
        ...failed.map((t) => ({
          title: t.title,
          detail: "Chưa đạt · Xem lại bài",
          href: "/assignments/" + t.id,
        })),
        ...urgent
          .filter((t) => active || t !== focus)
          .map((t) => ({
            title: t.title,
            detail: "Sắp đến hạn · " + time(t.dueAt!),
            href: "/assignments/" + t.id,
          })),
      ];
  const [expanded, setExpanded] = useState(false);
  const otherCourses = courses
    .filter((c) => c.id !== course?.id)
    .map((c) => ({
      ...c,
      outstanding: data.tasks.filter(
        (t) =>
          t.classId === c.id &&
          !t.submitted &&
          t.status !== "locked" &&
          t.status !== "completed",
      ).length,
      checkIn: data.attendance?.some(
        (a) => a.class_id === c.id && a.is_open && !a.checked_at,
      ),
    }))
    .filter((c) => c.outstanding || c.checkIn);
  const courseHref = course ? "/courses/" + course.id : "/courses";
  function courseHrefForLesson(number: number) {
    const session = course?.sessions.find((s) => s.number === number);
    return session && course
      ? "/courses/" + course.id + "/lessons/" + session.id
      : course
        ? "/courses/" + course.id
        : "/courses";
  }
  const assigned = demo?.total ?? opened.length;
  return (
    <>
      {course && <RememberClass id={course.id} />}
      {report.isError && !demo && (
        <div role="status" className="student-card student-error">
          Chưa cập nhật được thống kê.{report.data && " Đang hiển thị lần tải gần nhất."}{" "}
          <button disabled={report.isFetching} onClick={() => report.refetch()}>Thử lại</button>
        </div>
      )}
      <div className="reference-grid live-dashboard">
        <div className="reference-left">
          <div className="reference-stats">
            {[
              {
                icon: CalendarX2,
                value: percentage(attended, total),
                label: "Chuyên cần",
                detail: total
                  ? `Nghỉ ${stats?.missed}/${total} buổi`
                  : "Chưa có số liệu",
                tone: "gold",
              },
              {
                icon: ListChecks,
                value: percentage(done, assigned),
                label: "Hoàn thành BTVN",
                detail: assigned
                  ? `${done}/${assigned} bài đã đạt`
                  : "Chưa mở bài",
                tone: "green",
              },
              {
                icon: Trophy,
                value: score(demo?.result.lesson_average ?? result?.overall),
                label: "Điểm trung bình",
                detail: demo ? "Lesson 1–8 · Thang 10" : "Thang điểm 10",
                tone: "blue",
              },
              {
                icon: ClipboardList,
                value: demo?.pending.length ?? upcoming.length,
                label: "Bài cần làm",
                detail: demo
                  ? "Lesson 9 · Chưa nộp"
                  : late.length
                    ? `${late.length} bài quá hạn`
                    : urgent.length
                      ? `${urgent.length} bài sắp hết hạn`
                      : upcoming.length
                        ? "Chưa nộp"
                        : "Không có bài tồn",
                tone: demo || upcoming.length ? "gold" : "green",
              },
            ].map(({ icon: Icon, value, label, tone, detail }) => (
              <section
                key={label}
                className="card reference-stat"
                data-stat-tone={tone}
              >
                <span className="portal-stat-icon">
                  <Icon />
                </span>
                <div>
                  <p>{label}</p>
                  <strong>{value}</strong>
                  <small>{detail}</small>
                </div>
              </section>
            ))}
          </div>
          <div className="reference-overview">
            <section
              className="card reference-course"
              data-program={learningPathColor(course?.path)}
            >
              <Heading
                icon={BookOpen}
                action={
                  courses.length > 1 ? (
                    <select
                      aria-label="Chọn lớp học"
                      className="course-switch"
                      value={course.id}
                      onChange={(event) => choose(event.target.value)}
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    course && (
                      <span className="reference-course-status">Đang học</span>
                    )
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
                    {sample && (
                      <button
                        type="button"
                        className="student-sample-switch"
                        onClick={() => {
                          setReal(!real);
                          setShowDemoTasks(false);
                        }}
                      >
                        {real ? "Xem demo" : "Demo · Xem dữ liệu thật"}
                      </button>
                    )}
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
            {demo && !active ? (
              <section className="card learner-focus" data-priority="todo">
                <span className="focus-label">Bài cần làm</span>
                <Heading icon={ClipboardList}>
                  Lesson 9 · {demo.pending.length} bài chưa nộp
                </Heading>
                <p>
                  Hạn nộp trước buổi {demo.next.number} ·{" "}
                  {time(demo.next.starts_at)}
                </p>
                <div className="focus-actions">
                  <button
                    type="button"
                    aria-expanded={showDemoTasks}
                    onClick={() => setShowDemoTasks(!showDemoTasks)}
                  >
                    {showDemoTasks ? "Thu gọn" : "Xem 6 bài"}
                    <ChevronRight size={16} />
                  </button>
                </div>
              </section>
            ) : (
              <section className="card learner-focus" data-priority={priority}>
                {focus && !active && (
                  <span className="focus-label">
                    {focus.submitted
                      ? "Cần ôn lại"
                      : priority === "late"
                        ? "Đã quá hạn"
                        : priority === "soon"
                          ? "Sắp đến hạn"
                          : "Bài cần làm"}
                  </span>
                )}
                <Heading
                  icon={
                    active ? CalendarDays : focus ? ClipboardList : CircleCheck
                  }
                >
                  {active
                    ? "Đang mở điểm danh"
                    : (focus?.title ??
                      (course ? "Không có bài cần nộp" : "Bài học của bạn"))}
                </Heading>
                <p>
                  {priority === "done" ? (
                    <CircleCheck size={16} />
                  ) : (
                    <Clock3 size={16} />
                  )}
                  {active
                    ? active.title
                    : focus?.submitted
                      ? "Bài chưa đạt · Xem lại kết quả"
                      : focus?.dueAt
                        ? deadline(focus) <= now
                          ? "Bạn vẫn có thể nộp bài"
                          : "Hạn nộp " + time(focus.dueAt)
                        : focus
                          ? "Chưa nộp"
                          : !course
                            ? "Chưa có lớp đang học"
                            : allDone
                              ? `Bạn đã hoàn thành ${done}/${opened.length} bài đã mở!`
                              : "Bạn có thể ôn lại các bài đã học."}
                </p>
                <div className="focus-actions">
                  {draft && !active && (
                    <div>
                      <strong>
                        {draft.done}/{draft.total} câu
                      </strong>
                      <progress
                        value={draft.done}
                        max={draft.total}
                        aria-label="Số câu đã làm"
                      />
                    </div>
                  )}
                  {active ? (
                    <StudentAttendance classId={course?.id} />
                  ) : (
                    <PortalLink
                      href={focus ? "/assignments/" + focus.id : courseHref}
                    >
                      {focus
                        ? focus.submitted
                          ? "Xem lại bài"
                          : draft
                            ? "Tiếp tục làm bài"
                            : "Làm bài ngay"
                        : "Xem bài học"}
                      <ChevronRight size={16} />
                    </PortalLink>
                  )}
                </div>
              </section>
            )}
            {demo && !active && showDemoTasks && (
              <section className="card student-demo-tasks">
                <Heading icon={ClipboardList}>
                  Lesson 9 · Bài tập minh họa
                </Heading>
                <ul>
                  {demo.pending.map((item, i) => (
                    <li key={item}>
                      {i + 1}. {item}
                      <small>Chưa nộp</small>
                    </li>
                  ))}
                </ul>
                <PortalLink className="live-link" href={courseHrefForLesson(9)}>
                  Mở bài học <ChevronRight size={15} />
                </PortalLink>
              </section>
            )}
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
                      <th scope="row">TB lớp</th>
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
                <table
                  className="portal-table"
                  aria-label="Điểm từng Lesson"
                  style={
                    {
                      "--lesson-count": course?.sessions.length || 1,
                    } as React.CSSProperties
                  }
                >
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
                          {score(
                            result?.lessons.find((l) => l.number === s.number)
                              ?.score,
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      {course?.sessions.map((s) => (
                        <td
                          key={s.id}
                          title="Điểm trung bình lớp trên thang 10"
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
              <p className="live-data-note">Điểm đã công bố · Thang điểm 10</p>
            )}
          </section>
          <StudentTrend
            lessons={
              course?.sessions.map(({ number }) => ({
                number,
                score:
                  result?.lessons.find((l) => l.number === number)?.score ??
                  null,
              })) ?? []
            }
            averages={stats?.lessons}
          />
        </div>
        <aside className="reference-right">
          <section className="card learner-alerts">
            <Heading
              icon={
                warnings.length || otherCourses.length
                  ? TriangleAlert
                  : CircleCheck
              }
            >
              {warnings.length || otherCourses.length
                ? "Cần chú ý"
                : "Tình hình học tập"}
            </Heading>
            {warnings.slice(0, expanded ? undefined : 3).map((item) => (
              <PortalLink
                className={
                  "critical" in item
                    ? "risk-row risk-critical"
                    : "risk-row risk-warning"
                }
                key={item.href}
                href={item.href}
              >
                <span>
                  {item.href === "/information" ? (
                    <CalendarX2 size={18} />
                  ) : (
                    <TriangleAlert size={18} />
                  )}
                </span>
                <div>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </div>
                <ChevronRight size={15} />
              </PortalLink>
            ))}
            {otherCourses.map((c) => (
              <button
                type="button"
                key={c.id}
                className="risk-row"
                onClick={() => choose(c.id)}
              >
                <span>
                  <BookOpen size={18} />
                </span>
                <div>
                  <strong>{c.name}</strong>
                  <small>
                    {c.checkIn
                      ? "Đang mở điểm danh"
                      : c.outstanding + " bài chưa nộp"}
                  </small>
                </div>
                <ChevronRight size={15} />
              </button>
            ))}
            {!warnings.length && !otherCourses.length && (
              <p>Không có cảnh báo mới.</p>
            )}
            {warnings.length > 3 && (
              <button onClick={() => setExpanded(!expanded)}>
                {expanded ? "Thu gọn" : `Xem thêm ${warnings.length - 3} mục`}
              </button>
            )}
            {!demo && upcoming.length > (active ? 0 : 1) && (
              <PortalLink className="live-link" href={courseHref}>
                Tất cả bài học <ChevronRight size={15} />
              </PortalLink>
            )}
          </section>
          <section className="card learner-next">
            <Heading icon={CalendarDays}>Buổi học tiếp theo</Heading>
            {next ? (
              <PortalLink href={courseHref}>
                <strong>
                  {vnDate(Date.parse(next.starts_at)).slice(0, 5)}
                </strong>
                <div>
                  <b>
                    {new Date(next.starts_at).toLocaleString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                      weekday: "long",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </b>
                  <small>{course?.title}</small>
                  <small>
                    {course?.name} · Buổi {next.number}
                  </small>
                </div>
              </PortalLink>
            ) : (
              <p>Chưa có lịch học tiếp theo.</p>
            )}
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

            {!data.notices.length && <p>Chưa có thông báo.</p>}
            {data.notices.slice(0, 3).map((n) => (
              <PortalLink
                href={
                  noticeHref(n, "student") +
                  "&notice=" +
                  encodeURIComponent(n.id ?? "system:" + n.publishedAt)
                }
                key={n.id ?? n.title}
                className="reference-notification-row"
              >
                <NoticeIcon title={n.title} />
                <span className="reference-notice-copy">
                  <strong>{n.title}</strong>
                  <NoticeSource source={n.source} />
                </span>
              </PortalLink>
            ))}
          </section>
        </aside>
      </div>
    </>
  );
}
