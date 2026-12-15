"use client";
import { LessonOutline, type OutlineLesson } from "./lesson-outline";
import { useRef } from "react";
import { BookOpen, ClipboardList, List, X, ChevronRight } from "lucide-react";
import "./persisted-lesson.css";
import "./lesson-content.css";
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
  active = "exercise",
  assignmentId,
  answerKey = false,
}: {
  courseId: string;
  courseTitle: string;
  className: string;
  sessionId: string;
  number: number;
  title: string;
  lessons: OutlineLesson[];
  mode?: "student" | "teacher";
  active?: "content" | "exercise";
  assignmentId?: string;
  answerKey?: boolean;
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
        <div
          role="navigation"
          className="assignment-breadcrumb"
          aria-label="Đường dẫn bài học"
        >
          <PortalLink href={teacher ? "/teacher/classes" : "/courses"}>
            {courseTitle}
          </PortalLink>
          <ChevronRight size={12} />
          <PortalLink href={classHref}>{className}</PortalLink>
          <ChevronRight size={12} />
          <h1 className="lesson-breadcrumb-title" aria-current="page">
            Lesson {number}: {title}
          </h1>
        </div>
        <div className="assignment-controls">
          <div className="assignment-tabs">
            {active === "content" ? (
              <span className="selected" aria-current="page">
                <BookOpen size={17} />
                Nội dung
              </span>
            ) : teacher ? (
              <button disabled>
                <BookOpen size={17} />
                Nội dung
              </button>
            ) : (
              <PortalLink href={content}>
                <BookOpen size={17} />
                Nội dung
              </PortalLink>
            )}
            {active === "exercise" ? (
              <span className="selected" aria-current="page">
                <ClipboardList size={17} />
                Bài tập
              </span>
            ) : assignmentId ? (
              <PortalLink href={`/assignments/${assignmentId}`}>
                <ClipboardList size={17} />
                Bài tập
              </PortalLink>
            ) : (
              <button disabled>
                <ClipboardList size={17} />
                Bài tập
              </button>
            )}
          </div>
          {teacher && (
            <button
              className="assignment-lesson-list"
              onClick={() => ref.current?.showModal()}
            >
              <List size={17} />
              Danh sách bài học
            </button>
          )}
        </div>
      </div>
      {!teacher ? (
        <LessonOutline
          {...{ courseId, sessionId, lessons, assignmentId }}
          reading={active === "content"}
        />
      ) : (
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
              !s.assignmentId ? (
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
                  href={`/teacher/assignments/${s.assignmentId}/preview${answerKey ? "?key=1" : ""}`}
                  prefetch={answerKey ? false : undefined}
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
      )}
    </>
  );
}
