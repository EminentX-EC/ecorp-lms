import { useState } from "react";
import { editable, propose, type Selection } from "../../../../v2/lib/revision";
import type { ExerciseDocument, ExerciseScope } from "./model";
export function Revise({
  doc,
  scope,
  apply,
  close,
  selected,
}: {
  doc: ExerciseDocument;
  scope: ExerciseScope;
  apply: (next: ExerciseDocument) => void;
  close: () => void;
  selected: Selection | null;
}) {
  const [instruction, set] = useState("");
  const [area, choose] = useState(
    selected?.question
      ? "question"
      : selected?.task
        ? "task"
        : selected
          ? "part"
          : "all",
  );
  const [result, show] = useState<ReturnType<typeof propose>>();
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  async function ask() {
    wait(true);
    report("");
    show(undefined);
    try {
      const target =
        !selected || area === "all"
          ? null
          : {
              part: selected.part,
              task: area !== "part" ? selected.task : undefined,
              question: area === "question" ? selected.question : undefined,
            };
      const fields = editable(doc, target).map(({ label, value }) => ({
        label,
        value,
      }));
      const params = new URLSearchParams({
        mode: "edit",
        version: scope.version,
        number: String(scope.number),
      });
      const response = await (
        await import("@v2/session")
      ).teacherRequest(
        "/.netlify/functions/exercise-import?" + params,
        JSON.stringify({ instruction, fields }),
      );
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Chưa thể sửa.");
      const proposal = propose(doc, target, data);
      if (!proposal.diff.length) report("Không có thay đổi.");
      else show(proposal);
    } catch (e) {
      report(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Đề xuất không hợp lệ. Hãy thử lại.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <dialog
      className="exercise-revise exercise-fields"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={close}
      aria-label="Chỉnh sửa với AI"
    >
      <header>
        <h2>Sửa nội dung với AI</h2>
        <button type="button" onClick={close} aria-label="Đóng">
          ✕
        </button>
      </header>
      <label>
        Phạm vi
        <select
          disabled={busy}
          value={area}
          onChange={(e) => {
            choose(e.target.value);
            show(undefined);
          }}
        >
          <option value="all">Toàn bài</option>
          {selected && <option value="part">Part đang chọn</option>}
          {selected?.task && <option value="task">Task đang chọn</option>}
          {selected?.question && (
            <option value="question">Câu đang chọn</option>
          )}
        </select>
      </label>
      <label>
        Yêu cầu chỉnh sửa
        <textarea
          disabled={busy}
          maxLength={1500}
          value={instruction}
          onChange={(e) => {
            set(e.target.value);
            show(undefined);
          }}
          placeholder="Ví dụ, rút gọn hướng dẫn Task 2, giữ nguyên độ khó."
        />
      </label>
      <small>
        Chỉ gửi nội dung trong phạm vi đã chọn. Cấu trúc, giao diện, điểm và đáp
        án được khóa.
      </small>
      {error && (
        <p className="exercise-alert" role="alert">
          {error}
        </p>
      )}
      {result?.diff.map(({ label, before, after }, i) => (
        <div className="exercise-diff" key={i}>
          <strong>{label}</strong>
          <del>{before}</del>
          <ins>{after}</ins>
        </div>
      ))}
      <div className="exercise-inline-actions">
        <button className="exercise-secondary" onClick={close}>
          Hủy
        </button>
        <button
          className="exercise-primary"
          disabled={busy || !instruction.trim()}
          onClick={ask}
        >
          {busy ? "Đang phân tích…" : result ? "Thử lại" : "Gửi yêu cầu"}
        </button>
        {result && (
          <button
            className="exercise-primary"
            onClick={() => apply(result.next)}
          >
            Áp dụng {result.diff.length} thay đổi
          </button>
        )}
      </div>
    </dialog>
  );
}
