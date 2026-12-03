"use client";
import { useId, useRef, useState } from "react";
import {
  Building2,
  Layers,
  GraduationCap,
  Users,
  TriangleAlert,
  HeartHandshake,
  MessageSquare,
  ChevronRight,
  X,
  Info,
  LoaderCircle,
  CalendarDays,
} from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { readAdminReport } from "./actions";
import { summarize, type AdminReport } from "./model";
import "./dashboard.css";
type Tab = "overview" | "learning" | "care" | "feedback";
type Metric =
  | "new_classes"
  | "classes"
  | "enrolled"
  | "attention"
  | "on_hold"
  | "withdrawn"
  | "taught"
  | "absences"
  | "missing"
  | "absence_percent"
  | "missing_percent"
  | "care_visits"
  | "care_under_four"
  | "care_qlcl"
  | "care_cshv"
  | "care_tg"
  | "feedback_teacher"
  | "feedback_ecorp"
  | "feedback_resolved"
  | "feedback_noted";
const tabs: { key: Tab; label: string; icon: typeof Layers }[] = [
  { key: "overview", label: "Tình hình cơ sở", icon: Building2 },
  { key: "learning", label: "Chuyên cần & Bài tập", icon: CalendarDays },
  { key: "care", label: "Chăm sóc học viên", icon: HeartHandshake },
  { key: "feedback", label: "Phản hồi", icon: MessageSquare },
];
const columns: Record<Tab, { key: Metric; label: string }[]> = {
  overview: [
    { key: "new_classes", label: "Lớp mới KG" },
    { key: "classes", label: "Số lớp" },
    { key: "enrolled", label: "Sĩ số" },
    { key: "attention", label: "HV cần chú ý" },
    { key: "on_hold", label: "Nghỉ / BL" },
    { key: "taught", label: "Buổi dạy" },
  ],
  learning: [
    { key: "absences", label: "HV nghỉ" },
    { key: "missing", label: "Thiếu BT" },
    { key: "absence_percent", label: "% HV nghỉ" },
    { key: "missing_percent", label: "% HV thiếu BTVN" },
  ],
  care: [
    { key: "care_visits", label: "Phiếu ghi nhận" },
    { key: "care_under_four", label: "<4" },
    { key: "care_qlcl", label: "QLCL CSHV" },
    { key: "care_cshv", label: "CSHV" },
    { key: "care_tg", label: "TG CSHV" },
  ],
  feedback: [
    { key: "feedback_teacher", label: "GV" },
    { key: "feedback_ecorp", label: "ECorp" },
    { key: "feedback_resolved", label: "Đã xử lý" },
    { key: "feedback_noted", label: "Đã ghi chú" },
  ],
};
const number = (value: number | null | undefined) =>
  value == null ? "—" : new Intl.NumberFormat("vi-VN").format(value);
