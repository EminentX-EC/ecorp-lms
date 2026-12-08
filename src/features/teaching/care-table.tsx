"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  RefreshCw,
} from "lucide-react";
import { CareDialog } from "./care-dialog";
import { loadCareRecords } from "./care-actions";
import {
  careColumns,
  careRatingLabels,
  type CarePage,
  type CareStudent,
} from "./care-model";
export function CareTable({
  classId,
  className,
  students,
  initial,
  initialStudent,
  session,
  canCreate = false,
}: {
  classId: string;
  className: string;
  students: CareStudent[];
  initial: CarePage;
  initialStudent?: string;
  session?: { id: string; label: string };
  canCreate?: boolean;
}) {
  const [filter, setFilter] = useState(initialStudent ?? ""),
    [page, setPage] = useState(0),
    [result, setResult] = useState(initial);
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const request = useRef(0);
  useEffect(() => {
    request.current++;
    setResult(initial);
    setFilter(initialStudent ?? "");
    setPage(0);
    setError("");
    setPending(false);
  }, [initial, initialStudent, classId]);
  async function load(student: string, next: number) {
    const version = ++request.current;
    setPending(true);
    setError("");
    try {
      const value = await loadCareRecords(classId, student, next);
      if (version === request.current) {
        setResult(value);
        setPage(next);
        setFilter(student);
      }
    } catch {
      if (version === request.current)
        setError("Không thể tải lịch sử chăm sóc. Vui lòng thử lại.");
    } finally {
      if (version === request.current) setPending(false);
    }
  }
  useEffect(() => {
    const saved = (e: Event) => {
      if ((e as CustomEvent).detail?.classId === classId) void load(filter, 0);
    };
    window.addEventListener("ecorp-care-saved", saved);
    return () => window.removeEventListener("ecorp-care-saved", saved);
  }, [classId, filter]);
  return (
    <section className="teacher-card teacher-class-panel care-panel portal-table-card">
      <div className="care-toolbar portal-table-toolbar">
        <h3>
          <HeartHandshake size={19} />
          Chăm sóc học viên
        </h3>
        <label className="care-filter">
          Học viên
          <select
            value={filter}
            disabled={pending}
            onChange={(e) => void load(e.target.value, 0)}
          >
            <option value="">Tất cả học viên</option>
            {students.map((s) => (
              <option key={s.enrollmentId} value={s.enrollmentId}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <div className="care-toolbar-actions">
          <button
            type="button"
            className="teacher-edit-icon"
            title="Làm mới lịch sử chăm sóc"
            aria-label="Làm mới lịch sử chăm sóc"
            disabled={pending}
            onClick={() => void load(filter, 0)}
          >
            <RefreshCw size={17} />
          </button>
          {canCreate && (
            <CareDialog
              classId={classId}
              className={className}
              students={students}
              selected={initialStudent}
              session={session}
              autoOpen={Boolean(initialStudent || (session && students.length))}
            />
          )}
        </div>
      </div>

      {error && (
        <p role="alert">
          {error}{" "}
          <button onClick={() => void load(filter, page)}>Thử lại</button>
        </p>
      )}
      <div
        className="care-table-scroll portal-table-frame"
        tabIndex={0}
        role="region"
        aria-label="Lịch sử chăm sóc; cuộn ngang"
        aria-busy={pending}
      >
        <table className="teacher-class-table portal-table portal-table--named">
          <thead>
            <tr>
              {[
                "Họ và tên học viên",
                "Người chăm sóc",
                "Lần",
                "Ngày chăm sóc",
                ...careColumns,
                "Ý kiến khác",
              ].map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.records.map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  {students.find((s) => s.enrollmentId === r.enrollment_id)
                    ?.name ?? "Học viên"}
                </th>
                <td>{r.actor_name}</td>
                <td>{r.visit_number}</td>
                <td>
                  {new Date(r.created_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </td>
                {r.ratings.map((v, i) => (
                  <td key={i}>
                    <span className="care-rating-result" data-rating={v}>
                      {careRatingLabels[v]}
                    </span>
                  </td>
                ))}
                <td>
                  {r.notes ? (
                    <details>
                      <summary>Xem ý kiến</summary>
                      <p>{r.notes}</p>
                    </details>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!result.records.length && (
        <p className="live-empty">
          Chưa có ghi nhận chăm sóc{filter ? " cho học viên này" : " trong lớp"}
          .
        </p>
      )}
      <nav
        className="teacher-pagination"
        aria-label="Phân trang lịch sử chăm sóc"
      >
        <button
          disabled={pending || page === 0}
          aria-label="Trang chăm sóc trước"
          onClick={() => void load(filter, page - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <span>
          {page + 1} / {Math.max(1, Math.ceil(result.total / 20))} ·{" "}
          {result.total} phiếu
        </span>
        <button
          disabled={pending || (page + 1) * 20 >= result.total}
          aria-label="Trang chăm sóc sau"
          onClick={() => void load(filter, page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </nav>
    </section>
  );
}
