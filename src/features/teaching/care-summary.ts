type Entry = {
  studentId: string;
  name: string;
  id: string;
  classId: string;
  code: string;
  missing: number;
  absences: number;
  low: number;
};

export function groupCare(entries: Entry[]) {
  const people = new Map<string, Entry[]>();
  for (const e of entries) {
    if (!e.missing && e.absences < 2 && !e.low) continue;
    const rows = people.get(e.studentId) ?? [];
    rows.push(e);
    people.set(e.studentId, rows);
  }
  return Array.from(people, ([studentId, rows]) => {
    const missing = rows.reduce((n, e) => n + e.missing, 0);
    const low = rows.reduce((n, e) => n + e.low, 0);
    const absences = rows.reduce(
      (n, e) => n + (e.absences >= 2 ? e.absences : 0),
      0,
    );
    return { studentId, name: rows[0].name, rows, missing, low, absences };
  }).sort(
    (a, b) =>
      b.missing + b.absences + b.low - a.missing - a.absences - a.low ||
      a.name.localeCompare(b.name, "vi"),
  );
}
