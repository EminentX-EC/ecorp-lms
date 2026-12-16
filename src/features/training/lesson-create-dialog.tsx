"use client";
import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { addTrainingLesson } from "./actions";
import type { TrainingCatalog } from "./model";

export function LessonCreateDialog({
  course,
  onCreated,
}: {
  course: TrainingCatalog["courses"][number];
  onCreated: (number: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [vlog, setVlog] = useState(false);
  const last = Math.max(0, ...course.lessons.map((l) => l.number));
  const number = course.nextNumber ?? last + 1;
  const close = () => dialog.current?.close();

  async function create() {
    if (!title.trim() || busy) return;
    setBusy(true);
    try {
      const issue = await addTrainingLesson(
        course.version,
        number,
        title,
        vlog,
      );
      if (issue) return setError(issue);
      close();
      onCreated(number);
    } catch {
      setError("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="training-add training-add-lesson"
        disabled={number > 200}
        title={number > 200 ? "Đã đạt giới hạn 200 Lesson" : undefined}
        onClick={() => {
          setError("");
          setTitle("");
          setVlog(false);
          dialog.current?.showModal();
          dialog.current?.querySelector("input")?.focus();
        }}
      >
        <Plus size={16} /> Tạo Lesson
      </button>
      <dialog
        ref={dialog}
        className="training-dialog training-create-lesson"
        aria-labelledby="new-lesson-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="care-dialog-header">
          <div>
            <h2 id="new-lesson-title">Tạo Lesson {number}</h2>
            <p>{course.name}</p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Đóng"
            onClick={close}
          >
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label>
            Tên Lesson
            <input
              type="text"
              placeholder="Ví dụ: Daily routines"
              required
              maxLength={120}
              value={title}
              disabled={busy}
              onChange={(e) => {
                setTitle(e.target.value);
                setError("");
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={vlog}
              disabled={busy}
              onChange={(e) => setVlog(e.target.checked)}
            />{" "}
            Buổi Vlog
          </label>
          {number > last + 1 && (
            <p>
              Lesson {number - 1} đã được lưu trữ. Bài mới tiếp tục từ số{" "}
              {number}.
            </p>
          )}
          <p>
            Lesson được thêm vào cuối khóa. Lịch của các lớp đã tạo vẫn giữ
            nguyên.
          </p>
          {error && (
            <p role="alert" className="training-error">
              {error}
            </p>
          )}
          <footer>
            <button type="button" disabled={busy} onClick={close}>
              Hủy
            </button>
            <button
              type="submit"
              className="training-add"
              disabled={busy || !title.trim()}
            >
              Tạo Lesson
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