function metric(value: number | null, key: Metric) {
  return key.endsWith("_percent")
    ? value === null
      ? "—"
      : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(value)}%`
    : number(value);
}
const unknown = "Chưa có dữ liệu cho chỉ số này.";
export function AdminDashboard({ initial }: { initial: AdminReport }) {
  const [report, setReport] = useState(initial),
    [branch, setBranch] = useState("all"),
    [tab, setTab] = useState<Tab>("overview"),
    [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const tabId = useId(),
    detailRef = useRef<HTMLElement>(null);
  const scope =
      branch === "all"
        ? report.branches
        : report.branches.filter((b) => b.id === branch),
    total = summarize(scope);
  const details = scope.find((b) => b.id === selected),
    period = report.month.split("-").reverse().join("/");
  async function monthChanged(value: string) {
    if (!value || pending) return;
    setPending(true);
    setError("");
    try {
      setReport(await readAdminReport(value));
    } catch {
      setError(
        "Không thể tải báo cáo. Vui lòng chọn lại kỳ báo cáo để thử lại.",
      );
    } finally {
      setPending(false);
    }
  }
  function openBranch(id: string) {
    setSelected(id);
    requestAnimationFrame(() =>
      detailRef.current?.focus({ preventScroll: true }),
    );
  }
  const stats = [
    { label: "Số lớp", key: "classes" as const, icon: Layers },
    {
      label: "Lớp mới khai giảng",
      key: "new_classes" as const,
      icon: GraduationCap,
    },
    { label: "Sĩ số", key: "enrolled" as const, icon: Users },
    { label: "HV cần chú ý", key: "attention" as const, icon: TriangleAlert },
  ];
  return (
    <div className="admin-dashboard" aria-busy={pending}>
      <header className="admin-heading">
        <div>
          <h1>Tổng quan chất lượng</h1>
          <p>Quản trị toàn hệ thống</p>
        </div>
        {pending && (
          <span role="status">
            <LoaderCircle size={16} className="animate-spin" />
            Đang cập nhật
          </span>
        )}
      </header>
      <section
        className="teacher-card admin-filters"
        aria-label="Bộ lọc báo cáo"
      >
        <label>
          <Building2 size={18} />
          Cơ sở
          <select
            value={branch}
            disabled={pending}
            onChange={(e) => {
              setBranch(e.target.value);
              setSelected(null);
            }}
          >
            <option value="all">Tất cả cơ sở</option>
            {report.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <CalendarDays size={18} />
          Kỳ báo cáo
          <input
            type="month"
            min="2000-01"
            max="2100-12"
            value={report.month}
            disabled={pending}
            onChange={(e) => void monthChanged(e.target.value)}
          />
        </label>
      </section>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <div className="admin-stats">
        {stats.map(({ label, key, icon: Icon }, i) => (
          <section
            className={`teacher-card admin-stat ${i === 0 ? "admin-stat-primary" : ""}`}
            key={key}
          >
            <span className="admin-icon">
              <Icon size={24} />
            </span>
            <div>
              <h2>{label}</h2>
              <strong data-attention={key === "attention" && !!total.attention}>
                {number(total[key])}
              </strong>
            </div>
          </section>
        ))}
      </div>
      <section className="teacher-card admin-report">
        <header className="admin-section-heading">
          <h2>
            <span className="admin-icon">
              <Building2 size={20} />
            </span>
            Báo cáo tình hình cơ sở
          </h2>
          <span className="admin-period">{period}</span>
        </header>
        <div
          className="teacher-class-tabs admin-report-tabs"
          role="tablist"
          aria-label="Báo cáo cơ sở"
        >
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              id={`${tabId}-${key}`}
              aria-controls={`${tabId}-panel`}
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
        <div
          id={`${tabId}-panel`}
          role="tabpanel"
          aria-labelledby={`${tabId}-${tab}`}
          className={`admin-report-body ${details ? "has-detail" : ""}`}
        >
          <div className="admin-report-main">
            <div className="admin-report-context">
              <span>
                {branch === "all" ? "Toàn công ty" : scope[0]?.name} · {period}
              </span>
              <span title="Sĩ số là tổng ghi danh hiện tại của các lớp hoạt động trong kỳ. HV nghỉ và Thiếu BT là lượt; % theo mẫu số HV hiện tại × buổi dạy, trung bình theo sheet MBO. Buổi dạy chỉ ghi nhận từ phiên điểm danh đã kết thúc.">
                <Info size={14} />
                Theo dữ liệu hiện có
              </span>
            </div>
            <div
              className="portal-table-scroll admin-table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Bảng tổng hợp theo cơ sở; cuộn ngang"
            >
              <table className="teacher-class-table admin-table">
                <thead>
                  <tr>
                    <th scope="col">Cơ sở</th>
                    {columns[tab].map((c) => (
                      <th key={c.key} scope="col">
                        {c.label}
                      </th>
                    ))}
                    <th scope="col">
                      <span className="sr-only">Chi tiết</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {scope.map((b) => (
                    <tr
                      key={b.id}
                      data-selected={selected === b.id}
                      onClick={() => openBranch(b.id)}
                    >
                      <th scope="row">
                        <button
                          type="button"
                          className="admin-branch-link"
                          onClick={() => openBranch(b.id)}
                        >
                          {b.name}
                        </button>
                      </th>
                      {columns[tab].map((c) => (
                        <td
                          key={c.key}
                          title={b[c.key] === null ? unknown : undefined}
                        >
                          {metric(
                            c.key === "on_hold"
                              ? b.on_hold + b.withdrawn
                              : b[c.key],
                            c.key,
                          )}
                        </td>
                      ))}
                      <td>
                        <button
                          type="button"
                          className="portal-round-arrow"
                          aria-label={`Chi tiết cơ sở ${b.name}`}
                          aria-expanded={selected === b.id}
                          onClick={() => openBranch(b.id)}
                        >
                          <ChevronRight size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <th scope="row">
                      {branch === "all" ? "Toàn công ty" : "Tổng"}
                    </th>
                    {columns[tab].map((c) => (
                      <td
                        key={c.key}
                        title={total[c.key] === null ? unknown : undefined}
                      >
                        {metric(
                          c.key === "on_hold"
                            ? (total.on_hold ?? 0) + (total.withdrawn ?? 0)
                            : total[c.key],
                          c.key,
                        )}
                      </td>
                    ))}
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
            {!scope.length && (
              <p className="admin-empty">
                Chưa có cơ sở trong phạm vi báo cáo.
              </p>
            )}
          </div>
          {details && (
            <aside
              className="admin-branch-detail"
              ref={detailRef}
              tabIndex={-1}
              aria-label={`Chi tiết ${details.name}`}
            >
              <header>
                <h3>Chi tiết cơ sở</h3>
                <button
                  type="button"
                  className="portal-round-arrow"
                  aria-label="Đóng chi tiết cơ sở"
                  onClick={() => setSelected(null)}
                >
                  <X size={16} />
                </button>
              </header>
              <strong className="admin-detail-name">{details.name}</strong>
              <dl>
                {[
                  ...columns.overview,
                  ...columns.learning,
                  ...columns.care.filter((c) => c.key === "care_visits"),
                  ...columns.feedback.filter(
                    (c) =>
                      c.key === "feedback_teacher" ||
                      c.key === "feedback_ecorp",
                  ),
                ].map((c) => (
                  <div key={c.key}>
                    <dt>{c.label}</dt>
                    <dd>
                      {metric(
                        c.key === "on_hold"
                          ? details.on_hold + details.withdrawn
                          : details[c.key],
                        c.key,
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <h3 className="admin-detail-classes-title">
                Lớp học ({details.classes})
              </h3>
              <ul>
                {details.class_details.map((c) => (
                  <li key={c.id}>
                    <PortalLink href={`/teacher/classes/${c.id}`}>
                      <span>
                        <strong>{c.code}</strong>
                        <small>
                          {c.ended ? "Đã kết thúc" : "Đang hoạt động"} ·{" "}
                          {number(c.enrolled)} ghi danh
                        </small>
                      </span>
                      <ChevronRight size={16} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
              {!details.classes && (
                <p className="admin-empty">Chưa có lớp trong kỳ.</p>
              )}
            </aside>
          )}
        </div>
      </section>
      <div className="admin-bottom-grids">
        <section className="teacher-card admin-summary">
          <h2>
            <span className="admin-icon">
              <HeartHandshake size={20} />
            </span>
            Chăm sóc - hỗ trợ học viên
          </h2>
          <p>
            {branch === "all" ? "Tổng toàn công ty trong kỳ" : scope[0]?.name} ·{" "}
            {number(total.care_visits)} phiếu ghi nhận
          </p>
          <dl className="admin-summary-metrics">
            {columns.care
              .filter((c) => c.key !== "care_visits")
              .map((c) => (
                <div key={c.key}>
                  <dt>{c.label}</dt>
                  <dd title={total[c.key] === null ? unknown : undefined}>
                    {metric(
                      c.key === "on_hold"
                        ? (total.on_hold ?? 0) + (total.withdrawn ?? 0)
                        : total[c.key],
                      c.key,
                    )}
                  </dd>
                </div>
              ))}
          </dl>
        </section>
        <section className="teacher-card admin-summary">
          <h2>
            <span className="admin-icon">
              <MessageSquare size={20} />
            </span>
            Phản hồi điểm danh không hài lòng
          </h2>
          <p>
            {branch === "all" ? "Tổng toàn công ty trong kỳ" : scope[0]?.name}
          </p>
          <dl className="admin-feedback-metrics">
            <div>
              <dt>GV</dt>
              <dd>{number(total.feedback_teacher)}</dd>
            </div>
            <div>
              <dt>ECorp</dt>
              <dd>{number(total.feedback_ecorp)}</dd>
            </div>
          </dl>
          <dl className="admin-feedback-status">
            <div>
              <dt>Đã xử lý</dt>
              <dd title={unknown}>{number(total.feedback_resolved)}</dd>
            </div>
            <div>
              <dt>Đã ghi chú</dt>
              <dd title={unknown}>{number(total.feedback_noted)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
