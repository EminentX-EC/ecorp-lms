"use client";
import { useState } from "react";
import {
  TriangleAlert,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import type { ClassOverviewData } from "./overview-model";
import type { CareStudent } from "./care-model";
import { CareDialog } from "./care-dialog";
import { ClassTabLink } from "./class-tabs";
import { avatarInitials } from "@/features/portal/presentation";
export function OverviewFollowUp({
  records,
  classId,
  className,
  students,
}: {
  records: ClassOverviewData["followUp"];
  classId: string;
  className: string;
  students: CareStudent[];
}) {
  const [page, setPage] = useState(0),
    size = 6,
    pages = Math.max(1, Math.ceil(records.length / size)),
    current = Math.min(page, pages - 1);
  return (
    <section
      className="teacher-card overview-follow-up"
      aria-label="Học viên cần theo dõi"
    >
      <header>
        <span className="overview-follow-icon">
          <TriangleAlert size={22} />
        </span>
        <div>
          <h3>Cần theo dõi</h3>
          <p>Theo dõi và hỗ trợ từng học viên</p>
        </div>
        <span className="overview-follow-total">{records.length} học viên</span>
      </header>
      {records.length === 0 ? (
        <div className="overview-empty">
          <CheckCircle2 size={28} />
          <p>Chưa ghi nhận học viên cần theo dõi.</p>
        </div>
      ) : (
        <>
          <div className="overview-follow-head">
            <span>Học viên</span>
            <span>Nội dung cần theo dõi</span>
            <span>Thao tác</span>
          </div>
          <div className="overview-follow-rows">
            {records.slice(current * size, (current + 1) * size).map((r) => (
              <article className="overview-follow-row" key={r.id}>
                <div className="overview-follow-person">
                  <span>{avatarInitials(r.name)}</span>
                  <strong>{r.name}</strong>
                </div>
                <div className="overview-follow-reasons">
                  {r.absences >= 2 && (
                    <span className="overview-reason-absence">
                      Nghỉ {r.absences} buổi
                    </span>
                  )}
                  {r.missing > 0 && (
                    <span className="overview-reason-missing">
                      Thiếu {r.missing} bài tập
                    </span>
                  )}
                  {r.care_flags > 0 && (
                    <span>{r.care_flags} phiếu chăm sóc không hài lòng</span>
                  )}
                  {r.teacher_flags + r.ecorp_flags > 0 && (
                    <span>
                      {r.teacher_flags + r.ecorp_flags} phản hồi cần xem
                    </span>
                  )}
                </div>
                <div className="overview-follow-actions">
                  <CareDialog
                    classId={classId}
                    className={className}
                    students={students}
                    selected={r.id}
                    buttonLabel="Chăm sóc"
                  />
                  {r.missing > 0 && (
                    <ClassTabLink tab="assignments">
                      Xem bài tập
                      <ArrowRight size={14} />
                    </ClassTabLink>
                  )}
                </div>
              </article>
            ))}
          </div>
          {pages > 1 && (
            <nav
              className="overview-follow-pagination"
              aria-label="Phân trang học viên cần theo dõi"
            >
              <button
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
                aria-label="Trang trước"
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                {current + 1}/{pages}
              </span>
              <button
                disabled={current === pages - 1}
                onClick={() => setPage(current + 1)}
                aria-label="Trang sau"
              >
                <ChevronRight size={18} />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
