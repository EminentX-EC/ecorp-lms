"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Layers,
  List,
  Play,
  Search,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseThumbnail } from "./course-thumbnail";
import "./course-pages.css";
export type LessonTab = "content" | "practice";
export const courseLessons = [
  "Who are you?",
  "People around me",
  "My everyday life",
  "Home sweet home",
  "Time for something new",
  "Food & good company",
  "Around the city",
  "Places to discover",
  "Stories from the past",
  "A world of experiences",
  "Plans & possibilities",
  "Learning together",
  "Ideas & opinions",
  "Let’s talk about it",
  "Your next chapter",
];
type CourseTrack = "ielts" | "communication" | "toeic";

export const pastCourses: { title: string; level: string; score: string; track?: CourseTrack }[] = [
  { title: "Level 1: Elementary", level: "Level 1", score: "7.9", track: "communication" },
  { title: "Level 0: Starter", level: "Level 0", score: "8.1", track: "communication" },
  { title: "Level 2: Pre-Intermediate", level: "Level 2", score: "7.6", track: "communication" },
];
function Breadcrumb({
  onBack,
  children,
}: {
  onBack: () => void;
  children?: React.ReactNode;
}) {
  return (
    <nav className="course-breadcrumb" aria-label="Đường dẫn khóa học">
      <button onClick={onBack}>Khóa học của tôi</button>
      {children && (
        <>
          <ChevronRight size={13} />
          <span>{children}</span>
        </>
      )}
    </nav>
  );
}
export function MyCourses({
  initialFilter = "current",
  onOpenCourse,
  onOpenLesson,
}: {
  initialFilter?: "current" | "past";
  onOpenCourse: () => void;
  onOpenLesson: (tab: LessonTab, lesson?: 1 | 2) => void;
}) {
  const [filter, setFilter] = useState(initialFilter);
  const [query, setQuery] = useState("");
  const normalize = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  return (
    <div className="course-page">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <BookOpen />
        </span>
        <div>

          <h1>Khóa học của tôi</h1>
          <p>Từng bài học nhỏ, từng bước tiến xa hơn.</p>
        </div>
      </div>
      <section className="course-resume student-card">
        <div className="course-resume-copy">
          <span className="course-kicker">
            <span /> HÀNH TRÌNH ĐANG TIẾP DIỄN
          </span>
          <h2>Hôm nay, mình học gì?</h2>
          <p>Tiếp tục Lesson 1 và luyện tập theo nhịp của bạn.</p>
          <div className="course-resume-lesson">
            <span className="course-resume-number">01</span>
            <div>
              <strong>Who are you?</strong>
              <span>IELTS Foundation · Nội dung & bài tập</span>
            </div>
          </div>
          <Button onClick={() => onOpenLesson("content")}>
            <Play size={16} />
            Tiếp tục học
            <ArrowRight size={17} />
          </Button>
        </div>
        <div className="course-resume-art">
          <CourseThumbnail title="IELTS Foundation" />
          <span className="course-art-caption">
            With ECORP, be your better version.
          </span>
        </div>
      </section>
      <div className="student-toolbar course-list-toolbar">
        <div className="student-filter-group" aria-label="Lọc khóa học">
          <button
            aria-pressed={filter === "current"}
            onClick={() => setFilter("current")}
          >
            Đang học <span>1</span>
          </button>
          <button
            aria-pressed={filter === "past"}
            onClick={() => setFilter("past")}
          >
            Đã kết thúc <span>3</span>
          </button>
        </div>
        <label className="student-search">
          <Search size={18} />
          <span className="sr-only">Tìm khóa học</span>
          <input
            type="search"
            placeholder="Tìm khóa học"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="course-catalog">
        {filter === "current" &&
        normalize("IELTS Foundation").includes(normalize(query)) ? (
          <article className="student-card course-catalog-card">
            <button
              className="course-cover-button"
              onClick={onOpenCourse}
              aria-label="Vào khóa IELTS Foundation"
            >
              <CourseThumbnail title="IELTS Foundation" />
            </button>
            <div className="course-catalog-body">
              <div className="course-card-labels">
                <span className="student-chip">IELTS</span>
                <span className="course-status">
                  <span />
                  Đang học
                </span>
              </div>
              <h2>IELTS Foundation</h2>
              <p>Xây nền tảng vững vàng, tự tin chinh phục tiếng Anh.</p>
              <div className="course-card-meta">
                <span>
                  <Layers size={15} />
                  15 Lesson
                </span>
                <span>
                  <UserRound size={15} />
                  Ms. Lan Anh
                </span>
              </div>
              <div className="course-card-bottom">
                <span>Lớp IELTS F24.11</span>
                <button className="course-link" onClick={onOpenCourse}>
                  Vào khóa học
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          </article>
        ) : filter === "past" ? (
          pastCourses
            .filter((c) => normalize(c.title).includes(normalize(query)))
            .map((c) => (
              <article
                className="student-card course-catalog-card"
                key={c.title}
              >
                <div className="course-cover-button">
                  <CourseThumbnail title={c.title} />
                </div>
                <div className="course-catalog-body">
                  <div className="course-card-labels">
                    <span className="student-chip">{c.level}</span>
                    <span className="course-status complete">
                      <CheckCircle2 size={13} />
                      Đã kết thúc
                    </span>
                  </div>
                  <h2>{c.title}</h2>
                  <p>Một chặng đường đã qua, thêm một bước tiến mới.</p>
                  <div className="course-card-bottom">
                    <span>
                      Điểm tổng kết <strong>{c.score}</strong>
                    </span>
                    <span className="course-demo-note">
                      Chưa dựng nội dung demo
                    </span>
                  </div>
                </div>
              </article>
            ))
        ) : null}
      </div>
      {((filter === "current" &&
        !normalize("IELTS Foundation").includes(normalize(query))) ||
        (filter === "past" &&
          !pastCourses.some((c) =>
            normalize(c.title).includes(normalize(query)),
          ))) && (
        <div className="student-card course-empty">
          <Search />
          <h2>Chưa tìm thấy khóa học</h2>
          <p>Thử tìm bằng một từ khóa khác nhé.</p>
        </div>
      )}
      <p className="course-sample-caption">
        Thông tin khóa học và tiến độ trong bản demo là dữ liệu minh họa.
      </p>
    </div>
  );
}
export function CourseDetail({
  onBack,
  onOpenLesson,
}: {
  onBack: () => void;
  onOpenLesson: (tab: LessonTab, lesson?: 1 | 2) => void;
}) {
  const [opened, setOpened] = useState<number | null>(0);
  return (
    <div className="course-page course-detail-page">
      <Breadcrumb onBack={onBack}>IELTS Foundation</Breadcrumb>
      <header className="course-detail-hero">
        <div>
          <h1>IELTS Foundation</h1>
          <div className="course-hero-meta">
            <span>
              <Layers size={16} />
              15 Lesson
            </span>
            <span>
              <UserRound size={16} />
              Ms. Lan Anh
            </span>
            <span className="course-status">
              <span />
              Đang học
            </span>
          </div>
        </div>
      </header>
      <div className="course-detail-layout">
        <section className="student-card course-curriculum">
          <div className="course-curriculum-heading">
            <div>
              <h2>Nội dung khóa học</h2>
            </div>
            <span className="student-chip">15 bài đã mở</span>
          </div>
          <p className="course-curriculum-intro">
            Chọn bài học để đọc kiến thức và thực hành bài tập.
          </p>
          <div className="course-demo-banner">
            <BookOpen size={17} />
            <p>
              Bản demo có nội dung <strong>Lesson 1 và 2</strong>. Lesson 3–15 minh
              họa cấu trúc lộ trình.
            </p>
          </div>
          <div className="course-lesson-list">
            {courseLessons.map((title, i) => (
              <article
                className={`course-lesson ${opened === i ? "is-open" : ""}`}
                key={title}
              >
                <button
                  className="course-lesson-toggle"
                  onClick={() => setOpened(opened === i ? null : i)}
                  aria-expanded={opened === i}
                  aria-controls={`course-lesson-${i}`}
                >
                  <span className="course-lesson-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="course-lesson-copy">
                    <strong>{title}</strong>
                    <span>
                      Lesson {i + 1} ·{" "}
                      {i < 2
                        ? "Reading, Listening & Writing" : "Nội dung & bài tập mẫu"}
                    </span>
                  </span>
                  <span className="course-lesson-access">Đã mở</span>
                  <ChevronDown size={18} />
                </button>
                {opened === i && (
                  <div
                    className="course-lesson-parts"
                    id={`course-lesson-${i}`}
                  >
                    <div>
                      <BookOpen size={17} />
                      <span>Nội dung bài học</span>
                      {i < 2 ? (<button onClick={() => onOpenLesson("content", i === 0 ? 1 : 2)}>
                          Vào học
                          <ChevronRight size={16} />
                        </button>
                      ) : (
                        <small>Chưa dựng demo</small>
                      )}
                    </div>
                    <div>
                      <ClipboardList size={17} />
                      <span>
                        Bài tập{" "}
                        {i < 2 && <small>{"3 Part · 31 câu hỏi"}</small>}
                      </span>
                      {i < 2 ? (<button onClick={() => onOpenLesson("practice", i === 0 ? 1 : 2)}>
                          Làm bài
                          <ChevronRight size={16} />
                        </button>
                      ) : (
                        <small>Chưa dựng demo</small>
                      )}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
        <aside className="course-detail-aside">
          <section className="student-card course-introduction">
            <span className="student-page-symbol">
              <GraduationCap />
            </span>
            <h2>Giới thiệu khóa học</h2>
            <div lang="en">
              <p>
                IELTS Foundation builds the core English skills needed for your
                IELTS journey.
              </p>
              <p>
                Strengthen your vocabulary and grammar through clear, practical
                lessons.
              </p>
            </div>
          </section>
          <section className="student-card course-class-card">
            <h2 className="course-class-heading"><span className="student-page-symbol"><GraduationCap aria-hidden /></span>Thông tin lớp học</h2>
            <dl>
              <div>
                <dt>Lớp</dt>
                <dd>IELTS F24.11</dd>
              </div>
              <div>
                <dt>Giáo viên</dt>
                <dd>Ms. Lan Anh</dd>
              </div>
              <div>
                <dt>Chương trình</dt>
                <dd>IELTS Foundation</dd>
              </div>
              <div>
                <dt>Số bài học</dt>
                <dd>15 Lesson</dd>
              </div>
            </dl>
          </section>
          <p className="course-aside-motto">
            With ECORP,
            <br />
            <strong>be your better version.</strong>
          </p>
        </aside>
      </div>
    </div>
  );
}
export function LessonNavigation({
  lesson = 1,
  onOpenLesson,
}: {
  lesson?: 1 | 2;
  onOpenLesson: (tab: LessonTab, lesson?: 1 | 2) => void;
}) {
  const [show, setShow] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (show) dialog.current?.showModal();
    else dialog.current?.close();
  }, [show]);
  return (
    <>
      <div className="course-player-navigation">
        <button onClick={() => setShow(true)}>
          <List size={17} />
          Danh sách bài học
        </button>
      </div>
      <dialog
        ref={dialog}
        className="course-lesson-dialog"
        aria-labelledby="course-drawer-title"
        onCancel={() => setShow(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setShow(false);
        }}
      >
        <header>
          <div>
            <span className="student-eyebrow">IELTS FOUNDATION</span>
            <h2 id="course-drawer-title">Danh sách bài học</h2>
            <p>15 Lesson · Tất cả đã mở</p>
          </div>
          <button
            aria-label="Đóng danh sách bài học"
            onClick={() => setShow(false)}
          >
            <X size={20} />
          </button>
        </header>
        {preview !== null && (
          <p className="course-drawer-message" role="status">
            Lesson {preview + 1} đã mở. Bản demo hiện chỉ dựng nội dung Lesson
            1 và 2.
          </p>
        )}
        <div className="course-drawer-list">
          {courseLessons.map((title, i) => (
            <button
              key={title}
              className={i === lesson - 1 ? "current" : ""}
              aria-current={i === lesson - 1 ? "page" : undefined}
              onClick={() => {
                if (i < 2) {
                  setShow(false);
                  if (i !== lesson - 1) onOpenLesson("practice", i === 0 ? 1 : 2);
                } else setPreview(i);
              }}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              <span>
                <strong>{title}</strong>
                <small>{i === lesson - 1 ? "Đang xem" : i < 2 ? "Có bài tập" : "Đã mở · Chưa dựng demo"}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
