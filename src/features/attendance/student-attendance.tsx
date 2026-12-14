"use client";
import { useStudentClass } from "@/features/portal/student-class";
import { useRouter } from "next/navigation";
import { attendanceChoices } from "./student-options";
import { ContentLoader } from "@/components/loading";
import "./attendance.css";
import { useRef, useState, type FormEvent } from "react";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadAttendanceOptions, submitAttendance } from "./actions";
import { attendanceLabels, type AttendanceOption } from "./model";
const date = (s: string) =>
  new Date(s).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
export function StudentAttendance({ classId }: { classId?: string } = {}) {
  const { id } = useStudentClass();
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null),
    request = useRef(0);
  const [rows, setRows] = useState<AttendanceOption[]>([]),
    [selected, setSelected] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [busy, setBusy] = useState(false),
    [teacher, setTeacher] = useState(""),
    [ecorp, setEcorp] = useState("");
  const current = rows.find((r) => r.session_id === selected);
  function choose(row?: AttendanceOption) {
    setSelected(row?.session_id ?? "");
    setTeacher(row?.teacher_rating?.toString() ?? "");
    setEcorp(row?.ecorp_rating?.toString() ?? "");
    setError("");
  }
  async function open() {
    ref.current?.showModal();
    setError("");
    setLoading(true);
    setRows([]);
    const n = ++request.current;
    try {
      const options = await loadAttendanceOptions();
      const choices = attendanceChoices(options, id, classId);
      if (n === request.current) {
        setRows(choices.rows);
        choose(choices.selected);
      }
    } catch {
      setError("Không thể tải điểm danh. Vui lòng thử lại.");
    } finally {
      if (n === request.current) setLoading(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!current?.window_id || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await submitAttendance(
        current.window_id,
        Number(teacher),
        Number(ecorp),
      );
      if (r.error) {
        setError(r.error);
        return;
      }
      const next = { ...current, ...r.result! };
      setRows((all) =>
        all.map((x) => (x.session_id === next.session_id ? next : x)),
      );
      choose(next);
      router.refresh();
    } catch {
      setError(
        "Kết nối gián đoạn. Bạn có thể mở lại để kiểm tra trạng thái điểm danh.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className="profile-attendance"
        onClick={() => void open()}
      >
        <CalendarDays size={18} />
        Điểm danh
      </button>
      <dialog
        ref={ref}
        className="care-dialog attendance-dialog"
        aria-label="Điểm danh"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <header>
          <CalendarDays />
          <div>
            <h2>Điểm danh</h2>
            <p>Thông tin buổi học và phản hồi</p>
          </div>
          <button
            aria-label="Đóng điểm danh"
            disabled={busy}
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </header>
        <form onSubmit={submit}>
          <fieldset className="care-form-fields" disabled={loading || busy}>
            {loading ? (
              <ContentLoader label="Đang tải buổi học" compact />
            ) : rows.length ? (
              <>
                <label className="care-student-field">
                  Lớp và buổi học
                  <select
                    value={selected}
                    onChange={(e) =>
                      choose(rows.find((r) => r.session_id === e.target.value))
                    }
                  >
                    {rows.map((r) => (
                      <option key={r.session_id} value={r.session_id}>
                        {r.class_name} | Lesson {r.number} | {date(r.starts_at)}
                      </option>
                    ))}
                  </select>
                </label>
                {current && (
                  <>
                    <div className="attendance-session">
                      <strong>
                        Lesson {current.number} · {current.title}
                      </strong>
                      <p>
                        {current.class_name} | {date(current.starts_at)}
                      </p>
                      {current.checked_at ? (
                        <p>Đã điểm danh: {date(current.checked_at)}</p>
                      ) : current.is_open ? (
                        <p>Điểm danh đến: {date(current.closes_at!)}</p>
                      ) : (
                        <p role="status">
                          Giáo viên chưa mở điểm danh cho buổi học này hoặc
                          phiên đã đóng.
                        </p>
                      )}
                    </div>
                    <fieldset
                      className="care-form-fields"
                      disabled={!!current.checked_at || !current.is_open}
                    >
                      {[
                        {
                          label: "Cảm nhận về giáo viên buổi trước",
                          value: teacher,
                          set: setTeacher,
                        },
                        {
                          label: "Cảm nhận về ECORP buổi trước",
                          value: ecorp,
                          set: setEcorp,
                        },
                      ].map((x) => (
                        <label
                          className="care-question care-student-field"
                          key={x.label}
                        >
                          {x.label}
                          <select
                            required
                            value={x.value}
                            onChange={(e) => x.set(e.target.value)}
                          >
                            <option value="" disabled>
                              Chọn cảm nhận
                            </option>
                            {[2, 3, 1].map((n) => (
                              <option key={n} value={n}>
                                {attendanceLabels[n]}
                              </option>
                            ))}
                          </select>
                        </label>
                      ))}
                    </fieldset>
                  </>
                )}
              </>
            ) : (
              <p>
                Chưa có buổi học cần điểm danh. Buổi Vlog không yêu cầu điểm
                danh.
              </p>
            )}
          </fieldset>
          {error && (
            <p className="notice error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <div>
              <Button
                variant="outline"
                type="button"
                disabled={busy}
                onClick={() => ref.current?.close()}
              >
                Đóng
              </Button>
              <Button
                type="submit"
                disabled={
                  loading || busy || !current?.is_open || !!current?.checked_at
                }
              >
                {current?.checked_at
                  ? "Đã điểm danh"
                  : busy
                    ? "Đang điểm danh…"
                    : "Điểm danh"}
              </Button>
            </div>
          </footer>
        </form>
      </dialog>
    </>
  );
}
