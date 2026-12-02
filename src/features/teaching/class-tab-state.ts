export type ClassTab =
  "overview" | "grades" | "roster" | "attendance" | "assignments" | "care";
export function classTab(value: string | null | undefined): ClassTab {
  if (value === "tests") return "grades"; // Legacy Test bookmarks now open the gradebook.
  return value === "overview" || value === "grades" || value === "care" ||
    value === "roster" ||
    value === "attendance" ||
    value === "assignments"
    ? value
    : "overview";
}
