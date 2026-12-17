"use client";

import { useRef } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  formats,
  countWords,
  writingWordCount,
  kinds,
  newChoice,
  newQuestion,
  safeImage,
  slotPattern,
  type Choice,
  type Kind,
  type Question,
  type Task,
} from "./model";

const layoutLabels = {
  list: "Danh sách câu hỏi",
  passage: "Đoạn văn",
  table: "Bảng",
  form: "Biểu mẫu",
  diagram: "Ảnh hoặc sơ đồ",
} as const;

export function ChoiceRows({
  items,
  label,
  onChange,
  selected,
  onChoose,
  multiple = false,
}: {
  items: Choice[];
  label: string;
  onChange: (items: Choice[]) => void;
  selected?: string[];
  onChoose?: (id: string) => void;
  multiple?: boolean;
}) {
  return (
    <div className="exercise-form-rows">
      {items.map((item, index) => (
        <div className="exercise-form-row" key={item.id}>
          {onChoose && (
            <input
              type={multiple ? "checkbox" : "radio"}
              name={`correct-${items[0]?.id}`}
              aria-label={`Đáp án đúng ${index + 1}`}
              checked={selected?.includes(item.id) ?? false}
              onChange={() => onChoose(item.id)}
            />
          )}
          <input
            aria-label={`${label} ${index + 1}`}
            value={item.text}
            maxLength={500}
            onChange={(e) =>
              onChange(
                items.map((other) =>
                  other.id === item.id
                    ? { ...other, text: e.target.value }
                    : other,
                ),
              )
            }
          />
          <button
            type="button"
            aria-label={`Xóa lựa chọn ${index + 1}`}
            onClick={() =>
              onChange(items.filter((other) => other.id !== item.id))
            }
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <button
        className="exercise-secondary"
        type="button"
        disabled={items.length >= (onChoose ? 30 : 80)}
        onClick={() => onChange([...items, newChoice()])}
      >
        <Plus size={16} /> Thêm lựa chọn
      </button>
    </div>
  );
}

export function QuestionEditor({
  question,
  task,
  onChange,
}: {
  question: Question;
  task: Task;
  onChange: (q: Question) => void;
}) {
  const q = question;
  const patch = (data: Partial<Question>) => onChange({ ...q, ...data });
  const hasChoices =
    q.kind === "single" || q.kind === "multiple" || q.kind === "order";
  const bankChoice = q.kind === "bank";

  return (
    <div className="exercise-fields">
      <div className="exercise-field-pair">
        <label>
          Dạng bài
          <select
            value={q.kind}
            onChange={(e) => {
              const kind = e.target.value as Kind;
              if (
                kind === q.kind ||
                !window.confirm(
                  "Đổi dạng sẽ thiết lập lại lựa chọn, đáp án và giới hạn của câu. Tiếp tục?",
                )
              )
                return;
              const next = newQuestion(kind);
              onChange({
                ...next,
                number: q.number,
                id: q.id,
                prompt: q.prompt,
                points: q.points,
                location: q.location,
                needsReview: q.needsReview,
              });
            }}
          >
            {Object.entries(kinds).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số câu trong đề
          <input
            type="number"
            min={1}
            max={9999}
            value={q.number ?? ""}
            onChange={(e) =>
              patch({
                number: e.target.value ? Number(e.target.value) : undefined,
              })
            }
          />
        </label>
        <label>
          Điểm tối đa
          <input
            type="number"
            min=".01"
            max="100"
            step=".01"
            value={q.points}
            onChange={(e) => patch({ points: e.target.valueAsNumber || 0 })}
          />
        </label>
      </div>
      <label>
        Nội dung câu hỏi
        <textarea
          value={q.prompt}
          maxLength={6000}
          onChange={(e) => patch({ prompt: e.target.value })}
        />
      </label>
      {hasChoices && (
        <>
          <label>
            Mẫu lựa chọn
            <select
              value=""
              onChange={(e) => {
                const presets: Record<string, string[]> = {
                  tf: ["True", "False"],
                  tfng: ["True", "False", "Not Given"],
                  ynng: ["Yes", "No", "Not Given"],
                };
                const texts = presets[e.target.value];
                if (
                  texts &&
                  (!q.choices.some((c) => c.text || q.correct.length) ||
                    window.confirm("Thay danh sách lựa chọn của câu này?"))
                )
                  patch({ choices: texts.map(newChoice), correct: [] });
              }}
            >
              <option value="" disabled>
                Chọn mẫu (không bắt buộc)
              </option>
              <option value="tf">True / False</option>
              <option value="tfng">True / False / Not Given</option>
              <option value="ynng">Yes / No / Not Given</option>
            </select>
          </label>
          <div>
            <h3>Lựa chọn và đáp án đúng</h3>
            <ChoiceRows
              items={q.choices}
              label="Lựa chọn"
              selected={q.correct}
              multiple={q.kind !== "single"}
              onChange={(choices) =>
                patch({
                  choices,
                  correct: q.correct.filter((id) =>
                    choices.some((c) => c.id === id),
                  ),
                })
              }
              onChoose={(id) =>
                patch({
                  correct:
                    q.kind === "single"
                      ? [id]
                      : q.correct.includes(id)
                        ? q.correct.filter((value) => value !== id)
                        : [...q.correct, id],
                })
              }
            />
          </div>
        </>
      )}
      {q.kind === "order" && (
        <p>
          Tick theo thứ tự đúng ·{" "}
          {q.correct
            .map((id) => q.choices.find((c) => c.id === id)?.text)
            .join(" → ")}
        </p>
      )}
      {q.kind === "match" && (
        <fieldset>
          <legend>Đáp án nối đúng</legend>
          {task.bank.map(choice => (
            <label key={choice.id} className="exercise-checkbox">
              <input type="checkbox" checked={q.correct.includes(choice.id)} disabled={!choice.text.trim()}
                onChange={event => patch({
                  correct: event.target.checked
                    ? [...q.correct, choice.id]
                    : q.correct.filter(id => id !== choice.id),
                })} />
              {choice.text || "Chưa nhập nội dung"}
            </label>
          ))}
        </fieldset>
      )}
      {bankChoice && (
        <label>
          Đáp án trong danh sách dùng chung
          <select
            value={q.correct[0] ?? ""}
            onChange={(e) =>
              patch({ correct: e.target.value ? [e.target.value] : [] })
            }
          >
            <option value="">Chọn lựa chọn</option>
            {task.bank.map((c) => (
              <option key={c.id} value={c.id} disabled={!c.text.trim()}>
                {c.text || "Chưa nhập nội dung"}
              </option>
            ))}
          </select>
        </label>
      )}
      {q.kind === "gap" && (
        <>
          <div>
            <h3>Đáp án chấp nhận</h3>
            <label>
              Mỗi đáp án một dòng
              <textarea
                aria-label="Đáp án chấp nhận"
                value={q.accepted.join("\n")}
                onChange={(e) =>
                  patch({
                    accepted: e.target.value
                      .split("\n")
                      .slice(0, 30)
                      .map((line) => line.slice(0, 400)),
                  })
                }
              />
            </label>
          </div>
          <label>
            Số từ tối đa
            <input
              type="number"
              min="0"
              max="5000"
              value={q.maxWords}
              onChange={(e) => patch({ maxWords: e.target.valueAsNumber || 0 })}
            />
            <small>Nhập 0 để bỏ giới hạn.</small>
          </label>
        </>
      )}
      {(q.kind === "speaking" || q.kind === "writing") && (
        <label>
          Phương thức chấm dự kiến
          <select
            value={q.grading ?? ""}
            onChange={(e) =>
              patch({
                grading: (e.target.value as Question["grading"]) || undefined,
              })
            }
          >
            <option value="">Chưa thiết lập</option>
            {q.kind === "writing" && <option value="word_count">Đủ số từ hợp lệ</option>}
            <option value="self">Tự đối chiếu</option>
            <option value="ai">AI</option>
            <option value="rubric">Rubric</option>
            <option value="manual">Thủ công</option>
          </select>
          <small>{q.grading === "word_count" ? "Đạt khi đủ số từ tối thiểu. Từ 3 lần kéo dài chữ hoặc gõ chuỗi bất thường, các từ đó không được tính. Đoạn lặp liên tiếp từ 5 lần chỉ tính một lần." : "Bản nháp chỉ lưu cấu hình, không chấm tự luận."}</small>
        </label>
      )}
      {q.kind === "writing" && (
        <>
          <label>
            Số từ tối thiểu
            <input
              type="number"
              min="0"
              max="5000"
              value={q.minWords}
              onChange={(e) => patch({ minWords: e.target.valueAsNumber || 0 })}
            />
            <small>Đếm tổng số từ trong các ô của câu.</small>
          </label>
          <label>
            Tên các ô trả lời
            <textarea
              value={q.fields.join("\n")}
              onChange={(e) =>
                patch({
                  fields: e.target.value
                    .split("\n")
                    .slice(0, 12)
                    .map((line) => line.slice(0, 300)),
                })
              }
            />
            <small>Mỗi tên một dòng. Để trống để dùng một ô.</small>
          </label>
        </>
      )}
      {task.layout === "diagram" && (q.kind === "gap" || q.kind === "bank") && (
        <>
          <h3>Vị trí ô trên ảnh</h3>
          <p>Bấm vào ảnh hoặc nhập tọa độ theo phần trăm.</p>
          {safeImage(task.image) && (
            <div className="exercise-diagram">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Sơ đồ chọn vị trí ô"
                src={task.image}
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  patch({
                    location: {
                      x: Math.round(((e.clientX - box.left) / box.width) * 100),
                      y: Math.round(((e.clientY - box.top) / box.height) * 100),
                    },
                  });
                }}
              />
              {q.location && (
                <span
                  className="exercise-diagram-pin"
                  style={{ left: q.location.x + "%", top: q.location.y + "%" }}
                >
                  Ô
                </span>
              )}
            </div>
          )}
          <div className="exercise-field-pair">
            <label>
              Ngang (%)
              <input
                type="number"
                min="0"
                max="100"
                value={q.location?.x ?? ""}
                onChange={(e) =>
                  patch({
                    location: {
                      x: e.target.valueAsNumber || 0,
                      y: q.location?.y ?? 50,
                    },
                  })
                }
              />
            </label>
            <label>
              Dọc (%)
              <input
                type="number"
                min="0"
                max="100"
                value={q.location?.y ?? ""}
                onChange={(e) =>
                  patch({
                    location: {
                      y: e.target.valueAsNumber || 0,
                      x: q.location?.x ?? 50,
                    },
                  })
                }
              />
            </label>
          </div>
        </>
      )}
      {q.needsReview && (
        <p className="exercise-alert">
          {q.needsReview}{" "}
          <button
            type="button"
            onClick={() => patch({ needsReview: undefined })}
          >
            Đã kiểm tra
          </button>
        </p>
      )}
    </div>
  );
}

export function TaskEditor({
  task,
  onChange,
  onSelect,
}: {
  task: Task;
  onChange: (task: Task) => void;
  onSelect: (id: string) => void;
}) {
  const body = useRef<HTMLTextAreaElement>(null);
  const slots =
    task.layout === "passage" ||
    task.layout === "table" ||
    task.layout === "form";
  const patch = (data: Partial<Task>) => onChange({ ...task, ...data });

  function insertSlot(id: string) {
    const input = body.current;
    if (!input) return;
    const token = `[[${id}]]`;
    const marker = `[Ô ${task.questions.findIndex((q) => q.id === id) + 1}]`;
    const next =
      input.value.slice(0, input.selectionStart) +
      marker +
      input.value.slice(input.selectionEnd);
    if (task.body.includes(token)) {
      input.focus();
      const position = input.value.indexOf(marker);
      if (position >= 0)
        input.setSelectionRange(position, position + marker.length);
      return;
    }
    patch({ body: fromDisplay(next) });
    requestAnimationFrame(() => input.focus());
  }
  function fromDisplay(value: string) {
    return value.replace(/\[Ô (\d+)\]/g, (marker: string, i: string) => {
      const q = task.questions[Number(i) - 1];
      return q ? `[[${q.id}]]` : marker;
    });
  }
  const displayBody = task.body.replace(slotPattern, (_, id: string) => {
    const index = task.questions.findIndex((q) => q.id === id);
    return index < 0 ? "[Ô đã xóa]" : `[Ô ${index + 1}]`;
  });

  return (
    <div className="exercise-fields">
      <label>
        Type trong Word
        <select
          value={task.format ?? ""}
          onChange={(e) => {
            const format = e.target.value as Task["format"];
            if (!format) {
              patch({ format: undefined });
              return;
            }
            const [kind, layout, ...choices] = formats[format];
            const reset = task.questions.some(
              (q) => q.kind !== kind || choices.length > 0,
            );
            if (
              reset &&
              !confirm(
                "Đổi dạng sẽ đặt lại lựa chọn và đáp án của nhóm. Tiếp tục?",
              )
            )
              return;
            patch({
              format,
              layout: layout as Task["layout"],
              questions: reset
                ? task.questions.map((q) => {
                    const next = newQuestion(kind as Kind);
                    return {
                      ...next,
                      id: q.id,
                      number: q.number,
                      prompt: q.prompt,
                      points: q.points,
                      choices: choices.length
                        ? choices.map(newChoice)
                        : next.choices,
                    };
                  })
                : task.questions,
            });
          }}
        >
          <option value="">Tùy chỉnh</option>
          {Object.keys(formats).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <label>
        Tên Task (nếu có)
        <input
          value={task.title}
          maxLength={180}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <label>
        Mô tả và hướng dẫn Task (nếu có)
        <textarea
          value={task.instructions}
          maxLength={6000}
          onChange={(e) => patch({ instructions: e.target.value })}
        />
      </label>
      <label>
        Bố cục
        <select
          value={task.layout}
          onChange={(e) => patch({ layout: e.target.value as Task["layout"] })}
        >
          {Object.entries(layoutLabels).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {slots && (
        <div>
          <label>
            Nội dung {layoutLabels[task.layout].toLocaleLowerCase("vi")}
            <textarea
              ref={body}
              rows={7}
              value={displayBody}
              maxLength={30000}
              onChange={(e) => patch({ body: fromDisplay(e.target.value) })}
            />
          </label>
          {task.layout !== "passage" && (
            <small>Mỗi hàng một dòng. Dùng dấu | để ngăn cách cột.</small>
          )}
          <div className="exercise-inline-actions">
            {task.questions.map(
              (q, index) =>
                ["gap", "bank", "single"].includes(q.kind) && (
                  <button
                    type="button"
                    className="exercise-secondary"
                    key={q.id}
                    onClick={() => insertSlot(q.id)}
                  >
                    {task.body.includes(`[[${q.id}]]`) ? "Đến ô" : "Chèn ô"}{" "}
                    {index + 1}
                  </button>
                ),
            )}
          </div>
        </div>
      )}
      {task.layout === "diagram" && (
        <label>
          Địa chỉ ảnh HTTPS
          <input
            value={task.image}
            maxLength={2000}
            onChange={(e) => patch({ image: e.target.value })}
          />
        </label>
      )}
      <div>
        <h3>Danh sách từ hoặc lựa chọn dùng chung</h3>
        <p>Dùng cho câu nối cột và kéo thả.</p>
        <label className="exercise-checkbox">
          <input
            type="checkbox"
            checked={task.reuse}
            onChange={(e) => patch({ reuse: e.target.checked })}
          />{" "}
          Cho phép dùng lại lựa chọn
        </label>
        <ChoiceRows
          items={task.bank}
          label="Lựa chọn chung"
          onChange={(bank) => patch({ bank })}
        />
      </div>
      <div className="exercise-question-list">
        {task.questions.map((q, index) => (
          <button type="button" key={q.id} onClick={() => onSelect(q.id)}>
            Câu {q.number ?? index + 1} <small>{kinds[q.kind]}</small>
          </button>
        ))}
      </div>
      {task.needsReview && (
        <p className="exercise-alert">
          {task.needsReview}{" "}
          <button
            type="button"
            onClick={() => patch({ needsReview: undefined })}
          >
            Đã kiểm tra
          </button>
        </p>
      )}
    </div>
  );
}

export function WritingAnswer({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const fields = question.fields.filter((field) => field.trim());
  const labels = fields.length ? fields : ["Câu trả lời"];
  const raw = countWords(value.join(" "));
  const total = question.grading === "word_count" ? writingWordCount(value.join(" ")) : raw;
  return (
    <div className="exercise-fields">
      {labels.map((label, i) => (
        <label key={i}>
          {label}
          <textarea
            rows={6}
            maxLength={10000}
            value={value[i] ?? ""}
            onChange={(e) =>
              onChange(
                labels.map((_, position) =>
                  position === i ? e.target.value : (value[position] ?? ""),
                ),
              )
            }
          />
        </label>
      ))}
      <small aria-live="polite">
        {total}
        {question.minWords ? ` / ${question.minWords}` : ""} từ
        {raw > total && ` · Không tính ${raw - total} từ do lặp hoặc gõ chuỗi bất thường`}
        {question.minWords > 0 && total >= question.minWords
          ? " · Đạt yêu cầu số từ"
          : ""}
      </small>
    </div>
  );
}
