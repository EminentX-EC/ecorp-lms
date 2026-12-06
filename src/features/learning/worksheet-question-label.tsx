import type { ReactNode } from "react";
import "./worksheet-titles.css";

export function WorksheetQuestionLabel({
  number,
  children,
}: {
  number: number;
  children: ReactNode;
}) {
  return (
    <span
      className="worksheet-question-label worksheet-title"
      data-worksheet-title="question"
    >
      <span className="worksheet-question-number" aria-label={`Câu ${number}`}>
        {number}
      </span>
      <span className="worksheet-question-text">{children}</span>
    </span>
  );
}
