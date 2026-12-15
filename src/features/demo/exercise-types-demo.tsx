"use client";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  extraReading,
  lessonTwoViews,
  ListeningSource,
  readingPairs,
  ReadingSource,
  readingResponses,
  statements,
  vocabulary,
  writingSections,
} from "./lesson-two-exercises";
import { PartNavigator } from "./part-navigator";
import "./exercise-types-demo.css";
import { WorksheetQuestionLabel } from "@/features/learning/worksheet-question-label";

type ChoiceLayout = "short" | "long";
type Answer = string | string[];
type Answers = Record<string, Answer>;
const colorPalette = [
  "#7c3aed",
  "#007d85",
  "#b45309",
  "#be185d",
  "#245dc1",
  "#397323",
];
function randomColors() {
  const p = [...colorPalette];
  for (let i = p.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p.slice(0, readingPairs.length);
}
function validAnswer(v: unknown): v is Answer {
  return (
    typeof v === "string" ||
    (Array.isArray(v) && v.every((x) => typeof x === "string"))
  );
}
function complete(v: Answer | undefined) {
  return Array.isArray(v) ? v.length > 0 : !!v?.trim();
}

function MatchingBoard({
  answers,
  onChange,
  colors,
  pairs: items,
  responses: choices,
  firstNumber,
}: {
  answers: Answers;
  onChange: (v: Answers) => void;
  colors: string[];
  pairs: typeof readingPairs;
  responses: typeof readingResponses;
  firstNumber: number;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<
    { id: string; path: string; color: string }[]
  >([]);
  const [size, setSize] = useState({ w: 1, h: 1 });
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const base = el.getBoundingClientRect();
        setSize({ w: base.width, h: base.height });
        setLines(
          items.flatMap((p, i) => {
            const a = el.querySelector<HTMLElement>(`[data-left="${p.id}"]`),
              b = el.querySelector<HTMLElement>(
                `[data-right="${answers[p.id]}"]`,
              );
            if (!a || !b) return [];
            const l = a.getBoundingClientRect(),
              r = b.getBoundingClientRect();
            const x1 = l.right - base.left,
              y1 = l.top + l.height / 2 - base.top,
              x2 = r.left - base.left,
              y2 = r.top + r.height / 2 - base.top;
            const mid = (x1 + x2) / 2;
            return [
              {
                id: p.id,
                path: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`,
                color: colors[i],
              },
            ];
          }),
        );
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.querySelectorAll("button").forEach((b) => observer.observe(b));
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(frame);
    };
  }, [answers, colors]);
  function connect(letter: string) {
    if (!selected) return;
    const next = { ...answers };
    items.forEach((p) => {
      if (next[p.id] === letter) delete next[p.id];
    });
    next[selected] = letter;
    onChange(next);
    setSelected(null);
  }
  function style(i: number, active: boolean): CSSProperties {
    return {
      "--pair-color": colors[i],
      borderColor: active ? colors[i] : undefined,
      background: active ? `${colors[i]}12` : undefined,
    } as CSSProperties;
  }
  return (
    <div className="ed-match-area">
      <div className="ed-match-board" ref={board}>
        <svg
          className="ed-match-lines"
          width="100%"
          height="100%"
          viewBox={`0 0 ${size.w} ${size.h}`}
          aria-hidden="true"
        >
          {lines.map((l) => (
            <g key={l.id}>
              <path d={l.path} fill="none" stroke="white" strokeWidth="7" />
              <path
                d={l.path}
                fill="none"
                stroke={l.color}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ))}
        </svg>
        <div className="ed-match-column">
          <span className="ed-column-label">QUESTIONS</span>
          {items.map((p, i) => (
            <button
              key={p.id}
              data-left={p.id}
              data-quiz-id={p.id}
              className={`ed-match-item ed-quiz-option ed-match-left ${selected === p.id ? "selecting" : ""}`}
              style={style(i, !!answers[p.id] || selected === p.id)}
              aria-pressed={selected === p.id}
              aria-label={[
                p.text,
                answers[p.id] ? "matched with response " + answers[p.id] : "",
              ]
                .filter(Boolean)
                .join(", ")}
              onClick={() => setSelected(selected === p.id ? null : p.id)}
            >
              <span className="ed-pair-number worksheet-title" data-worksheet-title="question">{i + firstNumber}.</span>
              <span className="worksheet-title" data-worksheet-title="question">{p.text}</span>
              <i className="ed-port" />
            </button>
          ))}
        </div>
        <div className="ed-match-column">
          <span className="ed-column-label">RESPONSES</span>
          {choices.map((r) => {
            const index = items.findIndex((p) => answers[p.id] === r.id);
            return (
              <button
                key={r.id}
                data-right={r.id}
                className="ed-match-item ed-quiz-option ed-match-right"
                style={style(index >= 0 ? index : 0, index >= 0)}
                onClick={() => connect(r.id)}
                disabled={!selected}
                aria-label={`Response ${r.id}: ${r.text}${index >= 0 ? `, matched with question ${index + firstNumber}` : ""}`}
              >
                <i className="ed-port" />
                <span className="ed-pair-number">{r.id}.</span>
                <span>{r.text}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ed-match-status">
        <span role="status">
          {selected
            ? `Connecting question ${items.findIndex((p) => p.id === selected) + firstNumber} — choose a response on the right`
            : "Select a question to create or change a match."}
        </span>
        <button
          onClick={() => {
            const next = { ...answers };
            items.forEach((p) => delete next[p.id]);
            onChange(next);
            setSelected(null);
          }}
        >
          <RotateCcw size={14} />
          Reset matches
        </button>
      </div>
      <p className="ed-neutral-note">
        Colours identify your matches, not correct or incorrect answers.
      </p>
    </div>
  );
}

export type PersistedExerciseMode = {
  preview?: boolean;
  answerKey?: boolean;
  previewResult?: ReactNode;
  storageKey: string;
  initialAnswers: Answers;
  submitted: boolean;
  onSubmit: (answers: Answers) => Promise<string | undefined>;
};
export function ExerciseTypesDemo({
  lesson = 1,
  lessonTitle,
  live,
}: {
  lesson?: 1 | 2;
  lessonTitle: string;
  live?: PersistedExerciseMode;
}) {
  const instanceId = useId();
  const [readingToolbar, setReadingToolbar] = useState<HTMLDivElement | null>(
    null,
  );
  const [largeText, setLargeText] = useState(false);
  const [exerciseWidth, setExerciseWidth] = useState(50);
  const exercisePanelId = instanceId + "-source";
  const exerciseTitleId = instanceId + "-exercise";
  const submitTitleId = instanceId + "-submit";
  const exercises = lessonTwoViews;
  const quizIds = exercises.flatMap((e) => [...e.quizzes]);
  const storageKey =
    live?.storageKey ??
    (lesson === 2
      ? "ecorp-lesson-two-draft-v1"
      : "ecorp-lesson-one-standard-draft-v1");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const [submissionError, setSubmissionError] = useState("");
  const [index, setIndex] = useState(0),
    [answers, setAnswers] = useState<Answers>(live?.initialAnswers ?? {}),
    [colors, setColors] = useState<string[]>(
      colorPalette.slice(0, readingPairs.length),
    ),
    [ready, setReady] = useState(false),
    [saved, setSaved] = useState(false),
    [confirm, setConfirm] = useState(false),
    [submitted, setSubmitted] = useState(live?.submitted ?? false),
    [reviewing, setReviewing] = useState(live?.submitted ?? false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const cancelRef = useRef<HTMLButtonElement>(null),
    submitRef = useRef<HTMLButtonElement>(null);
  const partView = exercises[index];
  const exercise = partView;
  const sourceKey = partView.partId;
  const heading = partView.partTitle;
  const scoredGroups = exercises.flatMap((part) => part.questionGroups);
  const total = scoredGroups.length;
  const done = scoredGroups.filter((group) =>
    group.every((id) => complete(answers[id])),
  ).length;
  const missing = total - done;
  const [jump, setJump] = useState<{ target?: string } | null>(null);

  useEffect(() => {
    const source = workspaceRef.current?.querySelector(".ed-source");
    if (source) source.scrollTop = 0;
  }, [sourceKey]);

  useEffect(() => {
    const answersPanel = workspaceRef.current?.querySelector(".ed-answers");
    if (answersPanel) answersPanel.scrollTop = 0;
  }, [index]);

  useEffect(() => {
    const panel =
      workspaceRef.current?.querySelector<HTMLElement>(".ed-answers");
    if (!panel || !jump) return;
    const target = jump.target
      ? panel.querySelector<HTMLElement>(
          '[data-quiz-id="' + CSS.escape(jump.target) + '"]',
        )
      : panel;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", inline: "nearest" });
    setJump(null);
  }, [index, jump]);
  useEffect(() => {
    if(live?.preview){setReady(true);return;}
    let nextColors = randomColors();
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (value && typeof value === "object") {
        if (!live) setSubmitted(value.submitted === true);
        if (
          !live?.submitted &&
          value.answers &&
          typeof value.answers === "object"
        )
          setAnswers(
            Object.fromEntries(
              Object.entries(value.answers).filter(
                ([k, v]) =>
                  (quizIds.includes(k) || k === "essay") && validAnswer(v),
              ),
            ) as Answers,
          );
        if (
          Array.isArray(value.colors) &&
          [3, readingPairs.length].includes(value.colors.length) &&
          new Set(value.colors).size === value.colors.length &&
          value.colors.every(
            (v: unknown) => typeof v === "string" && colorPalette.includes(v),
          )
        )
          nextColors = [
            ...value.colors,
            ...nextColors.filter((c) => !value.colors.includes(c)),
          ].slice(0, readingPairs.length);
      }
    } catch {}
    setColors(nextColors);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || live?.preview) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ answers, colors, submitted, done, total }),
      );
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [ready, answers, colors, submitted, done, total]);
  useEffect(() => {
    if (confirm) cancelRef.current?.focus();
  }, [confirm]);
  function move(n: number) {
    setIndex(n);
    setJump(null);
  }
  function update(id: string, value: Answer) {
    if (!submitted && !sending) setAnswers((a) => ({ ...a, [id]: value }));
  }
  function goToMissing() {
    const next = exercises.findIndex((view) =>
      view.quizzes.some((id) => !complete(answers[id])),
    );
    if (next < 0) return;
    setConfirm(false);
    move(next);
    setJump({
      target: exercises[next].quizzes.find((id) => !complete(answers[id])),
    });
  }

  function resizeExercise(nextWidth: number) {
    setExerciseWidth(Math.round(Math.min(70, Math.max(30, nextWidth))));
  }

  function resizeFromPointer(clientX: number) {
    const bounds = workspaceRef.current?.getBoundingClientRect();
    if (bounds?.width)
      resizeExercise(((clientX - bounds.left) / bounds.width) * 100);
  }

  function gap(id: string, n: number) {
    return (
      <label className="ed-gap-wrap" data-quiz-id={id} tabIndex={-1}>
        <span className="worksheet-title" data-worksheet-title="question">{n}</span>
        <input
          aria-label={"Question " + n}
          value={typeof answers[id] === "string" ? answers[id] : ""}
          onChange={(e) => update(id, e.target.value)}
          autoComplete="off"
          placeholder="…"
        />
      </label>
    );
  }
  function choice(
    id: string,
    n: number,
    prompt: ReactNode,
    options: readonly string[],
    {
      multiple: multi = false,
      layout = "long",
    }: { multiple?: boolean; layout?: ChoiceLayout } = {},
  ) {
    return (
      <fieldset
        key={id}
        data-quiz-id={id}
        tabIndex={-1}
        className={
          "ed-quiz ed-choice-" +
          layout +
          (prompt ? "" : " ed-quiz--number-only")
        }
      >
        <legend className="ed-quiz-heading">
          <WorksheetQuestionLabel number={n}>{prompt}</WorksheetQuestionLabel>
        </legend>
        <div className="ed-choice-options">
          {options.map((text, i) => {
            const checked = multi
              ? Array.isArray(answers[id]) && answers[id].includes(text)
              : answers[id] === text;
            return (
              <label
                className={`ed-choice-item ed-quiz-option ${checked ? "chosen" : ""}`}
                key={text}
              >
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={instanceId + "-" + id}
                  checked={checked}
                  onClick={() => {
                    if (!multi && checked) update(id, "");
                  }}
                  onChange={() => {
                    if (!multi) update(id, text);
                    else {
                      const previous = Array.isArray(answers[id])
                        ? answers[id]
                        : [];
                      update(
                        id,
                        checked
                          ? previous.filter((v) => v !== text)
                          : [...previous, text],
                      );
                    }
                  }}
                />
                <span className="ed-choice-letter">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="ed-option-text">{text}</span>
                {checked && <Check size={15} />}
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }
  function readingStatement(n: number) {
    return choice(
      "read" + n,
      n,
      statements[n - 10],
      ["Yes", "No", "Not Given"],
      { layout: "short" },
    );
  }

  function writingBox(
    id: string,
    title: string,
    guide?: { text: string; underlined: boolean }[],
    responseLabel?: string,
  ) {
    const value = typeof answers[id] === "string" ? answers[id] : "";
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    return (
      <label
        className="ed-writing-entry"
        key={id}
        data-quiz-id={id}
        tabIndex={-1}
      >
        <strong className="ed-quiz-prompt worksheet-title" data-worksheet-title="question">{title}</strong>
        {guide && (
          <span className="ed-quiz-help ed-writing-guide" lang="vi">
            {guide.map(({ text, underlined }, index) => (
              <span className="ed-writing-guide-line" key={index}>
                {underlined ? <u>{text}</u> : text}
              </span>
            ))}
          </span>
        )}
        {responseLabel && (
          <span lang="vi" className="ed-writing-response-label">
            {responseLabel}
          </span>
        )}
        <textarea
          rows={4}
          value={value}
          onChange={(event) => update(id, event.target.value)}
        />
        <small>
          {words} {words === 1 ? "word" : "words"}
        </small>
      </label>
    );
  }

  useEffect(() => {
    if (live?.submitted) {
      setSubmitted(true);
      setAnswers(live.initialAnswers);
    }
  }, [live?.submitted]);
  async function submit() {
    if (missing > 0 || submitted || sendingRef.current) return;
    if (!live) {
      setConfirm(false);
      setSubmitted(true);
      return;
    }
    sendingRef.current = true;
    setSending(true);
    setSubmissionError("");
    try {
      const error = await live.onSubmit(answers);
      if (error) {
        setSubmissionError(error);
        return;
      }
      setConfirm(false);
      setSubmitted(true);
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    } catch {
      setSubmissionError(live?.preview ? "Chưa thể kiểm tra bài. Vui lòng thử lại." : "Chưa thể nộp bài. Vui lòng thử lại.");
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }
  function close() {
    if (sending) return;
    setConfirm(false);
    submitRef.current?.focus();
  }

  return (
    <div className="exercise-types-demo">
      {submitted && !reviewing ? (
        <section className="lp-result">
          <CheckCircle2 size={46} />
          <h2>{live?.preview ? "Kết quả làm thử" : live ? "Đã nộp bài" : "Practice submitted"}</h2>
          <p>
            Answered {done}/{total} questions.{" "}
            {live?.preview ? "Kết quả làm thử không được lưu vào lớp." : live
              ? "Bài nộp đã được lưu vào lớp của bạn. Xem trạng thái chấm và điểm ở phía trên."
              : "No real submission or grade has been recorded."}
          </p>
          {live?.previewResult}
          {live?.preview && <Button variant="outline" onClick={()=>{setSubmitted(false);setReviewing(false);setIndex(0);}}>Try again</Button>}
          <Button
            onClick={() => {
              setReviewing(true);
              setIndex(0);
            }}
          >
            Review answers
            <ArrowLeft size={15} />
          </Button>
        </section>
      ) : (
        <>
          <section
            className="lp-workspace ed-workspace"
            aria-labelledby={exerciseTitleId}
          >
            <header className="ed-header">
              <div className="ed-header-title">
                <h2 id={exerciseTitleId} title={heading} className="worksheet-title" data-worksheet-title="part">
                  {heading}
                </h2>
                {partView.source === "reading" && (
                  <button
                    type="button"
                    className="ed-reading-size"
                    aria-label="Larger passage text"
                    title="Larger passage text"
                    aria-controls={exercisePanelId}
                    aria-pressed={largeText}
                    onClick={() => setLargeText(!largeText)}
                  >
                    {largeText ? "A−" : "A+"}
                  </button>
                )}
                <div
                  className="ed-reading-toolbar-slot"
                  ref={setReadingToolbar}
                />
              </div>
              <PartNavigator
                lessonTitle={lessonTitle}
                currentIndex={index}
                showMissing={missing > 0}
                isAnswered={(id) => complete(answers[id])}
                onNavigate={(next, target) => {
                  move(next);
                  setJump({ target });
                }}
              />
              {!live && <span className="ed-total"><b>{done}</b>/{total} answered</span>}
            </header>
            <div
              className="ed-body"
              ref={workspaceRef}
              style={
                { "--ed-exercise-width": exerciseWidth + "%" } as CSSProperties
              }
            >
              <aside
                id={exercisePanelId}
                className="ed-source"
                data-large-text={largeText}
                tabIndex={0}
                aria-label="Part source"
              >
                {partView.source === "writing" && (
                  <p className="ed-instruction">{exercise.question}</p>
                )}
                {partView.source === "reading" && (
                  <ReadingSource
                    lesson={lesson}
                    toolbarHost={readingToolbar}
                    draftKey={live?.preview ? null : live ? storageKey + "-reading" : undefined}
                  />
                )}
                {partView.source === "listening" && <ListeningSource />}
                {partView.source === "writing" && (
                  <img
                    className="ed-writing-chart"
                    decoding="async"
                    src="/images/lesson-two-food-chart.png"
                    alt="Line graph of annual fast-food consumption by Australian teenagers, 1975 to 2000, with separate series for hamburgers, pizza, and fish and chips."
                  />
                )}
              </aside>
              <div
                className="ed-column-resizer"
                role="separator"
                tabIndex={0}
                aria-label="Resize Exercise and Quiz columns"
                aria-orientation="vertical"
                aria-controls={exercisePanelId}
                aria-valuemin={30}
                aria-valuemax={70}
                aria-valuenow={exerciseWidth}
                aria-valuetext={
                  exerciseWidth +
                  "% Exercise, " +
                  (100 - exerciseWidth) +
                  "% Quiz"
                }
                title="Drag to resize. Double-click to reset."
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.preventDefault();
                  event.currentTarget.focus({ preventScroll: true });
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId))
                    resizeFromPointer(event.clientX);
                }}
                onDoubleClick={() => resizeExercise(50)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowLeft")
                    resizeExercise(exerciseWidth - 2);
                  else if (event.key === "ArrowRight")
                    resizeExercise(exerciseWidth + 2);
                  else if (event.key === "Home") resizeExercise(30);
                  else if (event.key === "End") resizeExercise(70);
                  else if (event.key === "Enter") resizeExercise(50);
                  else return;
                  event.preventDefault();
                }}
              />
              <div
                className="ed-answers"
                tabIndex={0}
                role="region"
                aria-label="Questions and answers"
              >
                <fieldset
                  disabled={submitted || sending}
                  className="ed-answer-fields"
                >
                  <div className="ed-question-intro">
                    <h3 className="worksheet-title" data-worksheet-title="task">{partView.taskTitle}</h3>
                    {partView.source !== "writing" && <p>{partView.question}</p>}
                    {live?.answerKey && partView.source === "writing" && !partView.quizzes.some((id) => complete(answers[id])) && (
                      <p>Chưa có bài mẫu Writing.</p>
                    )}
                  </div>
                  {exercise.id === "vocab" &&
                    vocabulary.map(([before, word, after, options], i) =>
                      choice(
                        "read" + (i + 1),
                        i + 1,
                        <span>
                          {before}
                          <u>{word}</u>
                          {after}
                        </span>,
                        options,
                        { layout: i === 2 ? "long" : "short" },
                      ),
                    )}
                  {exercise.id === "reading-match" && (
                    <MatchingBoard
                      answers={answers}
                      onChange={(next) => {
                        if (!submitted && !sending) setAnswers(next);
                      }}
                      colors={colors}
                      pairs={readingPairs}
                      responses={readingResponses}
                      firstNumber={6}
                    />
                  )}
                  {exercise.id === "reading-statements" &&
                    [10, 11, 12, 13, 14, 15].map(readingStatement)}
                  {exercise.id === "reading-more" && (
                    <>
                      {readingStatement(16)}
                      {extraReading.map(({ prompt, options }, i) =>
                        choice("read" + (i + 17), i + 17, prompt, options),
                      )}
                    </>
                  )}
                  {exercise.id === "listening-tour" && (
                    <table className="ed-quiz-table ed-form-table ed-listening-table">
                      <caption className="sr-only">
                        Tour information
                      </caption>
                      <tbody>
                        <tr>
                          <th scope="row">Destination</th>
                          <td>Sydney</td>
                        </tr>
                        <tr>
                          <th scope="row">Tour type</th>
                          <td>{gap("listen1", 1)}</td>
                        </tr>
                        <tr>
                          <th scope="row">Tourist attractions</th>
                          <td>
                            The Harbour Bridge
                            <br />
                            The Opera House
                            <br />
                            The Queen Victoria {gap("listen2", 2)}
                          </td>
                        </tr>
                        <tr>
                          <th scope="row">Timetable</th>
                          <td>From 7 am to {gap("listen3", 3)} pm</td>
                        </tr>
                        <tr>
                          <th scope="row">Closest stop</th>
                          <td>
                            {gap("listen4", 4)} metres out from here, at the
                            front of the {gap("listen5", 5)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  )}
                  {exercise.id === "listening-tickets" && (
                    <table className="ed-quiz-table ed-form-table ed-listening-table ed-tickets">
                      <caption className="sr-only">Ticket types</caption>
                      <tbody>
                        <tr>
                          <th scope="row">minimal</th>
                          <td>{gap("listen6", 6)} $</td>
                          <td>Valid during {gap("listen7", 7)} hours</td>
                        </tr>
                        <tr>
                          <th scope="row">{gap("listen8", 8)}</th>
                          <td>$30</td>
                          <td>Lasts all day</td>
                        </tr>
                        <tr>
                          <th scope="row">premium</th>
                          <td>{gap("listen9", 9)} $</td>
                          <td>
                            Lasts all day
                            <br />
                            Free drinks and snacks
                            <br />
                            {gap("listen10", 10)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  )}

                  {exercise.id === "writing-guided" && (
                    <>
                      {writingSections.map(
                        ({ id, title, guide, responseLabel }) =>
                          writingBox(id, title, guide, responseLabel),
                      )}
                      {typeof answers.essay === "string" &&
                        answers.essay.trim() && (
                          <details className="ed-writing-previous-draft">
                            <summary>Previous draft</summary>
                            <p>{answers.essay}</p>
                          </details>
                        )}
                    </>
                  )}
                </fieldset>
              </div>
            </div>
            <footer className="ed-footer">
              <button className="lms-exercise-navigation" disabled={index === 0} onClick={() => move(index - 1)}>
                <ArrowLeft size={15} />
                Previous
              </button>
              <span role="status">
                <Save size={14} />
                {live?.answerKey ? "Key Answers" : submitted
                  ? (live?.preview ? "Preview · Read only" : "Submitted · Read only")
                  : live?.preview ? "Teacher preview" : saved
                    ? "Draft saved on this device"
                    : "Draft could not be saved"}
                {live && !live.answerKey && <small className="ed-completion-summary"> · Đã trả lời {done} câu</small>}
              </span>
              {index < exercises.length - 1 ? (
                <Button className="lms-exercise-navigation" onClick={() => move(index + 1)}>
                  Next
                  <ArrowRight size={15} />
                </Button>
              ) : !live?.answerKey && (
                <Button
                  onClick={() =>
                    submitted ? setReviewing(false) : setConfirm(true)
                  }
                >
                  {submitted ? "Back to result" : live?.preview ? "Review & check" : "Review & submit"}
                  <Check size={15} />
                </Button>
              )}
            </footer>
          </section>
          {!live?.answerKey && <div className="lp-bottom-summary">
            <span>
              <ShieldCheck size={15} />
              With ECORP, be your better version.
            </span>
            <button
              className="lp-submit-all"
              ref={submitRef}
              onClick={() =>
                submitted ? setReviewing(false) : setConfirm(true)
              }
            >
              <Send size={15} />
              {submitted ? "Back to result" : live?.preview ? "Check answers" : "Submit assignment"}
            </button>
          </div>}
        </>
      )}
      {confirm && (
        <div
          className="lp-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section
            className="lp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={submitTitleId}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              if (e.key === "Tab") {
                const b =
                  e.currentTarget.querySelectorAll<HTMLButtonElement>("button");
                if (e.shiftKey && document.activeElement === b[0]) {
                  e.preventDefault();
                  b[b.length - 1].focus();
                } else if (
                  !e.shiftKey &&
                  document.activeElement === b[b.length - 1]
                ) {
                  e.preventDefault();
                  b[0].focus();
                }
              }
            }}
          >
            <button
              className="lp-close"
              aria-label="Close confirmation"
              onClick={close}
            >
              <X size={20} />
            </button>
            <h2 id={submitTitleId}>{live?.preview?"Review before checking":"Review before submitting"}</h2>
            <p>
              Answered {done}/{total} questions.
            </p>
            {missing > 0 && (
              <div className="lp-unanswered" role="alert">
                {missing} unanswered questions. Complete every question before
                submitting.
              </div>
            )}
            <p className="lp-modal-disclaimer">
              {live?.preview ? "Chỉ kiểm tra câu trả lời; không lưu bài nộp hay điểm vào lớp." : live
                ? "Bài sẽ được lưu vào lớp của bạn. Chỉ nộp một lần; Listening và Writing chờ giáo viên chấm."
                : "This is a UI demo. No official grading rules are applied and no Lesson score is updated."}
            </p>
            {submissionError && (
              <p className="notice error" role="alert">
                {submissionError}
              </p>
            )}
            <div className="lp-modal-actions">
              <Button variant="outline" ref={cancelRef} onClick={close}>
                Keep working
              </Button>
              {missing > 0 ? (
                <Button onClick={goToMissing}>
                  Go to first unanswered question
                </Button>
              ) : (
                <Button disabled={sending} onClick={submit}>
                  {sending
                    ? (live?.preview ? "Đang kiểm tra…" : "Đang nộp…")
                    : live?.preview ? "Check answers" : live
                      ? "Nộp bài tập"
                      : "Submit practice"}
                  <Send size={15} />
                </Button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
