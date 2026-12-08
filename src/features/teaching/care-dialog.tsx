"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { HeartHandshake, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveCareRecord } from "./care-actions";
import {
  careQuestions,
  careRatingLabels,
  type CareStudent,
} from "./care-model";
export function CareDialog({
  classId,
  className,
  students,
  selected,
  session,
  iconOnly = false,
  autoOpen = false,
  buttonLabel = "Thêm ghi nhận",
  disabled = false,
}: {
  classId: string;
  className: string;
  students: CareStudent[];
  selected?: string;
  session?: { id: string; label: string };
  iconOnly?: boolean;
  autoOpen?: boolean;
  buttonLabel?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const [nonce, setNonce] = useState(""),
    [saved, setSaved] = useState(false);
  function open() {
    formRef.current?.reset();
    setNonce(crypto.randomUUID());
    setError("");
    setSaved(false);
    ref.current?.showModal();
  }
  useEffect(() => {
    if (autoOpen) {
      formRef.current?.reset();
      setError("");
      setSaved(false);
      setNonce(crypto.randomUUID());
      if (!ref.current?.open) ref.current?.showModal();
    }
  }, [autoOpen, selected, session?.id]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const result = await saveCareRecord(classId, form);
      if (result.error) setError(result.error);
      else {
        ref.current?.close();
        setSaved(true);
        window.dispatchEvent(
          new CustomEvent("ecorp-care-saved", { detail: { classId } }),
        );
      }
    } catch {
      setError("Kết nối bị gián đoạn. Thử lưu lại phiếu này.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      {iconOnly ? (
        <button
          type="button"
          disabled={disabled}
          className="teacher-edit-icon care-inline-trigger"
          onClick={open}
          title="Chăm sóc học viên"
          aria-label="Chăm sóc học viên"
        >
          <HeartHandshake size={17} />
        </button>
      ) : (
        <Button
          type="button"
          onClick={open}
          disabled={disabled || !students.length}
        >
          <HeartHandshake size={17} />
          {buttonLabel}
        </Button>
      )}
      {saved && (
        <span className={iconOnly ? "sr-only" : "care-saved"} role="status">
          Đã lưu phiếu
        </span>
      )}
      <dialog
        ref={ref}
        className="care-dialog"
        aria-labelledby={titleId}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !pending) ref.current?.close();
        }}
      >
        <header>
          <HeartHandshake size={24} />
          <div>
            <h2 id={titleId}>Ghi nhận chăm sóc học viên</h2>
            <p>
              {className}
              {session ? ` · ${session.label}` : ""}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng phiếu chăm sóc"
            disabled={pending}
            onClick={() => ref.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <form ref={formRef} method="post" onSubmit={submit}>
          <input type="hidden" name="nonce" value={nonce} />
          {session && (
            <input type="hidden" name="sessionId" value={session.id} />
          )}
          <fieldset disabled={pending} className="care-form-fields">
            <label className="care-student-field">
              Học viên
              <select
                name="enrollmentId"
                defaultValue={selected ?? ""}
                required
              >
                <option value="" disabled>
                  Chọn học viên trong lớp
                </option>
                {students.map((s) => (
                  <option value={s.enrollmentId} key={s.enrollmentId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {careQuestions.map((q, i) => (
              <fieldset className="care-question" key={q}>
                <legend>
                  {q} <span aria-hidden="true">*</span>
                </legend>
                <div className="care-ratings">
                  {[3, 2, 1].map((value) => (
                    <label key={value}>
                      <input
                        type="radio"
                        name={`rating${i}`}
                        value={value}
                        required
                      />
                      {careRatingLabels[value]}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="care-notes">
              Đóng góp ý kiến khác
              <textarea
                name="notes"
                rows={3}
                maxLength={4000}
                placeholder="Ghi lại ý kiến và nội dung trao đổi của học viên"
              />
            </label>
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
                disabled={pending}
                onClick={() => ref.current?.close()}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Đang lưu…" : "Lưu ghi nhận"}
              </Button>
            </div>
          </footer>
        </form>
      </dialog>
    </>
  );
}
