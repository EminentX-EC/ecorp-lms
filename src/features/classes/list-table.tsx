"use client";
import { PortalLink } from "@/features/portal/portal-link";
import type { TeacherClassSummary } from "@/features/teaching/teacher-data";
import type { ClassOptions, ClassReport } from "./model";
import { ClassControls } from "./controls";
import {
  ChevronRight,
  Building2,
  CalendarDays,
  HeartHandshake,
  MessageSquare,
} from "lucide-react";
import React, { useId, useState } from "react";
import { ReportTabs } from "@/features/portal/report-tabs";
type ReportTab = "overview" | "learning" | "care" | "feedback";
const tabs: { key: ReportTab; label: string; icon: typeof Building2 }[] = [
  { key: "overview", label: "Tình hình lớp", icon: Building2 },
  { key: "learning", label: "Chuyên cần & Bài tập", icon: CalendarDays },
  { key: "care", label: "Chăm sóc học viên", icon: HeartHandshake },
  { key: "feedback", label: "Phản hồi", icon: MessageSquare },
];
const visibleGroups: Record<ReportTab, number[]> = {
  overview: [0, 1, 2],
  learning: [4],
  care: [3],
  feedback: [5],
};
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
  const [tab, setTab] = useState<ReportTab>("overview");
  const tabId = useId();
  const allColumns = groups.flatMap((g, group) =>
    g[1].map((label) => ({ label, group })),
  );
  const selected = allColumns
    .map((c, index) => ({ ...c, index }))
    .filter((c) => visibleGroups[tab].includes(c.group));
  return (
    <section className="teacher-card portal-table-card">
      <ReportTabs
        id={tabId}
        label="Tình hình lớp học"
        tabs={tabs}
        value={tab}
        onChange={setTab}
      />
      <div
        id={`${tabId}-panel`}
        role="tabpanel"
        aria-labelledby={`${tabId}-${tab}`}
        className="class-report-body"
      >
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
          <table
            className="portal-table portal-table--named class-index-table"
            style={{
              minWidth: Math.max(
                760,
                284 +
                  selected.reduce(
                    (sum, c) =>
                      sum + (c.index === 2 ? 175 : c.index === 3 ? 165 : 115),
                    0,
                  ),
              ),
            }}
          >
            <colgroup>
              <col style={{ width: "var(--portal-table-name-width)" }} />
              {selected.map((c) => (
                <col
                  key={c.index}
                  style={{
                    width: c.index === 2 ? 175 : c.index === 3 ? 165 : undefined,
                  }}
                />
              ))}
              <col style={{ width: 64 }} />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Lớp</th>
                {selected.map((c) => (
                  <th key={c.index} scope="col">
                    {c.label}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Thao tác</span>
                </th>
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
                    {[
                      <td>{c.room}</td>,
                      <td>
                        {(m?.starts_on ?? c.startsOn)
                          ? new Date(
                              `${m?.starts_on ?? c.startsOn}T00:00:00+07:00`,
                            ).toLocaleDateString("vi-VN", {
                              timeZone: "Asia/Ho_Chi_Minh",
                            })
                          : "—"}
                      </td>,
                      <td>
                        {c.days}
                        <br />
                        {c.time}
                      </td>,
                      <td>{c.teacherName || "—"}</td>,
                      <td>
                        <span className="teacher-status" data-ended={c.ended}>
                          {c.ended ? "Đã kết thúc" : "Đang hoạt động"}
                        </span>
                      </td>,
                      <td>{n(o?.students.enrolled)}</td>,
                      <td>{n(o?.students.active)}</td>,
                      <td>
                        {o ? n(o.students.enrolled - o.students.active) : "—"}
                      </td>,
                      <td data-warning={!!o?.students.attention}>
                        {n(o?.students.attention)}
                      </td>,
                      <td>{n(r?.planned)}</td>,
                      <td>{n(r?.taught)}</td>,
                      <td>{n(r?.vlogs)}</td>,
                      <td>{n(o?.care.visits)}</td>,
                      <td data-warning={!!o?.care.dissatisfied}>
                        {n(o?.care.dissatisfied)}
                      </td>,
                      <td>—</td>,
                      <td>—</td>,
                      <td>—</td>,
                      <td data-warning={!!o?.attendance.absent}>
                        {n(o?.attendance.absent)}
                      </td>,
                      <td data-warning={!!o?.homework.missing}>
                        {n(o?.homework.missing)}
                      </td>,
                      <td>
                        {denominator
                          ? `${n(((o?.attendance.absent ?? 0) / denominator) * 100)}%`
                          : "—"}
                      </td>,
                      <td>
                        {denominator
                          ? `${n(((o?.homework.missing ?? 0) / denominator) * 100)}%`
                          : "—"}
                      </td>,
                      <td data-warning={!!o?.feedback.teacher}>
                        {n(o?.feedback.teacher)}
                      </td>,
                      <td data-warning={!!o?.feedback.ecorp}>
                        {n(o?.feedback.ecorp)}
                      </td>,
                      <td>—</td>,
                      <td>—</td>,
                    ]
                      .filter((_, index) =>
                        selected.some((c) => c.index === index),
                      )
                      .map((cell, index) => (
                        <React.Fragment key={selected[index].index}>
                          {cell}
                        </React.Fragment>
                      ))}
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
      </div>
    </section>
  );
}
