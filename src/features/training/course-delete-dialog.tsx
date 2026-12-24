"use client";
import { useRef, useState } from "react";
import { Trash2, X } from "lucide-react";
import { archiveTrainingCourse } from "./actions";
import type { TrainingCatalog } from "./model";

export function CourseDeleteDialog({
  course,
  onDeleted,
}: {
  course: TrainingCatalog["courses"][number];
  onDeleted: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => dialog.current?.close();
  async function remove() {
    setBusy(true);
    try {
      const issue = await archiveTrainingCourse(course.version);
      if (issue) return setError(issue);
      close();
      onDeleted();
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
        className="training-delete training-delete-course"
        onClick={() => {
          setError("");
          dialog.current?.showModal();
        }}
      >
        <Trash2 size={15} /> Xóa khóa học
      </button>
      <dialog
        ref={dialog}
        className="training-dialog training-delete-dialog"
        aria-labelledby="delete-course-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="care-dialog-header">
          <h2 id="delete-course-title">Xóa khóa học?</h2>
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
            void remove();
          }}
        >
          <p>
            <strong>{course.name}</strong> ({course.lessons.length} buổi) sẽ bị
            gỡ khỏi Đào tạo và danh sách tạo lớp. Nội dung và bản nháp được lưu
            trữ.
          </p>
          <p>Các lớp đã gắn với khóa và dữ liệu học viên vẫn được giữ.</p>
          {error && (
            <p className="training-error" role="alert">
              {error}
            </p>
          )}
          <footer>
            <button type="button" disabled={busy} onClick={close}>
              Hủy
            </button>
            <button
              type="submit"
              className="training-delete-confirm"
              disabled={busy}
            >
              Xác nhận xóa khóa học
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
