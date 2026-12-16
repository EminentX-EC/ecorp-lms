"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { renameTrainingTitle } from "./actions";

export type RenameTarget = { version: string; number: number; title: string; vlog?: boolean };
export function RenameDialog({
  target,
  onClose,
}: {
  target: RenameTarget;
  onClose: (saved: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(target.title);
  const [error, setError] = useState("");
  const [vlog, setVlog] = useState(target.vlog ?? false);
  const cleaned = title.trim().replace(/\s+/g, " ");
  const changed = cleaned !== target.title || vlog !== (target.vlog ?? false);
  const label = target.number ? "Lesson " + target.number : "khóa học";
  useEffect(() => {
    dialog.current?.showModal();
    input.current?.select();
  }, []);
  async function save() {
    if (busy || !cleaned || !changed) return;
    setBusy(true);
    try {
      const issue = await renameTrainingTitle(
        target.version,
        target.number,
        target.title,
        cleaned,
        target.vlog,
        vlog,
      );
      if (issue) return setError(issue);
      onClose(true);
    } catch {
      setError("Lỗi kết nối. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="training-dialog training-create-lesson"
      aria-labelledby="rename-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose(false);
      }}
    >
      <div className="care-dialog-header">
        <h2 id="rename-title">{target.number ? "Sửa" : "Đổi tên"} {label}</h2>
        <button
          type="button"
          aria-label="Đóng"
          disabled={busy}
          onClick={() => onClose(false)}
        >
          <X size={18} />
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label>
          Tên {label}
          <input
            ref={input}
            type="text"
            value={title}
            maxLength={120}
            required
            disabled={busy}
            onChange={(e) => {
              setTitle(e.target.value);
              setError("");
            }}
          />
        </label>
        {target.number > 0 && (
          <>
            <label>
              <input
                type="checkbox"
                checked={vlog}
                disabled={busy}
                onChange={(e) => {
                  setVlog(e.target.checked);
                  setError("");
                }}
              />{" "}
              Buổi Vlog
            </label>
            <p>Tên bài được cập nhật ở mọi lớp. Loại buổi chỉ áp dụng cho lớp tạo mới.</p>
          </>
        )}
        {error && (
          <p role="alert" className="training-error">
            {error}
          </p>
        )}
        <footer>
          <button type="button" disabled={busy} onClick={() => onClose(false)}>
            Hủy
          </button>
          <button
            type="submit"
            className="training-add"
            disabled={busy || !cleaned || !changed}
          >
            {target.number ? "Lưu thay đổi" : "Lưu tên"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
