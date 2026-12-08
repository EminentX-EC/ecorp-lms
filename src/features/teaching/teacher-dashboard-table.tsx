"use client";

import { Fragment, useId, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { learningPathColor } from "@/features/portal/presentation";
import "./teacher-dashboard.css";
import type { DashboardRow } from "./teacher-dashboard-model";

const empty = "-";
const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
});

export function TeacherDashboardTable({
  title,
  label,
  rows,
}: {
  title: string;
  label: string;
  rows: DashboardRow[];
}) {
  const id = useId();
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <section
      className="teacher-card portal-table-card workboard-period"
      aria-labelledby={id}
    >
      <header className="portal-table-toolbar workboard-period-heading">
        <h2 id={id}>{title}</h2>
        <span className="workboard-period-date">
          <CalendarDays size={16} aria-hidden="true" />
          {label}
        </span>
      </header>
      <div
        className="portal-table-scroll workboard-table-scroll"
        role="region"
        aria-label={title}
        tabIndex={0}
      >
        <table className="portal-table workboard-table" role="table">
          <colgroup>
            <col className="workboard-col-class" />
            <col className="workboard-col-compact" span={2} />
          </colgroup>
          <colgroup>
            <col className="workboard-col-compact" span={2} />
          </colgroup>
          <colgroup>
            <col className="workboard-col-compact" />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th rowSpan={2} scope="col">
                Lớp
              </th>
              <th rowSpan={2} scope="col">
                Buổi dạy
              </th>
              <th rowSpan={2} scope="col">
                Chuyên cần
              </th>
              <th colSpan={2} scope="colgroup">
                BTVN
              </th>
              <th rowSpan={2} scope="col">
                Chăm sóc
              </th>
              <th rowSpan={2} scope="col">
                Cần chú ý
              </th>
            </tr>
            <tr>
              <th scope="col">Đã làm</th>
              <th scope="col">Điểm TB /10</th>
            </tr>
          </thead>
          {rows.map((row, index) => {
            const isOpen = expanded === row.id;
            const rowId = `${id}-${row.id}`;
            const hasDetails = row.sessions.length > 0;
            return (
              <Fragment key={row.id}>
                <tbody
                  className="workboard-class-summary"
                  data-open={isOpen}
                  data-alternate={index % 2 === 1}
                >
                  <tr>
                    <th scope="row">
                      <PortalLink
                        className="workboard-class-link"
                        href={`/teacher/classes/${row.id}`}
                      >
                        <span
                          aria-hidden="true"
                          className="workboard-track-dot"
                          data-class-track={learningPathColor(row.track)}
                        />
                        {row.code}
                      </PortalLink>
                    </th>
                    <td data-mobile-label="Buổi dạy">
                      {row.taught}/{row.planned}
                    </td>
                    <td data-mobile-label="Chuyên cần">
                      {row.attendance ?? empty}
                    </td>
                    <td data-mobile-label="Đã làm BTVN">
                      {row.submitted ?? empty}
                    </td>
                    <td data-mobile-label="Điểm TB /10">
                      {row.score ?? empty}
                    </td>
                    <td data-mobile-label="Chăm sóc">
                      <CareMetric value={row.care} warning={row.careWarning} />
                    </td>
                    <td>
                      <div className="workboard-issue">
                        <span>
                          {row.issues.length
                            ? row.issues.join(" · ")
                            : row.showStable
                              ? "Đang ổn"
                              : empty}
                        </span>
                        {hasDetails && (
                          <button
                            type="button"
                            className="portal-round-arrow"
                            aria-expanded={isOpen}
                            aria-controls={isOpen ? rowId : undefined}
                            aria-label={`${isOpen ? "Thu gọn" : "Xem từng buổi của"} lớp ${row.code}`}
                            onClick={() => setExpanded(isOpen ? null : row.id)}
                          >
                            {isOpen ? (
                              <ChevronDown size={16} aria-hidden="true" />
                            ) : (
                              <ChevronRight size={16} aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
                {isOpen && (
                  <tbody id={rowId} className="workboard-session-details">
                    {row.sessions.map((session) => (
                      <tr key={session.id}>
                        <th scope="row">
                          <span className="sr-only">{row.code} · </span>
                          {session.weekday}
                        </th>
                        <td className="workboard-session-date">
                          {session.date}
                        </td>
                        <td data-mobile-label="Chuyên cần">
                          {session.attendance ?? empty}
                        </td>
                        <td data-mobile-label="Đã làm BTVN">
                          {session.submitted ?? empty}
                        </td>
                        <td data-mobile-label="Điểm TB /10">
                          {session.score ?? empty}
                        </td>
                        <td data-mobile-label="Chăm sóc">
                          {session.careWarning && session.canRecord ? (
                            <PortalLink
                              href={`/teacher/classes/${row.id}?tab=care&session=${session.id}`}
                              title="Ghi nhận chăm sóc buổi này"
                            >
                              <CareMetric value={session.care} warning />
                            </PortalLink>
                          ) : (
                            <CareMetric
                              value={session.care}
                              warning={session.careWarning}
                            />
                          )}
                        </td>
                        <td>
                          {session.issues.join(" · ")}
                          {session.reward === 50000 && (
                            <span className="workboard-reward">
                              +{money.format(session.reward)}
                            </span>
                          )}
                          {!session.issues.length &&
                            session.reward !== 50000 &&
                            empty}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                )}
              </Fragment>
            );
          })}
          {!rows.length && (
            <tbody>
              <tr>
                <td colSpan={7}>Chưa có lớp được phân công.</td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </section>
  );
}

function CareMetric({
  value,
  warning,
}: {
  value: string | null;
  warning: boolean;
}) {
  if (!value) return empty;
  return warning ? (
    <span
      className="workboard-care-warning"
      title="Có buổi chưa đủ 2 học viên được chăm sóc"
    >
      <span className="sr-only">Thiếu chăm sóc · </span>
      {value}
    </span>
  ) : (
    value
  );
}
