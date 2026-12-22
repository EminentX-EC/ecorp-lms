// Word imports keep inline formatting in text fields without rendering arbitrary HTML.
const underlinePattern =
  /\[GẠCH CHÂN\s*:\s*([^\]\r\n]+)\]|<u>([^\r\n]*?)<\/u>|\[GẠCH CHÂN\]\s*([\p{L}\p{M}\p{N}]+)?/giu;

export function underlineSegments(value: string) {
  const segments: { text: string; underlined: boolean }[] = [];
  let cursor = 0;
  for (const match of value.matchAll(underlinePattern)) {
    if (match.index > cursor)
      segments.push({ text: value.slice(cursor, match.index), underlined: false });
    const text = match[1] ?? match[2] ?? match[3];
    if (text) segments.push({ text, underlined: true });
    cursor = match.index + match[0].length;
  }
  if (cursor < value.length)
    segments.push({ text: value.slice(cursor), underlined: false });
  return segments;
}

export function plainExerciseText(value: string) {
  return underlineSegments(value).map(({ text }) => text).join("");
}
