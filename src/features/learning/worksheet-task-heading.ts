export function worksheetTaskHeading(title: string, index: number) {
  const label = title.trim().replace(/^task\s+\d+\b\s*(?:[-–—:·]\s*)?/i, "");
  return label ? `Task ${index + 1} · ${label}` : `Task ${index + 1}`;
}
