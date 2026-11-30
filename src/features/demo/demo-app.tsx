"use client";
import { useEffect, useState } from "react";
import {
  Menu,
  PanelLeftClose,
  BookOpen,
  House,
  ClipboardList,
  Bell,
  FolderOpen,
  Headphones,
  ChevronRight,
  ArrowUpRight,
  Trophy,
  CheckCircle2,
  Clock3,
  ArrowLeft,
  RotateCcw,
  X,
  Play,
  Send,
  GraduationCap,
} from "lucide-react";
import "./reference-dashboard.css";
import "./home-layout.css";
import {
  ReferenceDashboard,
  ReferenceHero,
  type DemoRole,
  ReferenceGradebook,
} from "./reference-dashboard";
import { Button } from "@/components/ui/button";
import { LessonPlayer } from "./lesson-player";
import { readingDraftKeys } from "./highlightable-reading";
import { MyCourses, CourseDetail, type LessonTab } from "./course-pages";
import "./navigation-refresh.css";
import "./compact-lesson-header.css";
import { CompactBanner } from "./compact-banner";
import { NotificationsPage, ResourcesPage, SupportPage } from "./student-pages";
import "./student-pages.css";
import "./blue-refinement.css";
import { TeacherDashboard } from "./teacher-dashboard";
const initialTasks = [
  {
    id: 1,
    title: "Lesson 17 – Vocabulary",
    subtitle: "Từ vựng chủ đề Travel & Experiences",
    type: "quiz",
    status: "todo",
  },
  {
    id: 2,
    title: "Lesson 17 – Practice",
    subtitle: "Luyện tập ngữ pháp và viết câu",
    type: "mixed",
    status: "todo",
  },
  {
    id: 3,
    title: "Writing Task 1 – Homework",
    subtitle: "Viết về một chuyến đi đáng nhớ",
    type: "written",
    status: "todo",
  },
];
type Tab =
  | "home"
  | "courses"
  | "scores"
  | "assignments"
  | "notifications"
  | "resources"
  | "support";
