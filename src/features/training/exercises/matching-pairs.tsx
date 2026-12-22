import { InlineExerciseText } from "./inline-text";
import { matchingColor } from "../../learning/matching-colors";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Task, Answer, Question } from "./model";

type MatchingProps = {
  task: Task;
  answers: Record<string, Answer>;
  keys: boolean;
  readOnly?: boolean;
  feedback?: (question: Question) => ReactNode;
  change: (id: string, value: Answer) => void;
  edit?: (id: string) => void;
};

function selectedChoices(answer: Answer | undefined) {
  return Array.isArray(answer) ? answer : answer ? [answer] : [];
}

function allowsMultiple(task: Task) {
  return task.multipleMatches || task.questions.some(q => q.correct.length > 1);
}

export function MatchingPairs(props: MatchingProps) {
  return props.task.questions.length >= 8 ? (
    <MatchingBank {...props} />
  ) : (
    <ConnectedPairs {...props} />
  );
}

function MatchingBank({ task, answers, keys, change, edit, readOnly, feedback }: MatchingProps) {
  const [picked, setPicked] = useState("");
  // Choice UUIDs give each bank a stable shuffled order across edits and resizes.
  const choices = [...task.bank].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const multiple = allowsMultiple(task);
  const used = new Set(task.questions.flatMap(q => selectedChoices(answers[q.id])));
  function assign(question: string, choice: string) {
    if (
      keys || readOnly ||
      !choices.some((c) => c.id === choice) ||
      (!task.reuse && used.has(choice))
    )
      return;
    const previous = selectedChoices(answers[question]);
    if (multiple && previous.includes(choice)) return;
    change(question, multiple ? [...previous, choice] : choice);
    setPicked("");
  }
  return (
    <section className="long-match" aria-label="Matching">
      {!readOnly && !keys && <p>{multiple ? "Một ô có thể nhận nhiều thẻ." : "Kéo hoặc chọn một thẻ rồi chạm vào ô tương ứng."}</p>}
      <div className="meaning-bank">
        {choices.map((c) => (
          <button
            key={c.id}
            type="button"
            disabled={keys || readOnly || (!task.reuse && used.has(c.id))}
            draggable={!keys && !readOnly && (task.reuse || !used.has(c.id))}
            aria-pressed={!keys && picked === c.id}
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", c.id);
              setPicked(c.id);
            }}
            onClick={() => setPicked(picked === c.id ? "" : c.id)}
          >
            <InlineExerciseText value={c.text} />
          </button>
        ))}
      </div>
      <div className="meaning-slots">
        {task.questions.map((q, i) => {
          const selected = keys ? q.correct : selectedChoices(answers[q.id]);
          const selections = selected.flatMap(id => task.bank.find(c => c.id === id) ?? []);
          const choice = selections[0];
          return (
            <div data-question={q.id} key={q.id}>
              <strong>
                {q.number ?? i + 1}. <InlineExerciseText value={q.prompt} />
              </strong>
              {edit && (
                <button
                  type="button"
                  className="meaning-edit"
                  aria-label={"Sửa câu " + (i + 1)}
                  onClick={() => edit(q.id)}
                >
                  ✎
                </button>
              )}
              {(!multiple || (!keys && !readOnly)) && <button
                className="meaning-target"
                type="button"
                disabled={keys || readOnly}
                aria-label={q.prompt + " · " + (multiple ? "Thả thẻ" : choice?.text ?? "Thả thẻ")}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  assign(q.id, e.dataTransfer.getData("text/plain"));
                }}
                onClick={() => {
                  if (picked) assign(q.id, picked);
                  else if (!multiple && choice) change(q.id, "");
                }}
              >
                {multiple ? "Drop here" : choice?.text ?? (keys ? "Thiếu đáp án" : "Drop here")}
                {choice && !multiple && !keys && !readOnly && <span aria-hidden="true"> ×</span>}
              </button>}
              {multiple && selections.length > 0 && (
                <div className="meaning-linked">
                  {selections.map(option => keys || readOnly
                    ? <span key={option.id}><InlineExerciseText value={option.text} /></span>
                    : <button key={option.id} type="button" aria-label={"Bỏ " + option.text}
                        onClick={() => change(q.id, selected.filter(id => id !== option.id))}>
                        <InlineExerciseText value={option.text} /> ×
                      </button>)}
                </div>
              )}
              {feedback?.(q)}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ConnectedPairs({ task, answers, keys, change, edit, readOnly, feedback }: MatchingProps) {
  const [picked, setPicked] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<
    {
      id: string;
      color: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }[]
  >([]);
  const multiple = allowsMultiple(task);
  const pair = (q: string, id: string) => {
    if (keys || readOnly || !task.questions.some(item => item.id === q) || !task.bank.some(choice => choice.id === id)) return;
    const previous = selectedChoices(answers[q]);
    const removing = multiple && previous.includes(id);
    if (!removing && !task.reuse) {
      for (const item of task.questions) {
        const values = selectedChoices(answers[item.id]);
        if (item.id !== q && values.includes(id))
          change(item.id, multiple ? values.filter(value => value !== id) : "");
      }
    }
    change(q, multiple ? removing ? previous.filter(value => value !== id) : [...previous, id] : id);
    if (!multiple) setPicked("");
  };
  useLayoutEffect(() => {
    const area = root.current;
    if (!area) return;
    const measure = () => {
      const bounds = area.getBoundingClientRect();
      setLines(
        task.questions.flatMap((q, i) => {
          const ends = keys ? q.correct : selectedChoices(answers[q.id]);
          const a = area.querySelector('[data-from="' + q.id + '"]')?.getBoundingClientRect();
          if (!a) return [];
          return ends.flatMap(end => {
            const b = area.querySelector('[data-to="' + end + '"]')?.getBoundingClientRect();
            return b ? [{
              id: q.id + ":" + end,
              color: matchingColor(i),
              x1: a.right - bounds.left,
              y1: a.top + a.height / 2 - bounds.top,
              x2: b.left - bounds.left,
              y2: b.top + b.height / 2 - bounds.top,
            }] : [];
          });
        }),
      );
    };
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    area.querySelectorAll("button").forEach((el) => observer.observe(el));
    measure();
    return () => observer.disconnect();
  }, [task, answers, keys]);
  return (
    <div className="worksheet-match" ref={root}>
      <svg aria-hidden="true">
        {lines.map((l) => {
          const mid = (l.x1 + l.x2) / 2;
          const d = `M ${l.x1} ${l.y1} C ${mid} ${l.y1}, ${mid} ${l.y2}, ${l.x2} ${l.y2}`;
          return (
            <g key={l.id} fill="none">
              <path d={d} stroke="white" strokeWidth={6} />
              <path d={d} stroke={l.color} strokeWidth={2.5} />
            </g>
          );
        })}
      </svg>
      <div>
        <strong>Questions</strong>
        {task.questions.map((q, i) => {
          const targets = keys ? q.correct : selectedChoices(answers[q.id]);
          const labels = task.bank.filter(choice => targets.includes(choice.id)).map(choice => choice.text);
          return (
            <div key={q.id} data-question={q.id}>
              <button
                data-from={q.id}
                style={
                  {
                    "--pair": matchingColor(i),
                    borderColor:
                      targets.length || picked === q.id ? matchingColor(i) : undefined,
                  } as React.CSSProperties
                }
                type="button"
                draggable={!keys && !readOnly}
                disabled={readOnly}
                aria-pressed={picked === q.id}
                aria-label={q.prompt + (labels.length ? " · " + labels.join(", ") : "")}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", q.id);
                  setPicked(q.id);
                }}
                onClick={() => !keys && setPicked(q.id)}
              >
                {q.number ?? i + 1}. <InlineExerciseText value={q.prompt} />
              </button>
              {feedback?.(q)}
              {edit && (
                <button
                  type="button"
                  aria-label={"Sửa câu " + (i + 1)}
                  onClick={() => edit(q.id)}
                >
                  ✎
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div>
        <strong>Responses</strong>
        {task.bank.map((v, i) => {
          const idx = task.questions.findIndex(
            q => (keys ? q.correct : selectedChoices(answers[q.id])).includes(v.id),
          );
          return (
            <button
              type="button"
              key={v.id}
              data-to={v.id}
              disabled={readOnly}
              style={
                idx >= 0
                  ? ({
                      "--pair": matchingColor(idx),
                      borderColor: matchingColor(idx),
                    } as React.CSSProperties)
                  : undefined
              }
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pair(e.dataTransfer.getData("text/plain"), v.id);
              }}
              onClick={() => pair(picked, v.id)}
            >
              {String.fromCharCode(65 + i)}. <InlineExerciseText value={v.text} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
