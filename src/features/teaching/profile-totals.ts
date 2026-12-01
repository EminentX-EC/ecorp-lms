/** Lifetime totals within the teacher's own assigned classes, not branch-wide access. */
export function teachingTotals(
  classes: { id: string; ended: boolean }[],
  enrollments: { class_id: string; student_id: string }[],
) {
  const ids = new Set(classes.map((c) => c.id));
  return {
    classes: ids.size,
    current: classes.filter((c) => !c.ended).length,
    ended: classes.filter((c) => c.ended).length,
    students: new Set(
      enrollments.filter((e) => ids.has(e.class_id)).map((e) => e.student_id),
    ).size,
  };
}
