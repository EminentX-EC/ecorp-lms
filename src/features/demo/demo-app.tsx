"use client";
import { useState } from "react";
import {
  BookOpen,
  House,
  BarChart3,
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
import { Button } from "@/components/ui/button";
const initialTasks = [
  {
    id: 1,
    title: "Lesson 17 · Vocabulary",
    subtitle: "Từ vựng chủ đề Travel & Experiences",
    type: "quiz",
    status: "todo",
  },
  {
    id: 2,
    title: "Lesson 17 · Practice",
    subtitle: "Luyện tập ngữ pháp và viết câu",
    type: "mixed",
    status: "todo",
  },
  {
    id: 3,
    title: "Writing Task 1 · Homework",
    subtitle: "Viết về một chuyến đi đáng nhớ",
    type: "written",
    status: "pending",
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
  { id: "home", label: "Trang chủ", icon: House },
  { id: "courses", label: "Khóa học", icon: BookOpen },
  { id: "scores", label: "Bảng điểm", icon: BarChart3 },
  { id: "assignments", label: "Bài tập", icon: ClipboardList },
  { id: "notifications", label: "Thông báo", icon: Bell },
  { id: "resources", label: "Tài liệu", icon: FolderOpen },
  { id: "support", label: "Hỗ trợ", icon: Headphones },
] as const;
const notifications = [
  {
    title: "Lịch học tuần này đã được cập nhật",
    text: "Lớp IELTS F24.11 học thứ Ba và thứ Năm, 18:30–20:00.",
    tag: "LỊCH HỌC",
    time: "Hôm nay",
  },
  {
    title: "Speaking Club · Chủ đề “Travel”",
    text: "Cùng luyện nói và chia sẻ những chuyến đi đáng nhớ tại ECORP.",
    tag: "SỰ KIỆN",
    time: "Hôm qua",
  },
  {
    title: "Bài tập Lesson 17 đã sẵn sàng",
    text: "Hoàn thành bài luyện tập để củng cố kiến thức sau buổi học.",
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
  const [tab, setTab] = useState<Tab>("home");
  const [tasks, setTasks] = useState(initialTasks);
  const [active, setActive] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [writing, setWriting] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [quizPoints, setQuizPoints] = useState(0);
  const [toast, setToast] = useState("");
  const [notification, setNotification] = useState<number | null>(null);
  const task = tasks.find((t) => t.id === active);
  const todo = tasks.filter((t) => t.status === "todo").length;
  function openTask(id: number) {
    setActive(id);
    setAnswers({});
    setWriting("");
    setSubmitted(false);
    window.scrollTo({ top: 0 });
  }
  function navigate(id: Tab) {
    setTab(id);
    setActive(null);
    window.scrollTo({ top: 0 });
  }
  function reset() {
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
  const gradebook = (
    <>
      <div className="table-scroll">
        <table className="demo-gradebook">
          <thead>
            <tr>
              <th>Thành phần</th>
              {[1, 2, 3, 4, 5].map((n) => (
                <th key={n}>L{n}</th>
              ))}
              <th>TB Lesson</th>
              <th>Mid test</th>
              <th>Final test</th>
              <th>Tổng kết</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Điểm của bạn</td>
              {[7.5, 8, 7, 8.5, 7.5].map((n, i) => (
                <td key={i}>{n.toFixed(1)}</td>
              ))}
              <td className="demo-highlight">7.7</td>
              <td>7.5</td>
              <td>8.0</td>
              <td className="score">7.7</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted">
        Dữ liệu minh họa đã công bố · Tổng kết = (TB Lesson + Mid + Final) / 3.
      </p>
    </>
  );
  return (
    <div className="demo-root">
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
          <button className="brand text-left" onClick={() => navigate("home")}>
            <span className="brand-mark">E</span>
            <span>
              ECORP<small>English</small>
            </span>
          </button>
          <div className="sidebar-label">HÀNH TRÌNH CỦA BẠN</div>
          <nav>
            {menu.map((m) => (
              <button
                className={`demo-nav ${tab === m.id && !active ? "active" : ""}`}
                key={m.id}
                onClick={() => navigate(m.id)}
              >
                <m.icon size={20} />
                <span>{m.label}</span>
                {m.id === "assignments" && todo > 0 && <b>{todo}</b>}
              </button>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="demo-coach">
              <GraduationCap size={25} />
              <h3>Từng bước tiến bộ</h3>
              <p>
                Dành 15 phút mỗi ngày
                <br />
                cho tiếng Anh của bạn.
              </p>
            </div>
            <span className="demo-sidebar-foot">
              ECORP ENGLISH · STUDENT PORTAL
            </span>
          </div>
        </aside>
        <div className="main-shell">
          <header className="topbar">
            <span>
              Không gian học viên{" "}
              <span className="crumb">
                / {active ? "Luyện tập" : menu.find((m) => m.id === tab)?.label}
              </span>
            </span>
            <div className="flex items-center gap-4">
              <button
                className="demo-round"
                aria-label="Xem thông báo"
                onClick={() => navigate("notifications")}
              >
                <Bell size={18} />
                <i />
              </button>
              <span className="avatar">Đ</span>
              <span className="demo-profile">
                Nguyễn Minh Đức<small>Học viên · IELTS F24.11</small>
              </span>
            </div>
          </header>
          <main>
            {active && task ? (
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
                          Trắc nghiệm: <strong>{quizPoints}/3 câu đúng</strong>.{" "}
                          {task.type === "mixed"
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
                              : "3 câu trắc nghiệm"}
                          </span>
                        </div>
                        {quiz.map((q, i) => (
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
                        {task.type === "mixed" && (
                          <fieldset className="question">
                            <legend>
                              Câu 4. Write 3–5 sentences about your dream
                              holiday.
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
                <div className="page-heading demo-heading">
                  <div>
                    <span className="eyebrow">
                      BETTER ENGLISH, GREATER OPPORTUNITIES
                    </span>
                    <h1>
                      {tab === "home"
                        ? "Chào buổi sáng, Minh Đức!"
                        : menu.find((m) => m.id === tab)?.label}
                    </h1>
                    <p>
                      {tab === "home"
                        ? "Hôm nay là một ngày tuyệt vời để học thêm điều mới."
                        : "Tiếp tục hành trình học tiếng Anh cùng ECORP."}
                    </p>
                  </div>
                  <span className="pill">
                    <span className="demo-live-dot" /> Sẵn sàng học tập
                  </span>
                </div>
                {tab === "home" ? (
                  <>
                    <div className="class-grid">
                      <section className="card course-card">
                        <div className="flex justify-between">
                          <span className="eyebrow">KHÓA ĐANG HỌC</span>
                          <span className="demo-course-label">Đang học</span>
                        </div>
                        <h2>IELTS Foundation</h2>
                        <p>
                          Lớp IELTS F24.11 <span className="mx-2">·</span> GV:
                          Ms. Lan Anh
                        </p>
                        <button
                          className="demo-course-cta"
                          onClick={() => navigate("courses")}
                        >
                          Tiếp tục hành trình <ArrowUpRight size={17} />
                        </button>
                      </section>
                      <section className="card demo-progress-card">
                        <div className="section-title">
                          <h2>Tiến độ khóa học</h2>
                          <span className="icon-box">
                            <BookOpen size={20} />
                          </span>
                        </div>
                        <div className="demo-progress-body">
                          <div className="demo-progress-ring">
                            <strong>
                              64<small>%</small>
                            </strong>
                          </div>
                          <div>
                            <strong>16 / 25 buổi học</strong>
                            <p>Bạn đang tiến bộ rất tốt!</p>
                            <div className="demo-progress-track">
                              <span />
                            </div>
                          </div>
                        </div>
                      </section>
                    </div>
                    <div className="demo-stats">
                      <div className="card stat">
                        <span className="icon-box">
                          <BookOpen />
                        </span>
                        <div>
                          <strong>1</strong>
                          <p>Khóa đang học</p>
                        </div>
                      </div>
                      <div className="card stat">
                        <span className="icon-box">
                          <CheckCircle2 />
                        </span>
                        <div>
                          <strong>3</strong>
                          <p>Khóa đã hoàn thành</p>
                        </div>
                      </div>
                      <div className="card stat">
                        <span className="icon-box demo-gold">
                          <Trophy />
                        </span>
                        <div>
                          <strong>7.7</strong>
                          <p>Điểm tổng kết mẫu</p>
                        </div>
                      </div>
                      <div className="card stat">
                        <span className="icon-box demo-green">
                          <Clock3 />
                        </span>
                        <div>
                          <strong>{todo}</strong>
                          <p>Bài tập cần làm</p>
                        </div>
                      </div>
                    </div>
                    <div className="content-grid">
                      <div className="stack">
                        <section className="card">
                          <div className="section-title">
                            <h2>
                              <BarChart3 size={22} /> Bảng điểm · IELTS
                              Foundation
                            </h2>
                            <button
                              className="demo-round"
                              aria-label="Xem bảng điểm"
                              onClick={() => navigate("scores")}
                            >
                              <ChevronRight size={18} />
                            </button>
                          </div>
                          {gradebook}
                        </section>
                        <section className="card">
                          <div className="section-title">
                            <h2>
                              <CheckCircle2 size={22} /> Những chặng đường đã
                              qua
                            </h2>
                            <button
                              className="demo-text-link"
                              onClick={() => navigate("courses")}
                            >
                              Xem tất cả →
                            </button>
                          </div>
                          {[
                            ["General English A2", "03/2025 – 05/2025", "7.9"],
                            ["General English A1", "01/2025 – 03/2025", "8.1"],
                            ["Pre-IELTS", "10/2024 – 12/2024", "7.6"],
                          ].map(([title, date, score]) => (
                            <div key={title} className="assignment-row">
                              <div className="flex gap-3 items-center">
                                <span className="demo-course-thumb">
                                  <BookOpen size={24} />
                                </span>
                                <div>
                                  <h3>{title}</h3>
                                  <p>{date}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <strong className="score">{score}</strong>
                                <span className="status done">Hoàn thành</span>
                              </div>
                            </div>
                          ))}
                        </section>
                      </div>
                      <div className="stack">
                        <section className="card">
                          <div className="section-title">
                            <h2>
                              <ClipboardList size={22} /> Bài tập cần làm
                            </h2>
                            <span className="demo-count">{todo}</span>
                          </div>
                          {taskList(true)}
                        </section>
                        <section className="card">
                          <div className="section-title">
                            <h2>
                              <Bell size={21} /> Thông báo từ ECORP
                            </h2>
                            <button
                              className="demo-text-link"
                              onClick={() => navigate("notifications")}
                            >
                              Xem tất cả
                            </button>
                          </div>
                          {notifications.slice(0, 2).map((n, i) => (
                            <button
                              className="demo-notification"
                              key={i}
                              onClick={() => setNotification(i)}
                            >
                              <span className="eyebrow">{n.tag}</span>
                              <h3>{n.title}</h3>
                              <p>{n.text}</p>
                              <small>{n.time}</small>
                            </button>
                          ))}
                        </section>
                      </div>
                    </div>
                  </>
                ) : tab === "assignments" ? (
                  <section className="card">
                    <div className="section-title">
                      <h2>Bài tập của bạn</h2>
                      <span className="pill">IELTS F24.11</span>
                    </div>
                    {taskList()}
                    <p className="notice mt-5">
                      Bấm vào bài tập để thử giao diện làm bài. Dữ liệu chỉ thay
                      đổi trong phiên demo.
                    </p>
                  </section>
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
                ) : tab === "notifications" ? (
                  <section className="card">
                    <h2>Thông báo dành cho bạn</h2>
                    {notifications.map((n, i) => (
                      <button
                        className="demo-notification"
                        key={i}
                        onClick={() => setNotification(i)}
                      >
                        <span className="eyebrow">{n.tag}</span>
                        <h3>{n.title}</h3>
                        <p>{n.text}</p>
                        <small>{n.time}</small>
                      </button>
                    ))}
                  </section>
                ) : tab === "resources" ? (
                  <section className="card">
                    <h2>Tài liệu học tập</h2>
                    {[
                      "Travel vocabulary · Từ vựng du lịch",
                      "Present perfect · Ghi chú ngữ pháp",
                      "Study planner · Kế hoạch học tập",
                    ].map((title, i) => (
                      <div className="assignment-row" key={title}>
                        <div className="assignment-link">
                          <span className="icon-box">
                            <FolderOpen size={20} />
                          </span>
                          <h3>{title}</h3>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setToast(
                              `Tài liệu mẫu: ${title}. Nội dung minh họa sẽ được bổ sung sau khi chốt giao diện.`,
                            );
                          }}
                        >
                          Xem tài liệu
                        </Button>
                      </div>
                    ))}
                  </section>
                ) : (
                  <section className="card">
                    <span className="icon-box">
                      <Headphones />
                    </span>
                    <h2 className="mt-4">ECORP luôn đồng hành cùng bạn</h2>
                    <p className="mt-3">
                      Bạn cần hỗ trợ về lớp học hoặc bài tập? Gửi nội dung để
                      trải nghiệm giao diện hỗ trợ.
                    </p>
                    <form
                      className="mt-5 space-y-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setToast(
                          "Đã ghi nhận nội dung trong bản demo. Không có tin nhắn nào được gửi.",
                        );
                      }}
                    >
                      <label>
                        Nội dung cần hỗ trợ
                        <textarea
                          required
                          placeholder="Chia sẻ điều bạn cần hỗ trợ…"
                        />
                      </label>
                      <Button>Gửi yêu cầu mẫu</Button>
                    </form>
                  </section>
                )}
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
