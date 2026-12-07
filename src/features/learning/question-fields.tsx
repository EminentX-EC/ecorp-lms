import { WorksheetQuestionLabel } from "./worksheet-question-label";
import type { PersistedQuestion } from "./lesson-one";
export function QuestionFields({
  questions,
  showPoints = true,
  answerKey,
}: {
  questions: PersistedQuestion[];
  showPoints?: boolean;
  answerKey?: ReadonlyMap<
    string,
    { response: string | null; variants: string[] }
  >;
}) {
  return (
    <>
      {questions.map((q) => (
        <fieldset key={q.id} className="question" disabled={Boolean(answerKey)}>
          <legend className="float-left w-full">
            <WorksheetQuestionLabel number={q.position}>
              {q.prompt}
            </WorksheetQuestionLabel>
          </legend>
          <div className="clear-both" />
          {showPoints && <span className="status">{q.max_points} điểm</span>}
          {q.kind === "quiz" && Array.isArray(q.options) ? (
            q.options.map((option, i) => (
              <label className="option" key={i}>
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  value={i}
                  defaultChecked={answerKey?.get(q.id)?.response === String(i)}
                  required={!answerKey}
                />
                <span>{String(option)}</span>
              </label>
            ))
          ) : (
            <textarea
              name={`q-${q.id}`}
              required={!answerKey}
              defaultValue={answerKey?.get(q.id)?.response ?? undefined}
              maxLength={10000}
              placeholder={
                answerKey ? "Chưa có đáp án mẫu" : "Viết câu trả lời của bạn…"
              }
            />
          )}
          {answerKey && answerKey.get(q.id)?.response == null && (
            <p className="status">Chưa có đáp án</p>
          )}
          {(answerKey?.get(q.id)?.variants.length ?? 0) > 1 && (
            <p className="status">
              Cũng chấp nhận{" "}
              {answerKey?.get(q.id)?.variants.slice(1).join(" / ")}
            </p>
          )}
        </fieldset>
      ))}
    </>
  );
}
