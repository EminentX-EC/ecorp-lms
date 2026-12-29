"use client";

import { Fragment, useId, useRef, useState, useEffect, type ReactNode } from "react";
import { List, X } from "lucide-react";
import "../../learning/question-drawer.css";
import { worksheetTaskHeading } from "@/features/learning/worksheet-task-heading";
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
import { InlineExerciseText } from "./inline-text";
import { isPronunciationExercise, plainExerciseText, restorePronunciationUnderline } from "./underline";
import { useWorksheetAnswers, type WorksheetDraft } from "@/features/learning/worksheet-draft";
import { MatchingPairs } from "./matching-pairs";
import { SpeakingPreview } from "./speaking";
import { WritingAnswer } from "./task-editor";
import "../../learning/worksheet-titles.css";

export function ExercisePreview({
  document,
  attempt,
  answerKey = false,
  writingFeedback,
  lessonTitle = "Danh sách câu hỏi",
  target,
  onEdit,
  onEditPart,
  onSelect,
}: {
  onEditPart?: (id: string) => void;
  document: ExerciseDocument;
  lessonTitle?: string;
  answerKey?: boolean;
  writingFeedback?: (questionId: string) => ReactNode;
  attempt?: {
    results?: Record<string, boolean | null>;
    draft?: WorksheetDraft;
    savedAnswers?: Record<string, Answer>;
    submit?: (answers: Record<string, Answer>) => Promise<{ error?: string; success?: string }>;
  };
  target?: { task?: string; question?: string } | null;
  onEdit?: (part: string, task: string, question?: string) => void;
  onSelect?: (part: string, task: string) => void;
}) {
  const steps = document.parts.flatMap((part) =>
    part.tasks.map((task) => ({ part, task })),
  );
  const [index, setIndex] = useState(0);
  const [showKey, toggleKey] = useState(Boolean(onEdit) || answerKey);
  const [checked, setChecked] = useState(false);
  const { answers, setAnswers, saveFailed, clearDraft } = useWorksheetAnswers(attempt?.draft, attempt?.savedAnswers);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(Boolean(attempt?.savedAnswers));
  const showAnswers = showKey && Boolean(onEdit || answerKey);
  const [picked, setPicked] = useState("");
  const questionDrawer = useRef<HTMLDialogElement>(null);
  const drawerTitle = useId();
  const [jump, setJump] = useState("");
  const [split, setSplit] = useState(50);
  const resizeSplit = (n: number) =>
    setSplit(Math.max(30, Math.min(70, Math.round(n))));
  const [readingSize, setReadingSize] = useState(13.5);
  const [highlight, setHighlight] = useState(false);
  const [marks] = useState(() =>
    typeof Highlight === "function" ? new Highlight() : null,
  );
  useEffect(() => {
    if (!marks) return;
    CSS.highlights.set("worksheet-reading", marks);
    return () => {
      CSS.highlights.delete("worksheet-reading");
    };
  }, [marks]);
  useEffect(() => {
    if (jump) {
      root.current
        ?.querySelector<HTMLElement>('[data-question="' + jump + '"]')
        ?.scrollIntoView({ block: "center" });
      setJump("");
    }
  }, [jump]);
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
  const instructions = task.instructions.replace(/^\s*(?:description|instructions?)\s*:\s*/gim, "").trim();
  const pronunciation = isPronunciationExercise(part.title, task.title, instructions);
  const choiceText = (value: string) => pronunciation ? restorePronunciationUnderline(value) : value;
  const issues = validateDraft(document);
  const invalid = new Set(
    issues.filter((issue) => issue.question).map((issue) => issue.question),
  );
  const totals = {
    selected: task.questions.filter(q => Array.isArray(answers[q.id]) ? answers[q.id].length > 0 : Boolean(answers[q.id])).length,
    all: task.questions.length,
  };
  const change = (q: Question, value: Answer) => {
    if (showAnswers || submitted || submitting) return;
    setAnswers((previous) => ({ ...previous, [q.id]: value }));
    setChecked(false);
  };
  async function submitWorksheet() {
    if (!attempt?.submit || submitting || submitted) return;
    const missing = steps.findIndex(({ task }) => task.questions.some(q => {
      const answer = answers[q.id];
      return !(Array.isArray(answer) ? answer : [answer]).some(value => value?.trim());
    }));
    if (missing >= 0) {
      setIndex(missing);
      setPicked("");
      setSubmitError("Vui lòng trả lời đủ các câu hỏi trước khi nộp.");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await attempt.submit(answers);
      if (result.success) { clearDraft(); setSubmitted(true); }
      else setSubmitError(result.error ?? "Chưa nộp được bài tập.");
    } catch {
      setSubmitError("Kết nối bị gián đoạn. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }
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
    if (!checked && !attempt?.results) return null;
    if (!attempt?.results && invalid.has(q.id))
      return (
        <small className="exercise-answer-status">Cần kiểm tra câu hỏi</small>
      );
    const result = attempt?.results ? attempt.results[q.id] ?? null : checkAnswer(task, q, answers[q.id]);
    return (
      <small
        className="exercise-answer-status"
        data-correct={result ?? undefined}
      >
        {result === null
          ? "Chưa chấm tự động"
          : q.grading === "word_count"
            ? result
              ? "Đạt số từ"
              : "Chưa đủ số từ"
            : result
              ? "Đúng"
              : "Chưa đúng"}
      </small>
    );
  };
  function keyFor(q: Question) {
    if (!showAnswers && !attempt?.results) return null;
    const items =
      q.kind === "bank" || q.kind === "match" ? task.bank : q.choices;
    const key =
      q.kind === "gap"
        ? q.accepted.join(" / ")
        : q.kind === "speaking" || q.kind === "writing"
          ? q.grading === "word_count"
            ? `Tối thiểu ${q.minWords} từ hợp lệ`
            : (q.grading ?? "Chưa cấu hình chấm")
          : q.correct
              .map((id) => {
                const value = items.find((c) => c.id === id)?.text;
                return value && ["single", "multiple"].includes(q.kind) ? choiceText(value) : value;
              })
              .join(q.kind === "order" ? " → " : ", ");
    return (
      <small className="exercise-inline-key">
        {q.grading === "word_count" ? key : q.kind !== "writing" && q.kind !== "speaking" ? <InlineExerciseText value={"Đáp án · " + (key || "Thiếu đáp án")} /> : null}
      </small>
    );
  }
  function control(q: Question, compact = false) {
    const keys = showAnswers;
    const answer = !keys
      ? answers[q.id]
      : q.kind === "gap"
        ? q.accepted[0]
        : ["single", "match", "bank"].includes(q.kind)
          ? q.correct[0]
          : q.correct;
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
                <InlineExerciseText value={c.text} />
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
      return (
        <span
          className="exercise-bank-slot"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain");
            if (
              !keys &&
              task.bank.some((item) => item.id === id) &&
              !blocked(q, id)
            )
              change(q, id);
          }}
        >
          <button
            type="button"
            aria-label={`Đặt từ vào ô ${number}`}
            onClick={() => {
              if (!keys && picked && !blocked(q, picked)) {
                change(q, picked);
                setPicked("");
              }
            }}
          >
            <InlineExerciseText value={task.bank.find((c) => c.id === answer)?.text ||
              (q.kind === "match" ? "Ghép nghĩa" : `Ô ${number}`)} />
          </button>
          {answer && !keys && (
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
              {plainExerciseText(choiceText(choice.text))}
            </option>
          ))}
        </select>
      );
    return (
      <div className="exercise-preview-options">
        {q.choices.map((choice, i) => (
          <label
            className="exercise-checkbox"
            data-answer-key={Boolean(
              showAnswers && q.correct.includes(choice.id),
            )}
            key={choice.id}
          >
            <input
              type={q.kind === "single" ? "radio" : "checkbox"}
              disabled={keys}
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
            <b>{String.fromCharCode(65 + i)}</b> <InlineExerciseText value={choiceText(choice.text)} />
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
          <InlineExerciseText value={preceding} />
          {q ? (
            <span
              data-question={q?.id}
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
        <InlineExerciseText value={value.slice(cursor)} />
      </>
    );
  }

  return (
    <section
      ref={root}
      className="exercise-card exercise-preview"
      aria-label="Xem trước bài tập"
    >
      <header className="foundation-tools">
        <h2 className="worksheet-title" data-worksheet-title="part">
          {part.title || "Part chưa có tên"}
        </h2>
        {part.html && /read/i.test(part.title) && (
          <>
            <button
              type="button"
              onClick={() => setReadingSize((n) => (n >= 18 ? 13.5 : n + 1.5))}
            >
              A+
            </button>
            {marks && (
              <button
                type="button"
                aria-pressed={highlight}
                onClick={() => setHighlight(!highlight)}
              >
                Highlight
              </button>
            )}
            {marks && highlight && (
              <button type="button" onClick={() => marks.clear()}>
                Xóa highlight
              </button>
            )}
          </>
        )}
        <button
          className="question-list-trigger"
          type="button"
          aria-haspopup="dialog"
          onClick={() => questionDrawer.current?.showModal()}
        >
          <List size={15} aria-hidden /> Questions
        </button>
      </header>
      <dialog
        ref={questionDrawer}
        className="ed-task-drawer"
        aria-labelledby={drawerTitle}
        onClick={(event) => {
          if (event.target === event.currentTarget &&
              event.clientX < event.currentTarget.getBoundingClientRect().left)
            event.currentTarget.close();
        }}
      >
        <header className="ed-task-drawer-header">
          <h2 id={drawerTitle}>{lessonTitle}</h2>
          <button type="button" aria-label="Đóng danh sách câu hỏi" onClick={() => questionDrawer.current?.close()}>
            <X size={18} aria-hidden />
          </button>
        </header>
        <p className="ed-task-drawer-key">Blue: answered. Red: still required.</p>
        {document.parts.filter(p => p.tasks.length).map(p => (
          <section key={p.id} className="ed-task-drawer-group">
            <h3 className="worksheet-title" data-worksheet-title="part">{p.title}</h3>
            {p.tasks.map((t, taskIndex) => {
              const step = steps.findIndex(entry => entry.part.id === p.id && entry.task.id === t.id);
              function navigate(question?: string) {
                questionDrawer.current?.close();
                setIndex(step);
                setPicked("");
                setChecked(false);
                setJump(question ?? "");
              }
              return (
                <div key={t.id} className="ed-task-drawer-part" data-current={step === index}>
                  <button type="button" className="ed-task-drawer-question worksheet-title"
                    data-worksheet-title="task" aria-current={step === index ? "step" : undefined}
                    onClick={() => navigate()}>
                    {t.implicit ? t.format : worksheetTaskHeading(t.title, taskIndex, t.questions.length)}
                  </button>
                  <div className="ed-task-drawer-quizzes">
                    {t.questions.map((q, j) => {
                      const answer = answers[q.id];
                      const answered = (Array.isArray(answer) ? answer : [answer]).some(value => value?.trim());
                      const label = t.format === "Writing" ? "Response" : q.number ?? j + 1;
                      return (
                        <button key={q.id} type="button" className="ed-task-drawer-quiz worksheet-title"
                          data-worksheet-title="question" data-answered={answered} data-missing={checked && !answered}
                          aria-label={`${p.title}, ${label}, ${answered ? "đã trả lời" : "chưa trả lời"}`}
                          onClick={() => navigate(q.id)}>
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </dialog>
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
      <div
        className="exercise-preview-grid"
        style={{ "--source-width": split + "%" } as React.CSSProperties}
      >
        <div
          className="worksheet-part-source"
          style={
            { "--worksheet-copy": readingSize + "px" } as React.CSSProperties
          }
          onPointerUp={(e) => {
            const selection = window.getSelection();
            if (
              highlight &&
              marks &&
              selection?.rangeCount &&
              !selection.isCollapsed
            ) {
              const range = selection.getRangeAt(0);
              if (e.currentTarget.contains(range.commonAncestorContainer)) {
                marks.add(range.cloneRange());
                selection.removeAllRanges();
              }
            }
          }}
        >
          {part.html?.replace(/<[^>]+>|&nbsp;/g, "").trim() || /<(?:img|audio|video|iframe)\b|data-(?:mp3=|drive-|youtube-|exercise-)/i.test(part.html ?? "") ? <RichContent html={part.html} /> : <p><strong>Hoàn thành các câu hỏi <span className="worksheet-side">trong phần bên cạnh.</span><span className="worksheet-below">bên dưới.</span></strong></p>}
          {issues
            .filter(
              (i) => i.part === part.id && i.message.startsWith("Thiếu audio"),
            )
            .map((i) => (
              <small key={i.message} role="status">
                {i.message}{" "}
                {onEditPart && (
                  <button type="button" onClick={() => onEditPart(part.id)}>
                    Gắn audio
                  </button>
                )}
              </small>
            ))}
        </div>
        <div
          className="worksheet-divider"
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label="Điều chỉnh độ rộng cột Part"
          aria-valuemin={30}
          aria-valuemax={70}
          aria-valuenow={split}
          title="Kéo để chỉnh độ rộng. Nhấp đúp để chia đều."
          onDoubleClick={() => setSplit(50)}
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.preventDefault();
              e.currentTarget.focus();
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => {
            const box = e.currentTarget.parentElement?.getBoundingClientRect();
            if (box?.width && e.currentTarget.hasPointerCapture(e.pointerId))
              resizeSplit(((e.clientX - box.left) * 100) / box.width);
          }}
          onKeyDown={(e) => {
            const n = (
              {
                ArrowLeft: split - 2,
                ArrowRight: split + 2,
                Home: 30,
                End: 70,
                Enter: 50,
              } as Record<string, number>
            )[e.key];
            if (n !== undefined) {
              e.preventDefault();
              resizeSplit(n);
            }
          }}
        />
        <div
          className={
            "exercise-preview-content" +
            (task.format === "Matching" ? " matching-workspace" : "")
          }
        >
          {!task.implicit && task.title.trim() && (
            <h3 className="worksheet-title" data-worksheet-title="task">
              {worksheetTaskHeading(task.title, part.tasks.indexOf(task), task.questions.length)}
            </h3>
          )}
          {!instructions && !task.title.trim() && (
            <p>Trả lời các câu hỏi dưới đây.</p>
          )}
          {instructions && (
            <p className="exercise-keep-lines"><InlineExerciseText value={instructions} /></p>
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
                      <InlineExerciseText value={item.text} />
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
                    data-question={q.id}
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
          {task.questions.every((q) => q.kind === "match") && (
            <MatchingPairs
              key={task.id}
              task={task}
              answers={answers}
              keys={showAnswers}
              readOnly={submitted}
              feedback={checked || attempt?.results ? q => <>{status(q)} {keyFor(q)}</> : undefined}
              change={(id, value) => {
                if (submitted || submitting) return;
                setAnswers((prev) => ({ ...prev, [id]: value }));
                setChecked(false);
              }}
              edit={onEdit ? (id) => onEdit(part.id, task.id, id) : undefined}
            />
          )}
          {task.questions.map((q, position) =>
            placed.has(q.id) ||
            task.questions.every((item) => item.kind === "match") ? null : (
              <fieldset
                key={q.id}
                data-review-focus={target?.question === q.id}
                data-question={q.id}
                className="exercise-preview-question"
              >
                <legend
                  className="worksheet-title"
                  data-worksheet-title="question"
                >
                  {q.number ?? position + 1}. <InlineExerciseText value={q.prompt || "Câu hỏi"} />
                </legend>
                {control(q)}
                {status(q)} {keyFor(q)}
                {q.kind === "writing" && writingFeedback?.(q.id)}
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
        {attempt ? (
          submitted ? <span role="status">Đã nộp bài</span> :
          attempt.submit && (
            <button className="exercise-primary" type="button" disabled={submitting} onClick={submitWorksheet}>
              {submitting ? "Đang nộp…" : "Nộp bài"}
            </button>
          )
        ) : !answerKey && (
          <button className="exercise-secondary" type="button" onClick={() => setChecked(true)}>
            Kiểm tra thử
          </button>
        )}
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
      </footer>
      {saveFailed && <p className="exercise-alert" role="alert">Chưa lưu được bản nháp trên thiết bị. Hãy giữ trang này mở.</p>}
      {submitError && <p className="exercise-alert" role="alert">{submitError}</p>}
    </section>
  );
}
