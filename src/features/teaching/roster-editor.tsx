"use client";
import { useRef } from "react";
import { Pencil, X } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { saveStudentDetails } from "./actions";
export function RosterEditor({
  classId,
  student,
  status,
}: {
  classId: string;
  student: {
    id: string;
    full_name: string;
    phone: string | null;
    parent_name?: string | null;
    parent_phone?: string | null;
    gender: string | null;
    birth_year: number | null;
  };
  status: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="teacher-edit-icon"
        type="button"
        aria-label={`Chỉnh sửa ${student.full_name}`}
        onClick={() => dialog.current?.showModal()}
      >
        <Pencil size={17} />
      </button>
      <dialog
        className="teacher-dialog"
        ref={dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <h3>Thông tin học viên</h3>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <ActionForm
          action={saveStudentDetails.bind(null, classId, student.id)}
          label="Lưu thông tin"
        >
          <label>
            Họ và tên
            <input
              name="fullName"
              defaultValue={student.full_name}
              required
              maxLength={150}
            />
          </label>
          <label>
            Số điện thoại
            <input
              name="phone"
              defaultValue={student.phone ?? ""}
              maxLength={30}
            />
          </label>
          <div className="form-grid">
            <label>
              Tên phụ huynh
              <input
                name="parentName"
                defaultValue={student.parent_name ?? ""}
                maxLength={150}
              />
            </label>
            <label>
              Số điện thoại phụ huynh
              <input
                name="parentPhone"
                type="tel"
                defaultValue={student.parent_phone ?? ""}
                maxLength={30}
              />
            </label>
          </div>
          <div className="form-grid">
            <label>
              Giới tính
              <select name="gender" defaultValue={student.gender ?? ""}>
                <option value="">—</option>
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
                <option value="other">Khác</option>
              </select>
            </label>
            <label>
              Năm sinh
              <input
                type="number"
                name="birthYear"
                min={1900}
                max={new Date().getFullYear()}
                defaultValue={student.birth_year ?? ""}
              />
            </label>
          </div>
          <label>
            Trạng thái
            <select
              name="status"
              defaultValue={status}
              disabled={status === "completed"}
            >
              <option value="active">Đang học</option>
              <option value="on_hold">Bảo lưu</option>
              <option value="withdrawn">Đã rời lớp</option>
              {status === "completed" && (
                <option value="completed">Đã học</option>
              )}
            </select>
          </label>
          {status === "completed" && (
            <input type="hidden" name="status" value={status} />
          )}
        </ActionForm>
      </dialog>
    </>
  );
}
