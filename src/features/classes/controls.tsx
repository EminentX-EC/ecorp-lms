"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Plus, Pencil, Trash2, X, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { teacherDisplayName } from "@/features/portal/presentation";
import { saveClass, deleteClass } from "./actions";
import type { ClassMeta, ClassOptions } from "./model";
import "./classes.css";
export function ClassControls({
  options,
  item,
  quick = false,
  ended = false,
}: {
  options: ClassOptions;
  item?: ClassMeta;
  quick?: boolean;
  ended?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    menu = useRef<HTMLDetailsElement>(null),
    titleId = useId(),
    router = useRouter();
  const [host, setHost] = useState<Element | null>(null),
    [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(
      null,
    ),
    [mode, setMode] = useState<"save" | "delete">("save"),
    [nonce, setNonce] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => setHost(document.querySelector(".live-portal")), []);
  useEffect(() => {
    if (!menuPos) return;
    function close(e: Event) {
      const t = e.target as Element;
      if (menu.current?.contains(t) || t.closest?.(".class-menu-popup")) return;
      setMenuPos(null);
      if (menu.current) menu.current.open = false;
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuPos(null);
        if (menu.current) menu.current.open = false;
      }
    }
    const closeOnViewport = () => {
      setMenuPos(null);
      if (menu.current) menu.current.open = false;
    };
    window.addEventListener("resize", closeOnViewport);
    document.addEventListener("scroll", closeOnViewport, true);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", closeOnViewport);
      document.removeEventListener("scroll", closeOnViewport, true);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [menuPos]);
  function open(next: "save" | "delete") {
    setMenuPos(null);
    setMode(next);
    setError("");
    setNonce(crypto.randomUUID());
    if (menu.current) menu.current.open = false;
    ref.current?.showModal();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const f = new FormData(e.currentTarget);
      const times = String(f.get("slot")).split("|");
      const r =
        mode === "delete" && item
          ? await deleteClass(item.id, item.revision)
          : await saveClass({
              id: item?.id ?? nonce,
              is_new: !item,
              revision: item?.revision ?? 0,
              branch_id: f.get("branch"),
              course_version_id: f.get("version") ?? item?.course_version_id,
              teacher_id: f.get("teacher"),
              name: f.get("name"),
              starts_on: f.get("date"),
              start_time: times[0],
              end_time: times[1],
              schedule_days: f.get("days") === "135" ? [1, 3, 5] : [2, 4],
            });
      if (r.error) setError(r.error);
      else {
        ref.current?.close();
        if (mode === "delete") router.push("/teacher/classes");
        else if (!item && "id" in r && r.id) {
          router.push(`/teacher/classes/${r.id}`);
          return;
        }
        router.refresh();
      }
    } catch {
      setError("Kết nối gián đoạn. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  const slot =
    item?.start_time && item.end_time
      ? `${item.start_time.slice(0, 5)}|${item.end_time.slice(0, 5)}`
      : "14:00|16:00";
  return (
    <>
      {item ? (
        <details
          ref={menu}
          className="class-menu"
          onToggle={(e) => {
            if (e.currentTarget.open) {
              const r = e.currentTarget.getBoundingClientRect();
              setMenuPos({
                top: Math.min(r.bottom + 6, window.innerHeight - 110),
                left: Math.max(
                  12,
                  Math.min(r.right - 180, window.innerWidth - 192),
                ),
              });
            } else setMenuPos(null);
          }}
        >
          <summary
            aria-label={`Tùy chọn lớp ${item.name}`}
            title="Tùy chọn lớp"
          >
            <MoreHorizontal size={19} />
          </summary>
        </details>
      ) : options.canCreate === false ? null : quick ? (
        <button type="button" onClick={() => open("save")}>
          <span>
            <School size={20} />
          </span>
          Thêm lớp
        </button>
      ) : (
        <Button type="button" onClick={() => open("save")}>
          <Plus size={17} />
          Thêm lớp
        </Button>
      )}
      {host &&
        menuPos &&
        createPortal(
          <div
            role="menu"
            className="class-menu-popup"
            style={{ position: "fixed", ...menuPos }}
          >
            <button
              type="button"
              role="menuitem"
              disabled={ended || options.canEdit === false}
              title={ended ? "Lớp đã kết thúc" : undefined}
              onClick={() => open("save")}
            >
              <Pencil size={15} />
              Sửa lớp học
            </button>
            <button
              type="button"
              role="menuitem"
              disabled={options.canDelete === false}
              className="class-delete-action"
              onClick={() => open("delete")}
            >
              <Trash2 size={15} />
              Xóa lớp
            </button>
          </div>,
          host,
        )}
      {host &&
        createPortal(
          <dialog
            ref={ref}
            className="care-dialog class-editor-dialog"
            aria-labelledby={titleId}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <header>
              <School size={24} />
              <div>
                <h2 id={titleId}>
                  {mode === "delete"
                    ? "Xóa lớp"
                    : item
                      ? "Sửa thông tin lớp"
                      : "Tạo lớp học"}
                </h2>
                <p>{item?.name ?? "ECORP LMS"}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng quản lý lớp"
                disabled={busy}
                onClick={() => ref.current?.close()}
              >
                <X size={20} />
              </button>
            </header>
            <form key={`${mode}-${nonce}`} onSubmit={submit}>
              {mode === "delete" ? (
                <div className="class-delete-copy">
                  <p>
                    Xóa lớp <strong>{item?.name}</strong> khỏi danh sách đang
                    quản lý?
                  </p>
                  <p>
                    Điểm, bài làm, điểm danh và phiếu chăm sóc được giữ trong
                    lịch sử.
                  </p>
                  <label>
                    <input type="checkbox" required />
                    Tôi xác nhận xóa lớp này.
                  </label>
                </div>
              ) : (
                <fieldset disabled={busy} className="class-fields">
                  <label>
                    Cơ sở
                    <select
                      name="branch"
                      required
                      defaultValue={
                        item?.branch_id ?? options.branches[0]?.id ?? ""
                      }
                    >
                      {options.branches.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Khóa học
                    <select
                      name="version"
                      required
                      disabled={item?.locked_course}
                      defaultValue={item?.course_version_id ?? ""}
                    >
                      <option value="" disabled>
                        Chọn khóa học
                      </option>
                      {options.versions.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.track} | {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Tên / Mã lớp
                    <input
                      name="name"
                      required
                      maxLength={80}
                      defaultValue={item?.name ?? ""}
                      placeholder="VD: S12049"
                    />
                  </label>
                  <label>
                    Giáo viên
                    <select
                      name="teacher"
                      required
                      defaultValue={item?.teacher_id ?? ""}
                    >
                      <option value="" disabled>
                        Chọn giáo viên
                      </option>
                      {options.teachers.map((x) => (
                        <option key={x.id} value={x.id}>
                          {teacherDisplayName(x.name, x.gender)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ca học
                    <select name="slot" required defaultValue={slot}>
                      {[
                        ["14:00", "16:00"],
                        ["17:30", "19:30"],
                        ["19:30", "21:30"],
                      ].map(([a, b]) => (
                        <option key={a} value={`${a}|${b}`}>
                          {a} - {b}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Thứ học
                    <select
                      name="days"
                      defaultValue={
                        item?.schedule_days.join("") === "24" ? "24" : "135"
                      }
                    >
                      <option value="135">T2 - T4 - T6</option>
                      <option value="24">T3 - T5</option>
                    </select>
                  </label>
                  <label>
                    Ngày bắt đầu
                    <input
                      type="date"
                      name="date"
                      min="2000-01-01"
                      max="2100-12-31"
                      required
                      defaultValue={item?.starts_on ?? ""}
                    />
                  </label>
                  {item?.locked_course && (
                    <p className="class-fields-note">
                      Khóa học được giữ cố định vì lớp đã có nội dung hoặc học
                      viên. Các buổi đã ghi nhận dữ liệu giữ nguyên lịch.
                    </p>
                  )}
                </fieldset>
              )}
              {error && (
                <p role="alert" className="notice error">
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
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={busy}
                    className={mode === "delete" ? "class-delete-action" : ""}
                  >
                    {busy
                      ? "Đang lưu…"
                      : mode === "delete"
                        ? "Xóa lớp"
                        : item
                          ? "Lưu thay đổi"
                          : "Tạo lớp"}
                  </Button>
                </div>
              </footer>
            </form>
          </dialog>,
          host,
        )}
    </>
  );
}
