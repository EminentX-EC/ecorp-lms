"use client";
import { useState, useEffect, useRef } from "react";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  Megaphone,
  Pause,
  Play,
  TriangleAlert,
} from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { noticeHref } from "./sender";
import { sidebarNoticeTitle, type NoticeItem } from "./feed";
import "./notice-stack.css";

export type SystemCard = {
  title: string;
  text: string;
  href: string;
  alert?: boolean;
};
export function NoticePanel({
  notices,
  system = [],
  student = false,
  dashboard = false,
}: {
  notices: NoticeItem[];
  system?: SystemCard[];
  student?: boolean;
  dashboard?: boolean;
}) {
  const cards = [
    ...system.map((n) => ({
      ...n,
      kind: n.alert ? "sale" : "consult",
      Icon: n.alert ? TriangleAlert : CalendarDays,
      label: "Hệ thống",
    })),
    ...notices.map((n) => ({
      title: sidebarNoticeTitle(n),
      text: n.text,
      label:
        n.source === "Academic Dept"
          ? "Academic"
          : n.source === "Teacher"
            ? "Giáo viên"
            : "ECORP",
      kind:
        n.source === "Academic Dept"
          ? "manager"
          : n.source === "Teacher"
            ? "consult"
            : "company",
      Icon: n.source === "Academic Dept" ? GraduationCap : Megaphone,
      href:
        noticeHref(n, student ? "student" : "teacher") +
        (student
          ? "&notice=" + encodeURIComponent(n.id ?? "system:" + n.publishedAt)
          : ""),
    })),
  ];
  const [index, setIndex] = useState(0);
  const [paused, pause] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const start = useRef<number | null>(null);
  const count = cards.length;
  const active = index % Math.max(1, count);
  const card = cards[active];
  const move = (step: number) => setIndex((i) => (i + step + count) % count);
  useEffect(() => {
    if (count < 2 || paused || hover || focus) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % count);
    }, 7000);
    return () => clearInterval(timer);
  }, [count, paused, hover, focus, index]);
  return (
    <section
      id={dashboard ? "notices" : undefined}
      className={
        "lms-notices " +
        (dashboard
          ? "panel blockPanel"
          : student
            ? "card"
            : "teacher-card teacher-panel")
      }
      onPointerEnter={(e) => setHover(e.pointerType === "mouse")}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => setFocus(e.target.matches(":focus-visible"))}
      onBlur={() => setFocus(false)}
    >
      <h2>
        <Bell size={18} />
        Thông báo
      </h2>
      {card ? (
        <div
          className="notice-stack"
          data-single={count === 1 ? "" : undefined}
        >
          <div
            className="notice-stack-stage"
            onPointerDown={(e) => {
              start.current = e.clientX;
            }}
            onPointerCancel={() => {
              start.current = null;
            }}
            onPointerUp={(e) => {
              const dx = e.clientX - (start.current ?? e.clientX);
              start.current = null;
              if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
            }}
          >
            <article
              key={active}
              className={"notice-stack-card notice-stack-" + card.kind}
            >
              <div className="notice-card-heading">
                <span className="notice-stack-icon">
                  <card.Icon />
                </span>
                <span className="notice-source">{card.label}</span>
              </div>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
              <PortalLink className="notice-stack-link" href={card.href}>
                Xem chi tiết <ChevronRight />
              </PortalLink>
            </article>
          </div>
          {count > 1 && (
            <div className="notice-stack-controls">
              <button
                type="button"
                className="notice-stack-step"
                aria-label={paused ? "Tự chuyển tin" : "Tạm dừng"}
                onClick={() => {
                  setFocus(false);
                  pause(!paused);
                }}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                className="notice-stack-step"
                data-stack-step="-1"
                aria-label="Tin trước"
                onClick={() => move(-1)}
              >
                <ChevronRight />
              </button>
              <span className="notice-stack-position">
                {active + 1}/{count}
              </span>
              <button
                type="button"
                className="notice-stack-step"
                aria-label="Tin sau"
                onClick={() => move(1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      ) : (
        <p>Chưa có thông báo.</p>
      )}
    </section>
  );
}
