"use client";
import { useRef, useState, useEffect } from "react";
import { CalendarDays, X, Clock3 } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { openAttendance, closeAttendance } from "./actions";
import type { TeacherClassData } from "./class-data";
export function AttendanceControl({
  classId,
  sessions,
  windows,
  ended,
}: {
  classId: string;
  sessions: TeacherClassData["sessions"];
  windows: TeacherClassData["attendanceWindows"];
  ended: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [now, setNow] = useState(Date.now());
  const active = windows.find(
    (w) =>
      !w.cancelled && !w.closed_at && new Date(w.closes_at).getTime() > now,
  );
  useEffect(() => {
    if (!active) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [active?.id]);
  const remaining = active
    ? Math.max(
        0,
        Math.ceil((new Date(active.closes_at).getTime() - now) / 1000),
      )
    : 0;
  const countdown = [
    Math.floor(remaining / 3600),
    Math.floor((remaining % 3600) / 60),
    remaining % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (
    <>
      <button
        type="button"
        disabled={ended}
        onClick={() => {
          setNow(Date.now());
          dialog.current?.showModal();
        }}
      >
        <span>
          <CalendarDays size={20} />
        </span>
        Điểm danh
      </button>
      <dialog
        ref={dialog}
        className="teacher-dialog teacher-checkin"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <span className="teacher-icon">
            <CalendarDays size={22} />
          </span>
          <h3>Điểm danh hôm nay</h3>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <p className="teacher-dialog-date">
          {new Intl.DateTimeFormat("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            dateStyle: "full",
          }).format(new Date(now))}
        </p>
        {active ? (
          <div className="teacher-attendance-active">
            <strong>
              Đang điểm danh · Lesson{" "}
              {sessions.find((s) => s.id === active.session_id)?.number}
            </strong>
            <p>
              <Clock3 size={17} />
              {countdown}
            </p>
            <small>
              Đóng lúc{" "}
              {new Intl.DateTimeFormat("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
                timeStyle: "short",
              }).format(new Date(active.closes_at))}
            </small>
            <ActionForm
              action={closeAttendance.bind(null, active.id)}
              label="Hủy phiên điểm danh"
            >
              <input type="hidden" name="window" value={active.id} />
            </ActionForm>
          </div>
        ) : (
          <ActionForm
            action={openAttendance.bind(null, classId)}
            label="Mở điểm danh và bài tập về nhà"
          >
            <p>Mở điểm danh sẽ ghi nhận buổi dạy. Phiên tự đóng lúc 24:00 hôm nay.</p>
            <label>
              Buổi học
              <select name="session" defaultValue="" required>
                <option value="" disabled>
                  Chọn Lesson
                </option>
                {sessions
                  .filter((s) => !s.is_vlog)
                  .map((s) => (
                    <option value={s.id} key={s.id}>
                      Lesson {s.number} · {s.title}
                    </option>
                  ))}
              </select>
            </label>
          </ActionForm>
        )}
      </dialog>
    </>
  );
}
