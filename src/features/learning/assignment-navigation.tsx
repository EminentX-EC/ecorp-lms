"use client";
import { LessonOutline, type OutlineLesson } from "./lesson-outline";
import {
  PendingStudyPath,
  RememberClass,
} from "@/features/portal/student-class";
import { ContentLoader } from "@/components/loading";
import { useRef, useContext, type ComponentProps, type ReactNode } from "react";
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
  previewBase,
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
  previewBase?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const teacher = mode === "teacher";
  const classHref = teacher
    ? `/teacher/classes/${courseId}?tab=assignments`
    : `/courses/${courseId}`;
  const content = previewBase
    ? `${previewBase}&preview=${sessionId}`
    : `/courses/${courseId}/lessons/${sessionId}`;
  return (
    <>
      <div className="assignment-navigation">
        <div
          role="navigation"
          className="assignment-breadcrumb"
          aria-label="Đường dẫn bài học"
        >
          <PortalLink
            href={previewBase ?? (teacher ? "/teacher/classes" : "/courses")}
          >
            {previewBase ? "Đào tạo" : courseTitle}
          </PortalLink>
          <ChevronRight size={12} />
          {previewBase ? (
            <span>{courseTitle} · Xem như học viên</span>
          ) : (
            <PortalLink href={classHref}>{className}</PortalLink>
          )}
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
              <PortalLink
                href={
                  previewBase
                    ? `${content}&exercise=1`
                    : `/assignments/${assignmentId}`
                }
              >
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
          {...{ courseId, sessionId, lessons, assignmentId, previewBase }}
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

export function StudentPlayer({
  children,
  ...nav
}: ComponentProps<typeof AssignmentNavigation> & { children: ReactNode }) {
  const pending = useContext(PendingStudyPath);
  const reading = pending
    ? pending.startsWith("/courses/")
    : nav.active === "content";
  const target = pending?.split("/").pop();
  const lesson =
    pending &&
    nav.lessons.find((item) =>
      reading
        ? pending.startsWith("/courses/" + nav.courseId + "/") &&
          item.id === target
        : item.exercises?.some((t) => t.id === target),
    );
  if (pending && !lesson) return <ContentLoader />;
  const current = lesson
    ? {
        sessionId: lesson.id,
        number: lesson.number,
        title: lesson.title,
        assignmentId: reading
          ? lesson.exercises?.find((t) => !t.locked)?.id
          : target,
      }
    : {};
  return (
    <div
      className={
        reading
          ? "assignment-page assignment-player lesson-content-page"
          : "assignment-page assignment-player"
      }
    >
      {!nav.previewBase && <RememberClass id={nav.courseId} />}
      <AssignmentNavigation
        {...nav}
        {...current}
        active={reading ? "content" : "exercise"}
      />
      {pending ? (
        <div className="study-loading">
          <ContentLoader
            label={reading ? "Đang mở bài học" : "Đang mở bài tập"}
          />
        </div>
      ) : (
        children
      )}
    </div>
  );
}
