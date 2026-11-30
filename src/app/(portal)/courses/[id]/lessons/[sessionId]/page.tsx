import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ClipboardList, LockKeyhole } from "lucide-react";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export default async function LessonContent({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const { id, sessionId } = await params;
  const data = await loadStudentDashboard("courses");
  const c = data.courses.find((c) => c.id === id);
  const s = c?.sessions.find((s) => s.id === sessionId);
  if (!c || !s || s.number !== 1) notFound();
  const tasks = data.tasks.filter((t) => t.sessionId === s.id);
  return (
    <div className="course-page portal-review">
      <nav className="course-breadcrumb">
        <Link href={`/courses/${c.id}`}>← {c.title}</Link>
        <span>Lesson {s.number}</span>
      </nav>
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <BookOpen />
        </span>
        <div>
          <h1>{s.title}</h1>
          <p>Nội dung bài học · Ôn luyện tự chọn</p>
        </div>
      </div>
      <div className="student-card">
        <h2>Reading, Listening &amp; Writing</h2>
        <p className="live-demo-notice">
          Minh họa ôn luyện Lesson 1 · Việc đọc không tạo điểm hoặc đánh dấu
          hoàn thành bài tập.
        </p>
        <h3>Reading: Global Warming</h3>
        <p>
          Read for the main idea before looking for specific details. Use
          surrounding words to understand unfamiliar vocabulary, and check each
          answer against the passage.
        </p>
        <h3>Listening: A guided tour</h3>
        <p>
          Read the questions before listening. Pay attention to names, numbers
          and directions; check the spelling of the words you write.
        </p>
        <h3>Writing: Describe a chart</h3>
        <p>
          Introduce the chart, give an overview of the main trends, then compare
          key details in two body paragraphs. Use clear comparisons and support
          them with figures.
        </p>
      </div>
      <section className="student-card">
        <h2>
          <ClipboardList size={20} /> Bài tập Lesson 1
        </h2>
        {tasks.map((t) =>
          t.status === "locked" ? (
            <span key={t.id} className="portal-locked">
              <LockKeyhole size={16} />
              Locked
            </span>
          ) : (
            <Link
              key={t.id}
              className="portal-lesson-button"
              href={`/assignments/${t.id}`}
            >
              {t.submitted ? "Xem bài làm" : "Làm bài"}
            </Link>
          ),
        )}
      </section>
    </div>
  );
}
