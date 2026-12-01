export type LearningStatus = {
  enrollmentId: string;
  assignmentId: string;
  status: string;
};
// Compare integer counts without rounding: homework >35%, attendance >=35%.
export function classAttention(
  activeIds: string[],
  outcomes: LearningStatus[],
  absences: Record<string, number> | null = null,
) {
  const active = new Set(activeIds);
  const byAssignment = new Map<string, Set<string>>();
  for (const item of outcomes) {
    if (!active.has(item.enrollmentId) || item.status !== "not_completed")
      continue;
    const failed = byAssignment.get(item.assignmentId) ?? new Set<string>();
    failed.add(item.enrollmentId);
    byAssignment.set(item.assignmentId, failed);
  }
  const failedIds = new Set(
    [...byAssignment.values()].flatMap((ids) => [...ids]),
  );
  const homework = active.size > 0 && failedIds.size * 100 > active.size * 35;
  const assignments = homework ? [...byAssignment.keys()] : [];
  const absentIds = absences
    ? activeIds.filter((id) => (absences[id] ?? 0) >= 2)
    : [];
  const attendance =
    active.size > 0 &&
    absences !== null &&
    absentIds.length * 100 >= active.size * 35;
  return {
    flagged: assignments.length > 0 || attendance,
    assignments,
    absentIds,
    attendance,
  };
}
export function pageItems<T>(items: T[], page: number, size = 3) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(pages, Math.max(1, Math.floor(page) || 1));
  return {
    items: items.slice((current - 1) * size, current * size),
    page: current,
    pages,
  };
}

export function classIssueLabel(homework: number, absences: number) {
  if (homework && absences) return "Nhiều bạn nghỉ và chưa làm bài tập";
  if (absences) return `${absences} bạn nghỉ nhiều`;
  if (homework) return `${homework} bạn bài tập chưa đạt yêu cầu`;
  return "Lớp bình thường";
}
