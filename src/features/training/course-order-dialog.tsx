"use client";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ListOrdered, X } from "lucide-react";
import { reorderCourses } from "./actions";
import { moveCourse } from "./course-order";
import type { TrainingCatalog } from "./model";

type Courses = TrainingCatalog["courses"];
export function CourseOrderDialog({
  courses,
  onSave,
}: {
  courses: Courses;
  onSave: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [original, setOriginal] = useState<Courses>([]);
  const [items, setItems] = useState<Courses>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const changed = items.some((c, i) => c.version !== original[i]?.version);
  const close = () => dialog.current?.close();
  async function save() {
    setBusy(true);
    try {
      const error = await reorderCourses(
        original[0].path,
        original.map((c) => c.version),
        items.map((c) => c.version),
      );
      if (error) return setError(error);
      close();
      onSave();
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
        className="training-sort"
        aria-label="Sắp xếp khóa học"
        title="Sắp xếp khóa học"
        onClick={() => {
          setItems(courses);
          setOriginal(courses);
          setError("");
          dialog.current?.showModal();
        }}
      >
        <ListOrdered size={18} />
      </button>
      <dialog
        className="training-dialog training-order-dialog"
        ref={dialog}
        aria-labelledby="order-title"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="care-dialog-header">
          <h2 id="order-title">Sắp xếp khóa học</h2>
          <button disabled={busy} onClick={close} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <p>
            {items.length < 2
              ? "Lộ trình chỉ có một khóa học."
              : "Dùng mũi tên để xếp từ cơ bản đến nâng cao."}
          </p>
          <ol aria-live="polite">
            {items.map((c, i) => (
              <li key={c.version}>
                <b>{i + 1}</b>
                <span>{c.name}</span>
                {([-1, 1] as const).map((direction) => (
                  <button
                    type="button"
                    key={direction}
                    disabled={busy || !items[i + direction]}
                    aria-label={`Chuyển ${c.name} ${direction === 1 ? "xuống" : "lên"}`}
                    onClick={() => setItems(moveCourse(items, i, direction))}
                  >
                    {direction === 1 ? (
                      <ArrowDown size={17} />
                    ) : (
                      <ArrowUp size={17} />
                    )}
                  </button>
                ))}
              </li>
            ))}
          </ol>
          {error && (
            <p role="alert" className="training-error">
              {error}
            </p>
          )}
          <footer>
            <button type="button" disabled={busy} onClick={close}>
              Hủy
            </button>
            <button className="training-add" disabled={!changed || busy}>
              Lưu thứ tự
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
