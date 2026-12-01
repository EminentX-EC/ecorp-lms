export type ClassTab =
  "grades" | "roster" | "attendance" | "tests" | "assignments" | "care";
export function classTab(value: string | null | undefined): ClassTab {
  return value === "care" ||
    value === "roster" ||
    value === "attendance" ||
    value === "tests" ||
    value === "assignments"
    ? value
    : "grades";
}
