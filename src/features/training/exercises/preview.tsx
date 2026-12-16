"use client";

import { Fragment, useRef, useState, useEffect } from "react";
import { RichContent } from "@/features/learning/embedded-media";
import {
  checkAnswer,
  safeImage,
  slotPattern,
  validateDraft,
  type Answer,
  type ExerciseDocument,
  type Question,
} from "./model";
import { SpeakingPreview } from "./speaking";
import { WritingAnswer } from "./task-editor";
import "../../learning/worksheet-titles.css";

export function ExercisePreview({
  document,
  target,
  onEdit,
  onSelect, onSave, saveLabel, saveDisabled,
}: {
  onSave?: () => void;
  saveLabel?: string;
  saveDisabled?: boolean;
  document: ExerciseDocument;
  target?: { task?: string; question?: string } | null;
  onEdit?: (part: string, task: string, question?: string) => void;
  onSelect?: (part: string, task: string) => void;
}) {
  const steps = document.parts.flatMap((part) =>
    part.tasks.map((task) => ({ part, task })),
  );
  const [index, setIndex] = useState(0);
  const [showKey, toggleKey] = useState(Boolean(onEdit));
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [picked, setPicked] = useState("");
  const root = useRef<HTMLElement>(null);
  const current = steps[index];
  useEffect(() => {
    if (!target?.task) return;
    const step = steps.findIndex((s) => s.task.id === target.task);
    if (step < 0) return;
    setIndex(step);
    setChecked(false);
    setPicked("");
    const frame = requestAnimationFrame(() => {
      const field =
        root.current?.querySelector<HTMLElement>("[data-review-focus=true]") ??
        root.current;
      field?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  const activePart = current?.part.id,
    activeTask = current?.task.id;
  useEffect(() => {
    if (activePart && activeTask) onSelect?.(activePart, activeTask);
  }, [activePart, activeTask, onSelect]);
  if (!current)
    return (
      <div className="exercise-card">
        <p>Thêm Part và Task để xem trước.</p>
      </div>
    );
  const { part, task } = current;
  const issues = validateDraft(document);
  const invalid = new Set(
    issues.filter((issue) => issue.question).map((issue) => issue.question),
  );
  const totals = {
    selected: task.questions.filter((q) => answers[q.id] !== undefined).length,
    all: task.questions.length,
  };
  const change = (q: Question, value: Answer) => {
    setAnswers((previous) => ({ ...previous, [q.id]: value }));
    setChecked(false);
  };
  const placed = new Set<string>();
  const blocked = (q: Question, value: string) =>
    !task.reuse &&
    task.questions.some(
      (other) =>
        other.id !== q.id &&
        other.kind === q.kind &&
        answers[other.id] === value,
    );
  const status = (q: Question) => {
    if (!checked) return null;
    if (invalid.has(q.id))
      return (
        <small className="exercise-answer-status">Cần kiểm tra câu hỏi</small>
      );
    const result = checkAnswer(task, q, answers[q.id]);
    return (
      <small
        className="exercise-answer-status"
        data-correct={result ?? undefined}
      >
        {result === null ? "Chưa chấm tự động" : q.grading === "word_count" ? (result ? "Đạt số từ" : "Chưa đủ số từ") : result ? "Đúng" : "Chưa đúng"}
      </small>
    );
  };
  function keyFor(q: Question) {
    if (!onEdit || !showKey) return null;
            const items =
              q.kind === "bank" || q.kind === "match" ? task.bank : q.choices;
            const key =
              q.kind === "gap"
                ? q.accepted.join(" / ")
                : q.kind === "speaking" || q.kind === "writing"
                  ? (q.grading === "word_count" ? `Tối thiểu ${q.minWords} từ hợp lệ` : q.grading ?? "Chưa cấu hình chấm")
                  : q.correct
                      .map((id) => items.find((c) => c.id === id)?.text)
                      .join(q.kind === "order" ? " → " : ", ");
    return <small className="exercise-inline-key">Đáp án · {key || "Thiếu đáp án"}</small>;
  }
  function control(q: Question, compact = false) {
    const answer = answers[q.id];
    const number =
      q.number ?? task.questions.findIndex((item) => item.id === q.id) + 1;
    if (q.kind === "speaking") return <SpeakingPreview key={q.id} />;
    if (q.kind === "order") {
      const order = Array.isArray(answer) ? answer : [];
      return (
        <div className="exercise-fields">
          <div>
            {order
              .map((id) => q.choices.find((c) => c.id === id)?.text)
              .join(" → ")}
          </div>
          <div className="exercise-inline-actions">
            {q.choices.map((c) => (
              <button
                type="button"
                className="exercise-secondary"
                key={c.id}
                disabled={order.includes(c.id)}
                onClick={() => change(q, [...order, c.id])}
              >
                {c.text}
              </button>
            ))}
            <button type="button" onClick={() => change(q, [])}>
              Đặt lại
            </button>
          </div>
        </div>
      );
    }
    if (q.kind === "writing")
      return (
        <WritingAnswer
          question={q}
          value={Array.isArray(answer) ? answer : []}
          onChange={(value) => change(q, value)}
        />
      );
    if (q.kind === "gap")
      return (
        <input
          className={compact ? "exercise-preview-gap" : undefined}
          aria-label={`Câu ${number}`}
          value={typeof answer === "string" ? answer : ""}
          maxLength={400}
          onChange={(e) => change(q, e.target.value)}
        />
      );
    if (q.kind === "match" || q.kind === "bank") {
      if (q.kind === "bank")
        return (
          <span
            className="exercise-bank-slot"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              if (task.bank.some((item) => item.id === id) && !blocked(q, id))
                change(q, id);
            }}
          >
            <button
              type="button"
              aria-label={`Đặt từ vào ô ${number}`}
              onClick={() => {
                if (picked && !blocked(q, picked)) {
                  change(q, picked);
                  setPicked("");
                }
              }}
            >
              {task.bank.find((c) => c.id === answer)?.text || `Ô ${number}`}
            </button>
            {answer && (
              <button
                type="button"
                aria-label={`Xóa từ ở ô ${number}`}
                onClick={() => change(q, "")}
              >
                ×
              </button>
            )}
          </span>
        );
      return (
        <select
          aria-label={`Nối cột cho câu ${number}`}
          value={typeof answer === "string" ? answer : ""}
          onChange={(e) => change(q, e.target.value)}
        >
          <option value="">Chọn vế đúng</option>
          {task.bank.map((option) => (
            <option
              key={option.id}
              value={option.id}
              disabled={blocked(q, option.id)}
            >
              {option.text}
            </option>
          ))}
        </select>
      );
    }
    if (compact && q.kind === "single")
      return (
        <select
          className="exercise-preview-gap"
          aria-label={`Câu ${number}`}
          value={typeof answer === "string" ? answer : ""}
          onChange={(e) => change(q, e.target.value)}
        >
          <option value="">Chọn đáp án</option>
          {q.choices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.text}
            </option>
          ))}
        </select>
      );
    return (
      <div className="exercise-preview-options">
        {q.choices.map((choice) => (
          <label className="exercise-checkbox" data-answer-key={Boolean(onEdit && showKey && q.correct.includes(choice.id))} key={choice.id}>
            <input
              type={q.kind === "single" ? "radio" : "checkbox"}
              name={q.id}
              checked={
                Array.isArray(answer)
                  ? answer.includes(choice.id)
                  : answer === choice.id
              }
              onChange={(e) => {
                const current = Array.isArray(answer) ? answer : [];
                change(
                  q,
                  q.kind === "single"
                    ? choice.id
                    : e.target.checked
                      ? [...current, choice.id]
                      : current.filter((id) => id !== choice.id),
                );
              }}
            />
            {choice.text}
          </label>
        ))}
      </div>
    );
  }
  function inline(value: string) {
    let cursor = 0;
    const segments = [...value.matchAll(slotPattern)].map((match) => {
      const preceding = value.slice(cursor, match.index);
      cursor = match.index + match[0].length;
      const q = task.questions.find(
        (item) =>
          item.id === match[1] && ["single", "gap", "bank"].includes(item.kind),
      );
      if (q) placed.add(q.id);
      return (
        <Fragment key={match.index}>
          {preceding}
          {q ? (
            <span
              data-review-focus={target?.question === q.id}
              className="exercise-slot-transition"
            >
              <b>{q.number ?? task.questions.indexOf(q) + 1}</b>{" "}
              {control(q, true)}
              {status(q)} {keyFor(q)}
            </span>
          ) : (
            "[Ô cần kiểm tra]"
          )}
        </Fragment>
      );
    });
    return (
      <>
        {segments}
        {value.slice(cursor)}
      </>
    );
  }

  return (
    <section
      ref={root}
      className="exercise-card exercise-preview"
      aria-label="Xem trước bài tập"
    >
      <header>
        <h2 className="worksheet-title" data-worksheet-title="part">
          {part.title || "Part chưa có tên"}
        </h2>
        <span>
          {index + 1} / {steps.length} Task
        </span>
      </header>
      {onEdit && (
        <div className="exercise-inline-actions exercise-preview-actions">
          <button
            className="exercise-secondary"
            type="button"
            onClick={() => onEdit(part.id, task.id)}
          >
            Sửa nhóm câu này
          </button>
          <button
            className="exercise-secondary"
            type="button"
            aria-expanded={showKey}
            onClick={() => toggleKey(!showKey)}
          >
            {showKey ? "Ẩn đáp án" : "Key Answers"}
          </button>
          <small>{task.format}</small>
        </div>
      )}
      <div className="exercise-preview-grid">
        <div>{part.html && <RichContent html={part.html} />}</div>
        <div className="exercise-preview-content">
          {task.title.trim() && (
            <h3 className="worksheet-title" data-worksheet-title="task">
              {task.title}
            </h3>
          )}
          {task.instructions.trim() && (
            <p className="exercise-keep-lines">{task.instructions}</p>
          )}
          {task.bank.length > 0 &&
            task.questions.some((q) => q.kind === "bank") && (
              <div className="exercise-bank" aria-label="Ngân hàng từ">
                {task.bank.map((item) => {
                  const used =
                    !task.reuse &&
                    task.questions.some(
                      (q) => q.kind === "bank" && answers[q.id] === item.id,
                    );
                  return (
                    <button
                      type="button"
                      key={item.id}
                      draggable={!used}
                      disabled={used}
                      aria-pressed={picked === item.id}
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", item.id)
                      }
                      onClick={() =>
                        setPicked(picked === item.id ? "" : item.id)
                      }
                    >
                      {item.text}
                    </button>
                  );
                })}
              </div>
            )}
          {task.layout === "passage" && (
            <div className="exercise-keep-lines">{inline(task.body)}</div>
          )}
          {(task.layout === "table" || task.layout === "form") && (
            <div className="exercise-preview-table">
              <table>
                <caption>{task.title || "Bảng điền thông tin"}</caption>
                <tbody>
                  {task.body
                    .split(/\n/)
                    .filter(Boolean)
                    .map((line, row) => (
                      <tr key={row}>
                        {line.split("|").map((cell, col) =>
                          task.layout === "form" && col === 0 ? (
                            <th scope="row" key={col}>
                              {inline(cell)}
                            </th>
                          ) : (
                            <td key={col}>{inline(cell)}</td>
                          ),
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
          {task.layout === "diagram" && safeImage(task.image) && (
            <div className="exercise-diagram">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt={task.title || "Sơ đồ"}
                src={task.image}
                loading="lazy"
              />
              {task.questions.map((q) => {
                if (!q.location || !["gap", "bank"].includes(q.kind))
                  return null;
                placed.add(q.id);
                return (
                  <div
                    data-review-focus={target?.question === q.id}
                    className="exercise-diagram-pin"
                    key={q.id}
                    style={{
                      left: q.location.x + "%",
                      top: q.location.y + "%",
                    }}
                  >
                    {control(q, true)}
                    {status(q)} {keyFor(q)}
                  </div>
                );
              })}
            </div>
          )}
          {task.questions.map((q, position) =>
            placed.has(q.id) ? null : (
              <fieldset
                key={q.id}
                data-review-focus={target?.question === q.id}
                className="exercise-preview-question"
              >
                <legend
                  className="worksheet-title"
                  data-worksheet-title="question"
                >
                  {q.number ?? position + 1}. {q.prompt || "Câu hỏi"}
                </legend>
                {control(q)}
                {status(q)} {keyFor(q)}
                {onEdit && (
                  <button
                    type="button"
                    className="exercise-secondary"
                    onClick={() => onEdit(part.id, task.id, q.id)}
                  >
                    Sửa câu
                  </button>
                )}
              </fieldset>
            ),
          )}
        </div>
      </div>
      <footer className="exercise-inline-actions">
        <button
          className="exercise-secondary"
          type="button"
          disabled={index === 0}
          onClick={() => {
            setIndex(index - 1);
            setChecked(false);
            setPicked("");
          }}
        >
          Trước
        </button>
        <span>
          {totals.selected}/{totals.all} đã trả lời
        </span>
        <button
          className="exercise-secondary"
          type="button"
          onClick={() => setChecked(true)}
        >
          Kiểm tra thử
        </button>
        {onSave && index === steps.length - 1 ? (
          <button className="exercise-primary" type="button" onClick={onSave} disabled={saveDisabled}>{saveLabel}</button>
        ) : (
        <button
          className="exercise-secondary"
          type="button"
          disabled={index >= steps.length - 1}
          onClick={() => {
            setIndex(index + 1);
            setChecked(false);
            setPicked("");
          }}
        >
          Tiếp
        </button>
        )}
      </footer>
    </section>
  );
}
