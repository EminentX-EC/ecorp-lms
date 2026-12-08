"use client";
import { PortalLink } from "@/features/portal/portal-link";

import { useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
  Users,
  HeartHandshake,
  CalendarCheck,
} from "lucide-react";
import type { TeacherClassSummary } from "./teacher-data";
import { pageItems } from "./attention";
import { learningPathColor } from "@/features/portal/presentation";
export function TeacherProfileClasses({
  classes,
  management = false,
}: {
  classes: TeacherClassSummary[];
  management?: boolean;
}) {
  const [page, setPage] = useState(1);
  const current = pageItems(
    classes.filter((c) => !c.ended),
    page,
    3,
  );
  return (
    <section className="student-card profile-my-courses">
      <div className="reference-card-heading">
        <h2>
          <span className="reference-heading-icon">
            {management ? <HeartHandshake /> : <BookOpen />}
          </span>
          {management ? "Chăm sóc & Điểm danh" : "Lớp đang dạy"}
        </h2>
        <PortalLink href="/teacher/classes" aria-label="Xem tất cả lớp học">
          <ChevronRight />
        </PortalLink>
      </div>
      {current.items.map((c) => (
        <div
          className="profile-course teacher-profile-course"
          data-track={learningPathColor(c.track)}
          data-class-track={learningPathColor(c.track)}
          key={c.id}
        >
          <span className="profile-course-symbol">
            <BookOpen />
          </span>
          <div className="teacher-profile-course-details">
            <strong>{c.code}</strong>
            <p>
              <Layers size={14} aria-hidden="true" />
              <span>
                {c.track} | {c.course}
              </span>
            </p>
            <small>
              <Users size={14} aria-hidden="true" />
              <span>{c.students} học viên</span>
            </small>
          </div>
          {management ? (
            <div className="profile-class-actions">
              <PortalLink
                className="portal-round-arrow"
                href={`/teacher/classes/${c.id}?tab=care`}
                aria-label={`Chăm sóc lớp ${c.code}`}
                title="Chăm sóc học viên"
              >
                <HeartHandshake size={17} />
              </PortalLink>
              <PortalLink
                className="portal-round-arrow"
                href={`/teacher/classes/${c.id}?tab=attendance`}
                aria-label={`Chuyên cần lớp ${c.code}`}
                title="Xem điểm danh"
              >
                <CalendarCheck size={17} />
              </PortalLink>
            </div>
          ) : (
            <>
              {" "}
              <PortalLink
                href={`/teacher/classes/${c.id}`}
                aria-label={`Vào lớp ${c.code}`}
              >
                <ChevronRight />
              </PortalLink>
            </>
          )}
        </div>
      ))}
      {!current.items.length && (
        <p className="live-empty">Chưa có lớp được phân công.</p>
      )}
      {current.pages > 1 && (
        <nav
          className="teacher-pagination"
          aria-label={
            management ? "Phân trang lớp phụ trách" : "Phân trang lớp đang dạy"
          }
        >
          <button
            disabled={current.page === 1}
            onClick={() => setPage(current.page - 1)}
            aria-label="Trang trước"
          >
            <ChevronLeft size={17} />
          </button>
          <span aria-live="polite">
            {current.page}/{current.pages}
          </span>
          <button
            disabled={current.page === current.pages}
            onClick={() => setPage(current.page + 1)}
            aria-label="Trang sau"
          >
            <ChevronRight size={17} />
          </button>
        </nav>
      )}
    </section>
  );
}
