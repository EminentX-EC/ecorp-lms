export type ClassTab =
  "grades" | "roster" | "attendance" | "tests" | "assignments";
export function classTab(value: string | null | undefined): ClassTab {
  return value === "roster" ||
    value === "attendance" ||
    value === "tests" ||
    value === "assignments"
    ? value
    : "grades";
}
