"use client";
import { useRef, useState, type FormEvent } from "react";
import { UserPlus, Upload, Download, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  previewStudentImport,
  enrollStudents,
  invalidateStudentViews,
} from "./student-import-actions";
import {
  studentBatch,
  importLabels,
  type StudentInput,
} from "./student-import-model";
import "./student-import.css";
type Result = { email: string; status: string; message?: string };
export function StudentImport({ classId }: { classId: string }) {
  const dialog = useRef<HTMLDialogElement>(null),
    nonce = useRef(""),
    changed = useRef(false);
  const [mode, setMode] = useState<"single" | "bulk">("single"),
    [rows, setRows] = useState<StudentInput[]>([]),
    [preview, setPreview] = useState<Result[]>([]),
    [results, setResults] = useState<Result[]>([]),
    [errors, setErrors] = useState<string[]>([]),
    [busy, setBusy] = useState(false);
  function open(next: "single" | "bulk") {
    setMode(next);
    setRows([]);
    setPreview([]);
    setResults([]);
    setErrors([]);
    nonce.current = crypto.randomUUID();
    changed.current = false;
    dialog.current?.querySelector("form")?.reset();
    dialog.current?.showModal();
  }
  async function inspect(students: StudentInput[]) {
    setErrors([]);
    setPreview([]);
    setResults([]);
    setBusy(true);
    try {
      const parsed = studentBatch.safeParse(students);
      if (!parsed.success) {
        setErrors(
          parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        );
        return;
      }
      setRows(parsed.data);
      setPreview(await previewStudentImport(classId, parsed.data));
    } catch {
      setErrors([
        "Không thể kiểm tra danh sách. Vui lòng kiểm tra kết nối và quyền lớp.",
      ]);
    } finally {
      setBusy(false);
    }
  }
  async function single(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget),
      year = String(form.get("birth_year") ?? "");
    await inspect([
      {
        full_name: String(form.get("full_name")),
        email: String(form.get("email")).trim().toLowerCase(),
        phone: String(form.get("phone") ?? ""),
        parent_name: String(form.get("parent_name") ?? ""),
        parent_phone: String(form.get("parent_phone") ?? ""),
        gender: String(form.get("gender") ?? "") as StudentInput["gender"],
        birth_year: year ? Number(year) : null,
      },
    ]);
  }
  async function fileSelected(file?: File) {
    if (!file) return;
    setBusy(true);
    setErrors([]);
    setPreview([]);
    setResults([]);
    try {
      const { readStudentFile } = await import("./student-import-files");
      const data = await readStudentFile(file);
      if (data.errors.length) {
        setErrors(data.errors);
        setRows([]);
        return;
      }
      await inspect(data.rows);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Không thể đọc file."]);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    setErrors([]);
    try {
      const response = await enrollStudents(classId, nonce.current, rows);
      if (response.error) {
        setErrors([response.error]);
        return;
      }
      setResults(response.results!);
      if (response.results!.some((r) => r.status === "added"))
        changed.current = true;
    } catch {
      setErrors([
        "Kết nối gián đoạn. Bạn có thể thử lại mà không tạo dữ liệu trùng.",
      ]);
    } finally {
      setBusy(false);
    }
  }
  const blocked = preview.some((r) => r.status === "staff_account");
  return (
    <>
      <div className="teacher-roster-actions">
        <Button type="button" onClick={() => open("single")}>
          <UserPlus size={17} />
          Thêm học viên
        </Button>
        <Button type="button" variant="outline" onClick={() => open("bulk")}>
          <Upload size={17} />
          Nhập danh sách
        </Button>
      </div>
      <dialog
        ref={dialog}
        className="care-dialog student-import-dialog"
        aria-label={
          mode === "single" ? "Thêm học viên" : "Nhập danh sách học viên"
        }
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          if (changed.current) {
            changed.current = false;
            window.dispatchEvent(new Event("ecorp-roster-changed"));
            void invalidateStudentViews().catch(() => {});
          }
        }}
      >
        <header>
          <UserPlus />
          <div>
            <h2>
              {mode === "single" ? "Thêm học viên" : "Nhập danh sách học viên"}
            </h2>
            <p>Thêm học viên vào lớp đang quản lý</p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Đóng"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </header>
        <div className="student-import-body">
          {!preview.length &&
            !results.length &&
            (mode === "single" ? (
              <form onSubmit={single} id={`student-add-${classId}`}>
                <fieldset disabled={busy} className="student-import-fields">
                  <label className="student-import-wide">
                    Họ và tên
                    <input
                      name="full_name"
                      required
                      maxLength={150}
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    Năm sinh
                    <input
                      name="birth_year"
                      type="number"
                      min={1900}
                      max={new Date().getFullYear()}
                      inputMode="numeric"
                    />
                  </label>
                  <label>
                    Giới tính
                    <select
                      aria-label="Giới tính"
                      name="gender"
                      defaultValue=""
                    >
                      <option value="">Chọn giới tính</option>
                      <option value="male">Nam</option>
                      <option value="female">Nữ</option>
                      <option value="other">Khác</option>
                    </select>
                  </label>
                  <label>
                    Số điện thoại
                    <input
                      name="phone"
                      type="tel"
                      maxLength={30}
                      autoComplete="tel"
                    />
                  </label>
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                    />
                  </label>
                  <label>
                    Tên phụ huynh
                    <input name="parent_name" maxLength={150} />
                  </label>
                  <label>
                    Số điện thoại phụ huynh
                    <input name="parent_phone" type="tel" maxLength={30} />
                  </label>
                </fieldset>
              </form>
            ) : (
              <section className="student-import-upload">
                <div className="student-import-templates">
                  <a href="/templates/hoc-vien-mau.xlsx" download>
                    <Download size={16} />
                    Mẫu Excel
                  </a>
                  <a href="/templates/hoc-vien-mau.csv" download>
                    <Download size={16} />
                    Mẫu CSV
                  </a>
                </div>
                <label>
                  Chọn danh sách học viên
                  <input
                    type="file"
                    accept=".xlsx,.csv"
                    disabled={busy}
                    onChange={(e) => void fileSelected(e.target.files?.[0])}
                  />
                </label>
                <small>Tối đa 100 học viên / file, dung lượng 1 MB.</small>
              </section>
            ))}
          {busy && (
            <p role="status" className="student-import-status">
              Đang xử lý danh sách…
            </p>
          )}
          {errors.length > 0 && (
            <div className="student-import-errors" role="alert">
              {errors.map((error, i) => (
                <p key={i}>{error}</p>
              ))}
            </div>
          )}
          {(preview.length > 0 || results.length > 0) && (
            <>
              <div className="student-import-summary">
                <CheckCircle2 size={18} />
                {results.length
                  ? "Kết quả nhập danh sách"
                  : `Kiểm tra ${rows.length} học viên`}
              </div>
              <div
                className="student-import-preview portal-table-scroll portal-table-frame"
                tabIndex={0}
                role="region"
                aria-label="Kiểm tra danh sách học viên; cuộn ngang"
              >
                <table className="teacher-class-table portal-table portal-table--named">
                  <thead>
                    <tr>
                      <th>Họ và tên</th>
                      <th>Email</th>
                      <th>Kết quả</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(results.length ? results : preview).map((r, i) => (
                      <tr key={r.email}>
                        <td className="learner-name">{rows[i]?.full_name}</td>
                        <td>{r.email}</td>
                        <td>
                          <span
                            className="student-import-badge"
                            data-state={r.status}
                          >
                            {r.message ?? importLabels[r.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <footer>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              {results.length ? "Hoàn tất" : "Hủy"}
            </Button>
            {!preview.length && !results.length && mode === "single" && (
              <Button
                type="submit"
                form={`student-add-${classId}`}
                disabled={busy}
              >
                Kiểm tra và tiếp tục
              </Button>
            )}
            {preview.length > 0 && !results.length && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setPreview([]);
                    setRows([]);
                    setErrors([]);
                  }}
                >
                  Quay lại
                </Button>
                <Button
                  type="button"
                  disabled={busy || blocked}
                  onClick={() => void save()}
                >
                  Thêm vào lớp
                </Button>
              </>
            )}
            {results.some((r) => r.status === "error") && (
              <Button type="button" disabled={busy} onClick={() => void save()}>
                Thử lại
              </Button>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}
