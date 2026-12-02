"use client";
import { useRef } from "react";
import { BookOpen, ClipboardList, List, X, ChevronRight } from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
export function AssignmentNavigation({
  courseId,
  courseTitle,
  className,
  sessionId,
  number,
  title,
  lessons,
  mode = "student",
}: {
  courseId: string;
  courseTitle: string;
  className: string;
  sessionId: string;
  number: number;
  title: string;
  lessons: {
    id: string;
    number: number;
    title: string;
    assignmentId?: string;
  }[];
  mode?: "student" | "teacher";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const teacher = mode === "teacher";
  const classHref = teacher
    ? `/teacher/classes/${courseId}?tab=assignments`
    : `/courses/${courseId}`;
  const content = `/courses/${courseId}/lessons/${sessionId}`;
  return (
    <>
      <div className="assignment-navigation">
        <nav className="assignment-breadcrumb" aria-label="Đường dẫn bài học">
          <PortalLink href={teacher ? "/teacher" : "/courses"}>
            {courseTitle}
          </PortalLink>
          <ChevronRight size={12} />
          <PortalLink href={classHref}>{className}</PortalLink>
          <ChevronRight size={12} />
          <strong>
            Lesson {String(number).padStart(2, "0")}: {title}
          </strong>
        </nav>
        <div className="assignment-controls">
          <div className="assignment-tabs">
            {!teacher && number === 1 ? (
              <PortalLink href={content}>
                <BookOpen size={17} />
                Nội dung bài học
              </PortalLink>
            ) : (
              <button disabled>
                <BookOpen size={17} />
                Nội dung bài học
              </button>
            )}
            <span className="selected" aria-current="page">
              <ClipboardList size={17} />
              Exercises
            </span>
          </div>
          <button
            className="assignment-lesson-list"
            onClick={() => ref.current?.showModal()}
          >
            <List size={17} />
            Danh sách bài học
          </button>
        </div>
      </div>
      <dialog
        ref={ref}
        className="care-dialog assignment-lessons-dialog"
        aria-label="Danh sách bài học"
      >
        <header>
          <List />
          <div>
            <h2>Danh sách bài học</h2>
            <p>
              {className} | {courseTitle}
            </p>
          </div>
          <button
            aria-label="Đóng danh sách bài học"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </header>
        <div className="assignment-lesson-links">
          {lessons.map((s) =>
            teacher && !s.assignmentId ? (
              <span
                key={s.id}
                className="assignment-lesson-unavailable"
                aria-disabled="true"
              >
                Lesson {s.number} · {s.title}
              </span>
            ) : (
              <PortalLink
                key={s.id}
                href={
                  teacher
                    ? `/teacher/assignments/${s.assignmentId}/preview`
                    : s.number === 1
                      ? `/courses/${courseId}/lessons/${s.id}`
                      : `/courses/${courseId}#lesson-${s.number}`
                }
                aria-current={s.id === sessionId ? "page" : undefined}
                onClick={() => ref.current?.close()}
              >
                <span>
                  Lesson {s.number} · {s.title}
                </span>
                <ChevronRight size={16} />
              </PortalLink>
            ),
          )}
        </div>
      </dialog>
    </>
  );
}
