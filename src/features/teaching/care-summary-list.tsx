import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ChevronRight, Users } from "lucide-react";
import { avatarInitials } from "@/features/portal/presentation";
import { PortalLink } from "@/features/portal/portal-link";
import type { groupCare } from "./care-summary";
import "@/features/notices/notice-stack.css";

export function CareSummary({
  care,
  title,
  action,
}: {
  care: ReturnType<typeof groupCare>;
  title: string;
  action?: (id: string) => ReactNode;
}) {
  const careList = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = careList.current;
    if (!list || list.children.length <= 3) return;
    const rows = Array.from(list.children).slice(0, 3);
    const measure = () => {
      const height =
        rows[2].getBoundingClientRect().bottom -
        rows[0].getBoundingClientRect().top;
      list.style.maxHeight = Math.ceil(height) + "px";
    };
    measure();
    const observer = new ResizeObserver(measure);
    rows.forEach((row) => observer.observe(row));
    return () => {
      observer.disconnect();
      list.style.removeProperty("max-height");
    };
  }, [care]);
  return (
    <section className="teacher-card teacher-panel care-summary">
      <h2>
        <Users size={20} />
        {title}
      </h2>
      <div
        ref={careList}
        className="care-summary-list"
        data-actions={!!action}
        tabIndex={care.length > 3 ? 0 : undefined}
      >
        {care.map((c) => (
          <div key={c.studentId} className="teacher-panel-row teacher-care-row">
            <span className="teacher-initials">{avatarInitials(c.name)}</span>
            <div>
              <strong>{c.name}</strong>
              {c.missing > 0 && (
                <small>
                  Chưa hoàn thành bài: <b>{c.missing}</b>
                </small>
              )}
              {c.absences > 0 && (
                <small>
                  Nghỉ nhiều: <b>{c.absences}</b>
                </small>
              )}
              {c.low > 0 && (
                <small>
                  Điểm dưới 6: <b>{c.low}</b>
                </small>
              )}
              {!action && (
                <div className="care-class-links">
                  {c.rows.map((e) => (
                    <PortalLink
                      key={e.id}
                      href={`/teacher/classes/${e.classId}?tab=care&student=${e.id}`}
                      aria-label={`Chăm sóc ${c.name} lớp ${e.code}`}
                    >
                      {e.code}
                      <ChevronRight size={12} />
                    </PortalLink>
                  ))}
                </div>
              )}
            </div>
            {action?.(c.rows[0].id)}
          </div>
        ))}
      </div>
      {!care.length && (
        <p className="teacher-empty">Không có học viên cần chú ý</p>
      )}
    </section>
  );
}
