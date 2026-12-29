// Only normalize the numbered label at the start of a task, never the question text.
export function normalizeTaskTitle(title: string, count?: number) {
  const range = title.match(/(\d+)\s*(?:[-–—→]>?|to)\s*(\d+)/i);
  const plural = count ? count > 1 : !!range && range[1] !== range[2];
  return title.replace(
    /^(\s*(?:(?:task|exercise|activity|practice|ex\.?|bài(?: tập| luyện tập)?)\s*\d+\s*(?:[-–—:·.)]\s*)?)?)(?:questions?|quesions?)\s*(?=\d)/iu,
    plural ? "$1Questions " : "$1Question ",
  );
}

export function worksheetTaskHeading(title: string, index: number, count?: number) {
  const label = normalizeTaskTitle(title, count).trim().replace(/^task\s+\d+\b\s*(?:[-–—:·.]\s*)?/i, "");
  return label ? `Task ${index + 1} · ${label}` : `Task ${index + 1}`;
}
