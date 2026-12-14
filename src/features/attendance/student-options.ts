import type { AttendanceOption } from "./model";

// Dashboard is scoped to one class. Profile keeps all choices, preferring that class.
export function attendanceChoices(
  options: AttendanceOption[],
  preferred: string,
  scope?: string,
) {
  const rows = scope
    ? options.filter((row) => row.class_id === scope)
    : options;
  const preferredRows = rows.filter(
    (row) => row.class_id === (scope || preferred),
  );
  const current = preferredRows.length ? preferredRows : rows;
  return {
    rows,
    selected:
      current.find((row) => row.is_open && !row.checked_at) ?? current[0],
  };
}
