import { matchingColor } from "../../learning/matching-colors";
import { useLayoutEffect, useRef, useState } from "react";
import type { Task, Answer } from "./model";

export function MatchingPairs({
  task,
  answers,
  keys,
  change,
  edit,
}: {
  task: Task;
  answers: Record<string, Answer>;
  keys: boolean;
  change: (id: string, value: string) => void;
  edit?: (id: string) => void;
}) {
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
  const pair = (q: string, id: string) => {
    if (keys || !task.questions.some((item) => item.id === q)) return;
    if (!task.reuse)
      for (const item of task.questions)
        if (item.id !== q && answers[item.id] === id) change(item.id, "");
    change(q, id);
    setPicked("");
  };
  useLayoutEffect(() => {
    const area = root.current;
    if (!area) return;
    const measure = () => {
      const bounds = area.getBoundingClientRect();
      setLines(
        task.questions.flatMap((q, i) => {
          const end = keys ? q.correct[0] : answers[q.id];
          const a = area
            .querySelector('[data-from="' + q.id + '"]')
            ?.getBoundingClientRect();
          const b = area
            .querySelector('[data-to="' + end + '"]')
            ?.getBoundingClientRect();
          return a && b
            ? [
                {
                  id: q.id,
                  color: matchingColor(i),
                  x1: a.right - bounds.left,
                  y1: a.top + a.height / 2 - bounds.top,
                  x2: b.left - bounds.left,
                  y2: b.top + b.height / 2 - bounds.top,
                },
              ]
            : [];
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
          const target = task.bank.find(
            (v) => v.id === (keys ? q.correct[0] : answers[q.id]),
          );
          return (
            <div key={q.id} data-question={q.id}>
              <button
                data-from={q.id}
                style={
                  {
                    "--pair": matchingColor(i),
                    borderColor:
                      target || picked === q.id ? matchingColor(i) : undefined,
                  } as React.CSSProperties
                }
                type="button"
                draggable={!keys}
                aria-pressed={picked === q.id}
                aria-label={q.prompt + (target ? " · " + target.text : "")}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", q.id);
                  setPicked(q.id);
                }}
                onClick={() => !keys && setPicked(q.id)}
              >
                {q.number ?? i + 1}. {q.prompt}
              </button>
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
            (q) => (keys ? q.correct[0] : answers[q.id]) === v.id,
          );
          return (
            <button
              type="button"
              key={v.id}
              data-to={v.id}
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
              {String.fromCharCode(65 + i)}. {v.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}
