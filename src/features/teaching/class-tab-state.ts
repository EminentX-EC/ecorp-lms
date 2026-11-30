export type ClassTab = "grades" | "roster" | "assignments";
export function classTab(value: string | null | undefined): ClassTab {
  return value === "roster" || value === "assignments" ? value : "grades";
}
