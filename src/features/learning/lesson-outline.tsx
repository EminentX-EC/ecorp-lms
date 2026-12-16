"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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
  previewBase,
}: {
  courseId: string;
  sessionId: string;
  lessons: OutlineLesson[];
  reading: boolean;
  assignmentId?: string;
  previewBase?: string;
}) {
  const [wide, setWide] = useState(reading);
  const [peek, setPeek] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const cancelHover = useCallback(() => {
    clearTimeout(hoverTimer.current);
    setPeek(false);
  }, []);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(sessionId);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const mobileToggle = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    cancelHover();
    if (mobileOpen) mobileToggle.current?.focus();
    else toggle.current?.focus();
    setMobileOpen(false);
    if (!reading) setWide(false);
  }, [mobileOpen, reading, cancelHover]);
  useLayoutEffect(() => {
    cancelHover();
    setWide(reading);
    setExpanded(sessionId);
    setMobileOpen(false);
    return () => clearTimeout(hoverTimer.current);
  }, [reading, sessionId, assignmentId, cancelHover]);
  useLayoutEffect(() => {
    const el = panel.current?.querySelector<HTMLElement>(
      '[data-current="true"]',
    );
    if (el && panel.current) {
      const box = panel.current;
      if (
        el.offsetTop < box.scrollTop + 50 ||
        el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight
      )
        box.scrollTop = Math.max(0, el.offsetTop - 90);
    }
  }, [reading, sessionId, assignmentId]);
  useEffect(() => {
    if (!mobileOpen && !peek && (reading || !wide)) return;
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
  }, [mobileOpen, wide, reading, close, peek]);

  const open = wide || mobileOpen || peek;
  return (
    <div
      className="lesson-rail"
      data-wide={wide || peek}
      data-peek={peek}
      data-mobile={mobileOpen}
    >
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
        onPointerEnter={(e) => {
          if (
            wide ||
            mobileOpen ||
            e.pointerType !== "mouse" ||
            !window.matchMedia("(min-width:901px) and (hover:hover)").matches
          )
            return;
          clearTimeout(hoverTimer.current);
          hoverTimer.current = setTimeout(() => setPeek(true), 110);
        }}
        onPointerLeave={cancelHover}
        role="navigation"
        aria-label="Mục lục khóa học"
      >
        <button
          ref={toggle}
          className="outline-toggle"
          type="button"
          aria-expanded={open}
          aria-label={open ? "Thu gọn mục lục" : "Mở mục lục"}
          onClick={() => {
            if (mobileOpen || peek) close();
            else {
              cancelHover();
              setWide(!wide);
            }
          }}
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
                  if (!mobileOpen && !peek) {
                    cancelHover();
                    setWide(true);
                  }
                }}
              >
                <b>{String(lesson.number).padStart(2, "0")}</b>
                <span>{lesson.title}</span>
                <ChevronDown size={15} />
              </button>
              {open && selected && (
                <div className="outline-links">
                  <PortalLink
                    href={
                      previewBase
                        ? `${previewBase}&preview=${lesson.id}`
                        : `/courses/${courseId}/lessons/${lesson.id}`
                    }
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
                        href={
                          previewBase
                            ? `${previewBase}&preview=${lesson.id}&exercise=1`
                            : `/assignments/${task.id}`
                        }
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
