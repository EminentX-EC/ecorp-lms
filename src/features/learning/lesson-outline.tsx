"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ClipboardList,
  LockKeyhole,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import "./lesson-outline.css";

export type OutlineLesson = {
  id: string;
  number: number;
  title: string;
  assignmentId?: string;
  exercises?: { id: string; locked: boolean; title: string }[];
};

export function LessonOutline({
  courseId,
  sessionId,
  lessons,
  reading,
  assignmentId,
}: {
  courseId: string;
  sessionId: string;
  lessons: OutlineLesson[];
  reading: boolean;
  assignmentId?: string;
}) {
  const [wide, setWide] = useState(reading);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(sessionId);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    if (mobileOpen) mobileToggle.current?.focus();
    else toggle.current?.focus();
    setMobileOpen(false);
    if (!reading) setWide(false);
  }, [mobileOpen, reading]);
  useEffect(() => {
    setWide(reading);
    setExpanded(sessionId);
    setMobileOpen(false);
    const el = panel.current?.querySelector<HTMLElement>(
      '[data-current="true"]',
    );
    if (el && panel.current)
      panel.current.scrollTop = Math.max(0, el.offsetTop - 90);
  }, [reading, sessionId, assignmentId]);
  useEffect(() => {
    if (!mobileOpen && (reading || !wide)) return;
    if (mobileOpen) toggle.current?.focus();
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    function outside(e: PointerEvent) {
      if (
        e.target instanceof Node &&
        !panel.current?.contains(e.target) &&
        !mobileToggle.current?.contains(e.target)
      )
        close();
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
    };
  }, [mobileOpen, wide, reading, close]);

  const open = wide || mobileOpen;
  return (
    <div className="lesson-rail" data-wide={wide} data-mobile={mobileOpen}>
      <button
        ref={mobileToggle}
        type="button"
        className="outline-mobile"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        <PanelLeftOpen size={17} />
        Mục lục
      </button>
      <div
        className="lesson-outline"
        ref={panel}
        role="navigation"
        aria-label="Mục lục khóa học"
      >
        <button
          ref={toggle}
          className="outline-toggle"
          type="button"
          aria-expanded={open}
          aria-label={open ? "Thu gọn mục lục" : "Mở mục lục"}
          onClick={() => (mobileOpen ? close() : setWide(!wide))}
        >
          {open ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          <span>Nội dung khóa học</span>
        </button>
        {lessons.map((lesson) => {
          const current = lesson.id === sessionId;
          const selected = expanded === lesson.id;
          const label = "Lesson " + lesson.number + ": " + lesson.title;
          return (
            <div
              key={lesson.id}
              className="outline-item"
              data-current={current}
            >
              <button
                type="button"
                title={label}
                aria-label={label}
                aria-expanded={open && selected}
                onClick={() => {
                  setExpanded(open && selected ? null : lesson.id);
                  if (!mobileOpen) setWide(true);
                }}
              >
                <b>{String(lesson.number).padStart(2, "0")}</b>
                <span>{lesson.title}</span>
                <ChevronDown size={15} />
              </button>
              {open && selected && (
                <div className="outline-links">
                  <PortalLink
                    href={`/courses/${courseId}/lessons/${lesson.id}`}
                    aria-current={current && reading ? "page" : undefined}
                  >
                    <BookOpen size={15} />
                    Bài học
                  </PortalLink>
                  {lesson.exercises?.map((task) => {
                    const text =
                      lesson.exercises?.length === 1 ? "Bài tập" : task.title;
                    return task.locked ? (
                      <span key={task.id} aria-disabled="true">
                        <LockKeyhole size={14} />
                        {text} chưa mở
                      </span>
                    ) : (
                      <PortalLink
                        key={task.id}
                        href={`/assignments/${task.id}`}
                        aria-current={
                          !reading && task.id === assignmentId
                            ? "page"
                            : undefined
                        }
                      >
                        <ClipboardList size={15} />
                        {text}
                      </PortalLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
