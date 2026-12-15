"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ListChecks, Sparkles, Pencil } from "lucide-react";
import {
  applyFindings,
  confirmFinding,
  reviewSummary,
} from "../../../../v2/lib/review";
import type { ExerciseDocument, ExerciseScope, Issue } from "./model";
import "./review-panel.css";

export function ReviewPanel({
  draft,
  issues,
  scope,
  preview,
  disabled,
  apply,
  jump,
  edit,
}: {
  draft: ExerciseDocument;
  issues: Issue[];
  scope: ExerciseScope;
  preview: boolean;
  disabled: boolean;
  apply: (update: (doc: ExerciseDocument) => ExerciseDocument) => void;
  jump: (issue: Issue) => void;
  edit: (issue: Issue) => void;
}) {
  const { tasks, total, clear, warnings, errors } = reviewSummary(
    draft,
    issues,
  );
  const [expanded, setExpanded] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
    setStatus("");
    return () => {
      latest.current = { parts: [] };
    };
  }, [draft]);
  async function review() {
    if (
      !window.confirm(
        "Gửi văn bản bài tập và đáp án đến dịch vụ AI để kiểm tra? Hãy bỏ thông tin cá nhân trước khi gửi. AI chỉ đưa ra nhận xét.",
      )
    )
      return;
    setBusy(true);
    setStatus("");
    try {
      const query = new URLSearchParams({
        version: scope.version,
        number: String(scope.number),
        mode: "review",
      });
      const response = await (
        await import("@v2/session")
      ).teacherRequest(
        "/.netlify/functions/exercise-import?" + query,
        JSON.stringify(draft),
      );
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Chưa thể kiểm tra bằng AI.");
      if (latest.current !== draft) return;
      const result = applyFindings(draft, data);
      if (!data.findings.length)
        setStatus(
          "AI không phát hiện thêm vấn đề. Vẫn cần đối chiếu đáp án gốc.",
        );
      else {
        apply((doc) => (doc === draft ? result : applyFindings(doc, data)));
        setExpanded(true);
      }
    } catch (error) {
      setStatus(
        error instanceof Error && error.name === "Error"
          ? error.message
          : "Không đọc được phản hồi AI. Bản nháp vẫn được giữ nguyên.",
      );
    } finally {
      setBusy(false);
    }
  }
  const ordered = [...issues].sort(
    (a, b) => Number(!!a.confirmable) - Number(!!b.confirmable),
  );
  return (
    <section aria-label="Rà soát bài tập" className="worksheet-review">
      <div className="review-bar">
        <div className="review-title">
          <ListChecks size={20} />
          <div>
            <h2>Rà soát bài tập</h2>
            <small>
              {draft.parts.length} Part · {tasks} Task · {total} câu
            </small>
          </div>
        </div>
        <div className="review-counts" aria-live="polite">
          <span>
            {clear}/{total} câu không có cảnh báo
          </span>
          {errors > 0 && (
            <span className="review-error">{errors} lỗi cần sửa</span>
          )}
          {warnings > 0 && (
            <span className="review-warning">{warnings} cần xác nhận</span>
          )}
        </div>
        {issues.length > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Thu gọn" : "Chi tiết"}
            <ChevronDown size={15} />
          </button>
        )}
        {preview && (
          <button
            className="exercise-secondary"
            type="button"
            disabled={busy || disabled || !total}
            onClick={review}
          >
            <Sparkles size={15} />
            {busy ? "AI đang kiểm tra…" : "AI Review"}
          </button>
        )}
      </div>
      {status && <p role="status">{status}</p>}
      {expanded && issues.length > 0 && (
        <ul className="review-list">
          {ordered.map((issue, i) => {
            const p = draft.parts.find((p) => p.id === issue.part)!;
            const t = p.tasks.find((t) => t.id === issue.task);
            const q = t?.questions.find((q) => q.id === issue.question);
            const location = [
              "Part " + (draft.parts.indexOf(p) + 1),
              t && "Task " + (p.tasks.indexOf(t) + 1),
              t && q && "Câu " + (q.number ?? t.questions.indexOf(q) + 1),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li
                key={[
                  issue.part,
                  issue.task,
                  issue.question,
                  issue.message,
                  i,
                ].join(":")}
              >
                <button
                  type="button"
                  className="review-target"
                  onClick={() => (preview && t ? jump(issue) : edit(issue))}
                >
                  <span
                    className={
                      issue.confirmable ? "review-warning" : "review-error"
                    }
                  >
                    {issue.confirmable
                      ? "Xác nhận"
                      : issue.kind === "answer"
                        ? "Đáp án"
                        : "Cần sửa"}
                  </span>
                  <span>
                    <strong>{location}</strong>
                    {issue.message}
                  </span>
                </button>
                <div>
                  <button type="button" onClick={() => edit(issue)}>
                    <Pencil size={14} />
                    Sửa
                  </button>
                  {issue.confirmable && (
                    <button
                      type="button"
                      disabled={busy || disabled}
                      className="exercise-secondary"
                      onClick={() => apply((doc) => confirmFinding(doc, issue))}
                    >
                      <Check size={15} />
                      Đã kiểm tra
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