const menu = [
  { id: "home", label: "Dashboard", icon: House },
  { id: "assignments", label: "Bài học", icon: BookOpen },
  { id: "notifications", label: "Thông báo", icon: Bell },
  { id: "resources", label: "Tài liệu", icon: FolderOpen },
  { id: "support", label: "Hỗ trợ", icon: Headphones },
] as const;
const notifications = [
  {
    title: "Lịch khai giảng khóa IELTS tháng 12",
    text: "Đăng ký sớm để nhận ưu đãi học phí lên đến 15%.",
    tag: "LỊCH HỌC",
    time: "Hôm nay",
  },
  {
    title: "Sự kiện: Speaking Club – Chủ đề “Travel”",
    text: "Thứ 7, 23/11 tại ECORP Cầu Giấy.",
    tag: "SỰ KIỆN",
    time: "Hôm qua",
  },
  {
    title: "Thông báo lịch nghỉ lễ 24/11",
    text: "ECORP nghỉ 01 ngày – Ngày Văn hóa Việt Nam.",
    tag: "HỌC TẬP",
    time: "2 ngày trước",
  },
];
const quiz = [
  {
    prompt: "Choose the correct word: We need to ___ a hotel before the trip.",
    options: ["book", "take", "make", "do"],
    correct: 0,
  },
  {
    prompt: "Complete the sentence: I have ___ been to Singapore.",
    options: ["ever", "never", "yet", "since"],
    correct: 1,
  },
  {
    prompt: "Which expression means “khởi hành”?",
    options: ["check in", "look after", "set off", "come back"],
    correct: 2,
  },
];
export function DemoApp() {
  const [view, setView] = useState(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("view"),
  );
  function switchRole(next: DemoRole) {
    const url = new URL(window.location.href);

    if (next === "student") url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
    setView(next === "student" ? null : next);
    window.scrollTo(0, 0);
  }
  const [expanded, setExpanded] = useState(true);
  function toggleSidebar() {
    if (tab !== "home") setExpanded((v) => !v);
  }
  const [tab, setTab] = useState<Tab>("home");
  const [tasks, setTasks] = useState(initialTasks);
  const [active, setActive] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [writing, setWriting] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [quizPoints, setQuizPoints] = useState(0);
  const [toast, setToast] = useState("");
  const [notification, setNotification] = useState<number | null>(null);
  const [lessonReset, setLessonReset] = useState(0);
  const [courseView, setCourseView] = useState<"list" | "course" | "lesson">(
    "list",
  );
  const [courseFilter, setCourseFilter] = useState<"current" | "past">(
    "current",
  );
  const [lessonNumber, setLessonNumber] = useState<1 | 2>(1);
  const [lessonTab, setLessonTab] = useState<LessonTab>("content");
  const inLesson = tab === "assignments" && courseView === "lesson";
  const supporting =
    ["notifications", "resources", "support", "courses"].includes(tab) ||
    (tab === "assignments" && !inLesson);
  function openCourse() {
    setExpanded(false);
    setTab("assignments");
    setCourseView("course");
    setActive(null);
    window.scrollTo({ top: 0 });
  }
  function openLesson(nextTab: LessonTab, lesson: 1 | 2 = 1) {
    setLessonNumber(lesson);
    setTab("assignments");
    setCourseView("lesson");
    setLessonTab(nextTab);
    setExpanded(false);
    setActive(null);
    window.scrollTo({ top: 0 });
  }
  function openCourseList(filter: "current" | "past" = "current") {
    setExpanded(false);
    setTab("assignments");
    setCourseView("list");
    setCourseFilter(filter);
    setActive(null);
    window.scrollTo({ top: 0 });
  }
  const menuTab =
    tab === "courses" ? "assignments" : tab === "scores" ? "home" : tab;
  const task = tasks.find((t) => t.id === active);
  const todo = tasks.filter((t) => t.status === "todo").length;
  function openTask(_id: number) {
    openLesson("practice");
  }
  function navigate(id: Tab) {
    setExpanded(id === "home");
    if (id === "assignments" || id === "courses") {
      openCourseList();
      return;
    }
    setTab(id);
    setActive(null);
    window.scrollTo({ top: 0 });
  }
  function reset() {
    try {
      localStorage.removeItem("ecorp-who-are-you-draft-v1");
      localStorage.removeItem("ecorp-lesson-one-standard-draft-v1");
      localStorage.removeItem("ecorp-lesson-two-draft-v1");
      Object.values(readingDraftKeys).forEach(key => localStorage.removeItem(key));
    } catch {}
    setLessonReset((value) => value + 1);
    setTasks(initialTasks);
    setActive(null);
    setAnswers({});
    setWriting("");
    setSubmitted(false);
    setToast("Đã đặt lại dữ liệu demo.");
  }
  const status = (value: string) => (
    <span
      className={`status ${value === "pending" ? "pending" : value === "done" ? "done" : ""}`}
    >
      {value === "pending"
        ? "Chờ chấm"
        : value === "done"
          ? "Đã hoàn thành"
          : "Cần làm"}
    </span>
  );
  const taskList = (compact = false) => (
    <>
      {tasks.map((t) => (
        <div className="assignment-row" key={t.id}>
          <button
            className="assignment-link text-left"
            onClick={() => openTask(t.id)}
          >
            <span className="icon-box">
              <ClipboardList size={19} />
            </span>
            <span>
              <h3>{t.title}</h3>
              <p>{compact ? "IELTS F24.11" : t.subtitle}</p>
            </span>
          </button>
          <div className="flex items-center gap-3">
            {status(t.status)}
            <button
              className="demo-round"
              aria-label={`Mở ${t.title}`}
              onClick={() => openTask(t.id)}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      ))}
    </>
  );
  const gradebook = <ReferenceGradebook />;
  if (view === "teacher" || view === "qlcl") {
    return <TeacherDashboard key={view} quality={view === "qlcl"} onSwitchRole={switchRole} />;
  }

  return (
    <div
      className={`demo-root reference-demo ${tab !== "home" ? "blue-refinement" : ""} ${expanded ? "sidebar-expanded" : "sidebar-collapsed"} ${inLesson ? "lesson-mode" : tab === "home" && !active ? "reference-home" : "reference-inner"} ${supporting ? "reference-supporting" : ""}`}
    >
      <div className="demo-strip">
        <span>
          <span className="demo-live-dot" /> DEMO GIAO DIỆN{" "}
          <span className="demo-strip-detail">
            · Dữ liệu mẫu để xem và góp ý
          </span>
        </span>
        <button onClick={reset}>
          <RotateCcw size={13} /> Đặt lại demo
        </button>
      </div>
      <div className="app-shell">
        <aside className="sidebar">
          {tab !== "home" && <button
            className="sidebar-toggle"
            aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
            aria-expanded={expanded}
            onClick={toggleSidebar}
          >
            {expanded ? <PanelLeftClose size={19} /> : <Menu size={19} />}
          </button>}
          <button className="brand text-left" onClick={() => navigate("home")}>
            <img
              className="compact-ecorp-logo"
              src="/images/ecorp-symbol.png"
              alt="ECORP"
            />
            <img
              className="reference-logo"
              src="/images/ecorp-logo.png"
              alt="ECORP – Be a better version"
              width="778"
              height="302"
            />
          </button>

          <nav>
            {menu.map((m) => (
              <button
                className={`demo-nav ${menuTab === m.id && !active ? "active" : ""}`}
                key={m.id}
                aria-current={menuTab === m.id ? "page" : undefined}
                title={m.label}
                aria-label={m.label}
                onClick={() => navigate(m.id)}
              >
                <m.icon size={20} />
                <span>{m.label}</span>
                {m.id === "assignments" && todo > 0 && <b>{todo}</b>}
              </button>
            ))}
          </nav>
        </aside>
        <nav className="mobile-bottom-nav" aria-label="Menu chính điện thoại">
          {menu.map((m) => (
            <button
              key={m.id}
              className={menuTab === m.id ? "selected" : ""}
              aria-current={menuTab === m.id ? "page" : undefined}
              onClick={() => navigate(m.id)}
            >
              <m.icon size={21} />
              <span>{m.label}</span>
            </button>
          ))}
        </nav>
        <div className="main-shell">
          {supporting ? (
            <CompactBanner />
          ) : (
            tab !== "assignments" && (
              <ReferenceHero
                home={tab === "home" && !active}
                onSearch={() => navigate("assignments")}
                onNotifications={() => navigate("notifications")}
                onSwitchRole={switchRole}
              />
            )
          )}
          <main>
            {tab === "assignments" ? (
              courseView === "lesson" ? (
                <LessonPlayer
                  key={`${lessonReset}-${lessonNumber}-${lessonTab}`}
                  lesson={lessonNumber}
                  initialTab={lessonTab}
                  onBack={openCourse}
                  onOpenLesson={openLesson}
                />
              ) : courseView === "course" ? (
                <CourseDetail
                  onBack={() => openCourseList()}
                  onOpenLesson={openLesson}
                />
              ) : (
                <MyCourses
                  key={courseFilter}
                  initialFilter={courseFilter}
                  onOpenCourse={openCourse}
                  onOpenLesson={openLesson}
                />
              )
            ) : tab === "notifications" ? (
              <NotificationsPage items={notifications} />
            ) : tab === "resources" ? (
              <ResourcesPage />
            ) : tab === "support" ? (
              <SupportPage />
            ) : active && task ? (
              <>
                <button
                  className="back-link flex items-center gap-2"
                  onClick={() => setActive(null)}
                >
                  <ArrowLeft size={16} /> Trở về bài tập
                </button>
                <div className="demo-practice-heading">
                  <div>
                    <span className="eyebrow">
                      IELTS FOUNDATION / LESSON 17
                    </span>
                    <h1>{task.title}</h1>
                    <p>{task.subtitle}</p>
                  </div>
                  {status(task.status)}
                </div>
                <div className="demo-practice-grid">
                  <section className="card">
                    {task.status !== "todo" && !submitted ? (
                      <div className="demo-submitted">
                        <CheckCircle2 size={48} />
                        <h2>
                          {task.status === "pending"
                            ? "Bài của bạn đang chờ chấm"
                            : "Bạn đã hoàn thành bài tập"}
                        </h2>
                        <p>
                          {task.status === "pending"
                            ? "Giáo viên sẽ chấm phần tự luận. Điểm Lesson chưa hoàn tất trong thời gian chờ chấm."
                            : "Kết quả minh họa của bài trắc nghiệm đã được lưu trong phiên demo này."}
                        </p>
                        <Button onClick={() => setActive(null)}>
                          Trở về không gian học tập
                        </Button>
                      </div>
                    ) : submitted ? (
                      <div className="demo-submitted">
                        <CheckCircle2 size={48} />
                        <span className="eyebrow">THÊM MỘT BƯỚC TIẾN</span>
                        <h2>Đã nộp bài thành công!</h2>
                        <p>
                          {task.type !== "written" && (
                            <>
                              Trắc nghiệm:{" "}
                              <strong>{quizPoints}/3 câu đúng</strong>.{" "}
                            </>
                          )}
                          {task.type !== "quiz"
                            ? "Phần tự luận đang chờ giáo viên chấm. Chưa có điểm Lesson hoàn tất."
                            : "Bạn đã hoàn thành bài luyện tập từ vựng."}
                        </p>
                        <p className="notice">
                          Đây là kết quả mô phỏng để anh/chị trải nghiệm giao
                          diện.
                        </p>
                        <Button onClick={() => setActive(null)}>
                          Về danh sách bài tập
                        </Button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          setQuizPoints(
                            quiz.filter(
                              (q, i) => Number(answers[i]) === q.correct,
                            ).length,
                          );
                          setTasks((v) =>
                            v.map((t) =>
                              t.id === active
                                ? {
                                    ...t,
                                    status:
                                      t.type === "quiz" ? "done" : "pending",
                                  }
                                : t,
                            ),
                          );
                          setSubmitted(true);
                        }}
                      >
                        <div className="section-title">
                          <h2>Nội dung bài tập</h2>
                          <span className="pill">
                            {task.type === "mixed"
                              ? "3 trắc nghiệm + 1 tự luận"
                              : task.type === "written"
                                ? "1 câu tự luận"
                                : "3 câu trắc nghiệm"}
                          </span>
                        </div>
                        {task.type !== "written" &&
                          quiz.map((q, i) => (
                            <fieldset className="question" key={i}>
                              <legend>
                                Câu {i + 1}. {q.prompt}
                              </legend>
                              {q.options.map((o, j) => (
                                <label className="option" key={j}>
                                  <input
                                    type="radio"
                                    name={`question-${i}`}
                                    required
                                    value={j}
                                    checked={answers[i] === String(j)}
                                    onChange={(e) =>
                                      setAnswers({
                                        ...answers,
                                        [i]: e.target.value,
                                      })
                                    }
                                  />
                                  <span>
                                    <b className="demo-option-letter">
                                      {String.fromCharCode(65 + j)}
                                    </b>
                                    {o}
                                  </span>
                                </label>
                              ))}
                            </fieldset>
                          ))}
                        {task.type !== "quiz" && (
                          <fieldset className="question">
                            <legend>
                              {task.type === "written" ? "Câu 1." : "Câu 4."}{" "}
                              Write 3–5 sentences about your dream holiday.
                            </legend>
                            <textarea
                              value={writing}
                              onChange={(e) => setWriting(e.target.value)}
                              required
                              minLength={10}
                              maxLength={10000}
                              placeholder="I'd love to visit…"
                            />
                            <p className="muted">
                              Phần tự luận được giáo viên chấm sau khi nộp bài.
                            </p>
                          </fieldset>
                        )}
                        <div className="demo-submit-footer">
                          <p>Kiểm tra lại câu trả lời trước khi nộp.</p>
                          <Button type="submit">
                            <Send size={16} /> Nộp bài tập
                          </Button>
                        </div>
                      </form>
                    )}
                  </section>
                  <aside className="stack">
                    <section className="card">
                      <span className="icon-box">
                        <BookOpen />
                      </span>
                      <h3 className="mt-4">
                        Mỗi lần luyện tập,
                        <br />
                        một lần tiến bộ.
                      </h3>
                      <p className="mt-3">
                        Đọc kỹ câu hỏi và chọn đáp án phù hợp nhất. Đừng ngại
                        dành thêm thời gian cho những câu khó.
                      </p>
                    </section>
                    <section className="card">
                      <h3>Thông tin bài tập</h3>
                      <div className="demo-info-row">
                        <span>Lớp học</span>
                        <strong>IELTS F24.11</strong>
                      </div>
                      <div className="demo-info-row">
                        <span>Buổi học</span>
                        <strong>Lesson 17</strong>
                      </div>
                      <div className="demo-info-row">
                        <span>Giáo viên</span>
                        <strong>Ms. Lan Anh</strong>
                      </div>
                      <p className="notice mt-4">
                        Bản demo · Có thể đặt lại để thử nhiều lần.
                      </p>
                    </section>
                  </aside>
                </div>
              </>
            ) : (
              <>
                {tab !== "home" && (
                  <div className="page-heading demo-heading">
                    <div>
                      <span className="eyebrow">
                        BETTER ENGLISH, GREATER OPPORTUNITIES
                      </span>
                      <h1>{tab === "courses" ? "Khóa học" : "Bảng điểm"}</h1>
                      <p>Tiếp tục hành trình học tiếng Anh cùng ECORP.</p>
                    </div>
                    <span className="pill">
                      <span className="demo-live-dot" /> Sẵn sàng học tập
                    </span>
                  </div>
                )}
                {tab === "home" ? (
                  <ReferenceDashboard
                    tasks={tasks}
                    onTask={openTask}
                    onCourses={openCourse}
                    onHistory={() => openCourseList("past")}
                    onScores={() => navigate("scores")}
                    onNotifications={() => navigate("notifications")}
                    onNotification={setNotification}
                  />
                ) : tab === "scores" ? (
                  <section className="card">
                    <div className="section-title">
                      <h2>Kết quả học tập · IELTS Foundation</h2>
                      <span className="status done">
                        Đã công bố · dữ liệu mẫu
                      </span>
                    </div>
                    {gradebook}
                    <p className="notice mt-5">
                      Điểm Lesson được tính từ bài tập. Học viên chỉ xem điểm,
                      không chỉnh sửa.
                    </p>
                  </section>
                ) : tab === "courses" ? (
                  <div className="demo-course-grid">
                    <section className="card">
                      <span className="status">Đang học</span>
                      <h2 className="mt-4">IELTS Foundation</h2>
                      <p>IELTS F24.11 · Ms. Lan Anh</p>
                      <div className="demo-info-row">
                        <span>Lịch học</span>
                        <strong>Thứ Ba & Thứ Năm</strong>
                      </div>
                      <div className="demo-info-row">
                        <span>Thời gian</span>
                        <strong>18:30 – 20:00</strong>
                      </div>
                      <div className="demo-info-row">
                        <span>Tiến độ</span>
                        <strong>16 / 25 buổi học</strong>
                      </div>
                      <Button
                        className="mt-5"
                        onClick={() => navigate("assignments")}
                      >
                        <Play size={16} /> Xem bài tập
                      </Button>
                    </section>
                    <section className="card">
                      <h2>Buổi học tiếp theo</h2>
                      <span className="eyebrow block mt-5">LESSON 17</span>
                      <h3 className="mt-2">Travel & Experiences</h3>
                      <p className="mt-3">
                        Từ vựng du lịch, thì hiện tại hoàn thành và thực hành
                        giao tiếp.
                      </p>
                      <p className="notice mt-5">
                        Dữ liệu lịch học minh họa cho bản demo giao diện.
                      </p>
                    </section>
                  </div>
                ) : null}
              </>
            )}
          </main>
          <footer>
            ECORP English · Better English, Greater Opportunities{" "}
            <span className="float-right">
              Bản demo giao diện · Dữ liệu minh họa
            </span>
          </footer>
        </div>
      </div>
      {toast && (
        <div className="demo-toast" role="status">
          <span>{toast}</span>
          <button aria-label="Đóng thông báo" onClick={() => setToast("")}>
            <X size={18} />
          </button>
        </div>
      )}
      {notification !== null && (
        <div
          className="demo-modal-backdrop"
          onClick={() => setNotification(null)}
        >
          <section
            className="card demo-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-title">
              <span className="eyebrow">{notifications[notification].tag}</span>
              <button
                className="demo-round"
                aria-label="Đóng"
                onClick={() => setNotification(null)}
              >
                <X size={18} />
              </button>
            </div>
            <h2 id="notification-title">{notifications[notification].title}</h2>
            <p className="mt-4">{notifications[notification].text}</p>
            <p className="muted">
              Thông báo mẫu · {notifications[notification].time}
            </p>
            <Button className="mt-6" onClick={() => setNotification(null)}>
              Đã hiểu
            </Button>
          </section>
        </div>
      )}
    </div>
  );
}
