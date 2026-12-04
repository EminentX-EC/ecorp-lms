"use client";
import { useRef, useState } from "react";
import { Upload, Download, X } from "lucide-react";
import type { AdminSnapshot, StaffInput } from "./model";
import { StaffScopePicker } from "./scope-picker";
import { importStaff } from "./actions";
import {
  staffImportFile,
  staffImportSettings,
  staffImportLabels,
  type StaffImportRow,
  type StaffImportResult,
} from "./import-model";
import { importHeaders } from "@/features/teaching/student-import-model";
export function StaffBulkImport({
  data,
  onChanged,
}: {
  data: AdminSnapshot;
  onChanged: () => Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<StaffImportRow[]>([]),
    [results, setResults] = useState<StaffImportResult[]>([]),
    [errors, setErrors] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [inspected, setInspected] = useState(false),
    [progress, setProgress] = useState(""),
    [fileName, setFileName] = useState(""),
    [role, setRole] = useState<"teacher" | "qlcl" | "cskh">("teacher"),
    [scopes, setScopes] = useState<StaffInput["scopes"]>([]);
  function resetPreview() {
    setResults([]);
    setInspected(false);
    setErrors([]);
    setProgress("");
  }
  function open() {
    setRows([]);
    resetPreview();
    setRole("teacher");
    setScopes([]);
    setFileName("");
    dialog.current?.querySelector("form")?.reset();
    dialog.current?.showModal();
  }
  async function read(file?: File) {
    if (!file) return;
    setBusy(true);
    setRows([]);
    resetPreview();
    setFileName(file.name);
    try {
      const { readStudentFile } =
        await import("@/features/teaching/student-import-files");
      const parsed = await readStudentFile(file);
      if (parsed.errors.length) {
        setErrors(
          parsed.errors.map((s) => s.replaceAll("học viên", "nhân sự")),
        );
        return;
      }
      const validated = staffImportFile.safeParse(parsed.rows);
      if (!validated.success) {
        setErrors(
          validated.error.issues.map(
            (i) => `Dòng ${Number(i.path[0]) + 2}: ${i.message}`,
          ),
        );
        return;
      }
      setRows(validated.data);
    } catch (e) {
      setErrors([
        (e instanceof Error ? e.message : "Không thể đọc file.").replaceAll(
          "học viên",
          "nhân sự",
        ),
      ]);
    } finally {
      setBusy(false);
    }
  }
  async function download(format: "xlsx" | "csv") {
    setErrors([]);
    try {
      let blob: Blob;
      if (format === "csv")
        blob = new Blob(["\uFEFF" + importHeaders.join(",") + "\r\n"], {
          type: "text/csv;charset=utf-8",
        });
      else {
        const { Workbook } = await import("exceljs");
        const book = new Workbook(),
          sheet = book.addWorksheet("Nhân sự");
        sheet.addRow(importHeaders);
        sheet.columns = [
          { width: 28 },
          { width: 14 },
          { width: 15 },
          { width: 22 },
          { width: 36 },
        ];
        sheet.getColumn(4).numFmt = "@";
        sheet.getRow(1).font = {
          bold: true,
          color: { argb: "FFFFFFFF" },
          name: "Inter",
          size: 12,
        };
        sheet.getRow(1).height = 26;
        sheet.getRow(1).eachCell((c) => {
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF0C4FB3" },
          };
        });
        blob = new Blob([new Uint8Array(await book.xlsx.writeBuffer())], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = `ECORP_Mau_nhan_su.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErrors(["Chưa tải được mẫu. Vui lòng thử lại."]);
    }
  }
  async function run(preview: boolean) {
    const settings = staffImportSettings.safeParse({ role, scopes });
    if (!settings.success) {
      setErrors(settings.error.issues.map((i) => i.message));
      return;
    }
    const target = preview
      ? rows
      : rows.filter((r) =>
          results.some(
            (x) => x.email === r.email && ["ready", "error"].includes(x.status),
          ),
        );
    if (!target.length) return;
    setBusy(true);
    setErrors([]);
    let next = preview ? [] : [...results];
    let changed = false;
    try {
      for (let i = 0; i < target.length; i += 5) {
        const chunk = target.slice(i, i + 5);
        setProgress(
          `${preview ? "Đang kiểm tra" : "Đang nhập"} ${i + 1}–${Math.min(i + 5, target.length)} / ${target.length}`,
        );
        let incoming: StaffImportResult[];
        try {
          const response = await importStaff({
            settings: settings.data,
            people: chunk,
            preview,
          });
          incoming =
            response.results ??
            chunk.map((r) => ({
              email: r.email,
              status: "error" as const,
              message: response.error,
            }));
        } catch {
          incoming = chunk.map((r) => ({
            email: r.email,
            status: "error" as const,
            message: "Kết nối gián đoạn. Có thể thử lại.",
          }));
        }
        const emails = new Set(incoming.map((x) => x.email));
        next = [...next.filter((x) => !emails.has(x.email)), ...incoming];
        setResults(next);
        changed ||= incoming.some((x) => x.status === "created");
      }
      setInspected(true);
      setProgress(preview ? "Đã kiểm tra danh sách." : "Đã xử lý danh sách.");
      if (changed) await onChanged();
    } finally {
      setBusy(false);
    }
  }
  const pending = results.filter(
    (r) => r.status === "ready" || r.status === "error",
  ).length;
  return (
    <>
      <button type="button" onClick={open}>
        <Upload size={16} />
        Nhập hàng loạt
      </button>
      <dialog
        ref={dialog}
        className="administration-dialog administration-bulk-dialog"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        aria-labelledby="staff-bulk-title"
      >
        <header>
          <h2 id="staff-bulk-title">
            <Upload size={20} />
            Nhập nhân sự hàng loạt
          </h2>
          <button
            type="button"
            aria-label="Đóng nhập nhân sự"
            disabled={busy}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(!inspected);
          }}
        >
          <fieldset disabled={busy}>
            <div className="administration-import-toolbar">
              <strong>Tải file mẫu</strong>
              <button type="button" onClick={() => void download("xlsx")}>
                <Download size={16} />
                Excel
              </button>
              <button type="button" onClick={() => void download("csv")}>
                <Download size={16} />
                CSV
              </button>
            </div>
            <div className="administration-fields">
              <label>
                Chức danh
                <select
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value as typeof role);
                    setScopes([]);
                    resetPreview();
                  }}
                >
                  <option value="teacher">Teacher</option>
                  <option value="qlcl">QLCL</option>
                  <option value="cskh">CSKH</option>
                </select>
              </label>
              <label>
                Danh sách nhân sự
                <input
                  type="file"
                  accept=".xlsx,.csv"
                  aria-label="File nhân sự"
                  onChange={(e) => void read(e.target.files?.[0])}
                />
              </label>
            </div>
            <StaffScopePicker
              role={role}
              scopes={scopes}
              branches={data.branches}
              classes={data.classes}
              batch
              onChange={(next) => {
                setScopes(next);
                resetPreview();
              }}
            />
            <p className="administration-note">
              Mỗi file tối đa 100 nhân sự, 1 MB. Chức danh và phạm vi đã chọn áp
              dụng cho nhân sự mới. Email đã có sẽ bỏ qua và giữ nguyên tài
              khoản.
            </p>
          </fieldset>
          {fileName && (
            <p className="administration-note">
              {fileName} · {rows.length} nhân sự
            </p>
          )}
          {errors.length > 0 && (
            <div role="alert" className="administration-error">
              {errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          )}
          {rows.length > 0 && (
            <div className="portal-table-frame administration-import-preview">
              <table className="portal-table portal-table--named">
                <thead>
                  <tr>
                    <th>Họ và tên</th>
                    <th>Email</th>
                    <th>Kết quả</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const result = results.find((x) => x.email === r.email);
                    return (
                      <tr key={r.email}>
                        <th scope="row">{r.full_name}</th>
                        <td>{r.email}</td>
                        <td>
                          <span
                            className="administration-import-status"
                            data-status={result?.status}
                          >
                            {result
                              ? staffImportLabels[result.status]
                              : "Chờ kiểm tra"}
                          </span>
                          {result?.message && <small>{result.message}</small>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {progress && (
            <p role="status" className="administration-note">
              {progress}
            </p>
          )}
          <footer>
            <button
              type="button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Đóng
            </button>
            <button
              type="submit"
              className="administration-primary"
              disabled={busy || !rows.length || (inspected && !pending)}
            >
              {busy
                ? "Đang xử lý…"
                : !inspected
                  ? "Kiểm tra danh sách"
                  : `Nhập ${pending} nhân sự`}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
