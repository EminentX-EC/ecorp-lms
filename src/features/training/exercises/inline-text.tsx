import { Fragment } from "react";
import { underlineSegments } from "./underline";

export function InlineExerciseText({ value }: { value: string }) {
  return (
    <span>
      {underlineSegments(value).map(({ text, underlined }, index) =>
        underlined ? <u key={index}>{text}</u> : <Fragment key={index}>{text}</Fragment>,
      )}
    </span>
  );
}
