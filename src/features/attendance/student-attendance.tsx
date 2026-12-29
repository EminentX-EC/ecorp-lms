"use client";
import { useStudentClass } from "@/features/portal/student-class";
import { useRouter } from "next/navigation";
import { attendanceChoices } from "./student-options";
import { ContentLoader } from "@/components/loading";
import "./attendance.css";
import { useRef, useState, type FormEvent } from "react";
import { CalendarDays, X, CheckCircle2, Clock3, Smile, Meh, Frown } from "lucide-react";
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
        className="care-dialog attendance-dialog student-checkin"
        aria-label="Điểm danh"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <header>
          <CalendarDays />
          <div>
            <h2>Điểm danh</h2>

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
                  <span className="sr-only">Lớp và buổi học</span>
                  <select
                    value={selected}
                    onChange={(e) =>
                      choose(rows.find((r) => r.session_id === e.target.value))
                    }
                  >
                    {rows.map((r) => (
                      <option key={r.session_id} value={r.session_id}>
                        {r.class_name} · Lesson {r.number} · {r.title}
                      </option>
                    ))}
                  </select>
                </label>
                {current && (
                  <>
                    <div className="checkin-time">
                      <span><Clock3 size={15}/>{date(current.starts_at)}</span>
                      {current.checked_at ? (
                        <span className="checked"><CheckCircle2 size={15}/>Đã điểm danh · {date(current.checked_at)}</span>
                      ) : current.is_open ? (
                        <span>Hạn điểm danh · {date(current.closes_at!)}</span>
                      ) : <span role="status">Chưa mở hoặc đã hết giờ điểm danh</span>}
                    </div>
                    {(current.is_open || current.checked_at) && (
                      <div className="attendance-ratings">
                        {[
                          {subject:"Giáo viên", value:teacher, set:setTeacher},
                          {subject:"Ecorp", value:ecorp, set:setEcorp},
                        ].map(x=>(
                          <fieldset key={x.subject} disabled={!!current.checked_at || !current.is_open}>
                            <legend>Cảm nhận về <strong>{x.subject}</strong></legend>
                            {[3,2,1].map(n=>{
                              const Icon = n===3 ? Smile : n===2 ? Meh : Frown;
                              return <label key={n}>
                                <input type="radio" required name={x.subject} value={n}
                                  checked={x.value===String(n)} onChange={()=>x.set(String(n))}/>
                                <Icon size={16}/>{attendanceLabels[n]}
                              </label>
                            })}
                          </fieldset>
                        ))}
                      </div>
                    )}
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
            {current?.is_open && !current.checked_at ?
              <Button type="submit" disabled={loading || busy || !teacher || !ecorp}>
                {busy ? "Đang điểm danh…" : "Điểm danh"}
              </Button> :
              <Button type="button" variant="outline" onClick={()=>ref.current?.close()}>Đóng</Button>}
          </footer>
        </form>
      </dialog>
    </>
  );
}
