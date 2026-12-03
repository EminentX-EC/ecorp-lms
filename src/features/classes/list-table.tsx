"use client";
import { PortalLink } from "@/features/portal/portal-link";
import type { TeacherClassSummary } from "@/features/teaching/teacher-data";
import type { ClassOptions, ClassReport } from "./model";
import { ClassControls } from "./controls";
import { ChevronRight } from "lucide-react";
const n = (v: number | null | undefined) =>
  v == null
    ? "—"
    : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(v);
const groups = [
  [
    "Thông tin lớp",
    ["Cơ sở", "Khai giảng", "Thứ / Ca học", "Giáo viên", "Trạng thái"],
  ],
  ["Học viên", ["Tổng ghi danh", "Hiện tại", "Chênh lệch", "Cần chú ý"]],
  ["Tiến độ", ["Lộ trình", "Buổi đã dạy", "Vlog"]],
  ["Chăm sóc học viên", ["Lượt CSHV", "Không hài lòng", "QLCL", "CSHV", "TG"]],
  [
    "Chuyên cần / Bài tập",
    ["Lượt nghỉ", "Thiếu BT", "% HV nghỉ", "% HV thiếu BTVN"],
  ],
  ["Phản hồi điểm danh", ["Về GV", "Về ECORP", "Đã xử lý", "Đã ghi chú"]],
] as const;
export function ClassListTable({
  classes,
  reports,
  options,
}: {
  classes: TeacherClassSummary[];
  reports: ClassReport[];
  options: ClassOptions | null;
}) {
  return (
    <section className="teacher-card portal-table-card">
      <div className="class-list-period">
        <span>{classes.length} lớp · Tình hình lớp học</span>
        <span>Tổng hợp tích lũy theo lớp</span>
      </div>
      <div
        className="portal-table-scroll portal-table-frame class-index-frame"
        tabIndex={0}
        role="region"
        aria-label="Bảng quản lý lớp học; cuộn ngang"
      >
        <table className="portal-table portal-table--named class-index-table">
          <colgroup>
            <col style={{ width: "var(--portal-table-name-width)" }} />
            {groups
              .flatMap((g) => g[1])
              .map((_, i) => (
                <col
                  key={i}
                  style={{ width: i === 2 ? 175 : i === 3 ? 165 : 115 }}
                />
              ))}
            <col style={{ width: 64 }} />
          </colgroup>
          <thead>
            <tr className="class-index-group">
              <th rowSpan={2} scope="col">
                Lớp
              </th>
              {groups.map(([label, cols]) => (
                <th key={label} scope="colgroup" colSpan={cols.length}>
                  {label}
                </th>
              ))}
              <th rowSpan={2} scope="col">
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
            <tr>
              {groups
                .flatMap((g) => g[1])
                .map((label, i) => (
                  <th key={`${i}-${label}`} scope="col">
                    {label}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {classes.map((c) => {
              const r = reports.find((r) => r.id === c.id),
                o = r?.overview,
                m = options?.classes.find((x) => x.id === c.id),
                denominator = (o?.students.active ?? 0) * (r?.taught ?? 0);
              return (
                <tr key={c.id}>
                  <th scope="row">
                    <PortalLink href={`/teacher/classes/${c.id}`}>
                      {c.code}
                    </PortalLink>
                    <small className="class-list-course">
                      {c.track} | {c.course}
                    </small>
                  </th>
                  <td>{c.room}</td>
                  <td>
                    {(m?.starts_on ?? c.startsOn)
                      ? new Date(
                          `${m?.starts_on ?? c.startsOn}T00:00:00+07:00`,
                        ).toLocaleDateString("vi-VN", {
                          timeZone: "Asia/Ho_Chi_Minh",
                        })
                      : "—"}
                  </td>
                  <td>
                    {c.days}
                    <br />
                    {c.time}
                  </td>
                  <td>{c.teacherName || "—"}</td>
                  <td>
                    <span className="teacher-status" data-ended={c.ended}>
                      {c.ended ? "Đã kết thúc" : "Đang hoạt động"}
                    </span>
                  </td>
                  <td>{n(o?.students.enrolled)}</td>
                  <td>{n(o?.students.active)}</td>
                  <td>
                    {o ? n(o.students.enrolled - o.students.active) : "—"}
                  </td>
                  <td data-warning={!!o?.students.attention}>
                    {n(o?.students.attention)}
                  </td>
                  <td>{n(r?.planned)}</td>
                  <td>{n(r?.taught)}</td>
                  <td>{n(r?.vlogs)}</td>
                  <td>{n(o?.care.visits)}</td>
                  <td data-warning={!!o?.care.dissatisfied}>
                    {n(o?.care.dissatisfied)}
                  </td>
                  <td>—</td>
                  <td>—</td>
                  <td>—</td>
                  <td data-warning={!!o?.attendance.absent}>
                    {n(o?.attendance.absent)}
                  </td>
                  <td data-warning={!!o?.homework.missing}>
                    {n(o?.homework.missing)}
                  </td>
                  <td>
                    {denominator
                      ? `${n(((o?.attendance.absent ?? 0) / denominator) * 100)}%`
                      : "—"}
                  </td>
                  <td>
                    {denominator
                      ? `${n(((o?.homework.missing ?? 0) / denominator) * 100)}%`
                      : "—"}
                  </td>
                  <td data-warning={!!o?.feedback.teacher}>
                    {n(o?.feedback.teacher)}
                  </td>
                  <td data-warning={!!o?.feedback.ecorp}>
                    {n(o?.feedback.ecorp)}
                  </td>
                  <td>—</td>
                  <td>—</td>
                  <td>
                    {options && m ? (
                      <ClassControls
                        options={options}
                        item={m}
                        ended={c.ended}
                      />
                    ) : (
                      <PortalLink
                        href={`/teacher/classes/${c.id}`}
                        aria-label={`Vào lớp ${c.code}`}
                      >
                        <ChevronRight size={17} />
                      </PortalLink>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
