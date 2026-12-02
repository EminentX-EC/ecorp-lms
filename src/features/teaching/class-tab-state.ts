export type ClassTab =
  "overview" | "grades" | "roster" | "attendance" | "tests" | "assignments" | "care";
export function classTab(value: string | null | undefined): ClassTab {
  return value === "overview" || value === "grades" || value === "care" ||
    value === "roster" ||
    value === "attendance" ||
    value === "tests" ||
    value === "assignments"
    ? value
    : "overview";
}
