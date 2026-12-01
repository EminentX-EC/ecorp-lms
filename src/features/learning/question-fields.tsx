import type { PersistedQuestion } from "./lesson-one";
export function QuestionFields({
  questions,
  showPoints = true,
}: {
  questions: PersistedQuestion[];
  showPoints?: boolean;
}) {
  return (
    <>
      {questions.map((q) => (
        <fieldset key={q.id} className="question">
          <div className="question-meta">
            <span className="eyebrow">
              CÂU {q.position} · {q.kind === "quiz" ? "TRẮC NGHIỆM" : "TỰ LUẬN"}
            </span>
            {showPoints && <span className="status">{q.max_points} điểm</span>}
          </div>
          <legend className="float-left w-full">{q.prompt}</legend>
          <div className="clear-both" />
          {q.kind === "quiz" && Array.isArray(q.options) ? (
            q.options.map((option, i) => (
              <label className="option" key={i}>
                <input type="radio" name={`q-${q.id}`} value={i} required />
                <span>{String(option)}</span>
              </label>
            ))
          ) : (
            <textarea
              name={`q-${q.id}`}
              required
              maxLength={10000}
              placeholder="Viết câu trả lời của bạn…"
            />
          )}
        </fieldset>
      ))}
    </>
  );
}
