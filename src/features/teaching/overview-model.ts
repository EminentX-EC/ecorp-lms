import { z } from "zod";
const count = z.number().int().nonnegative();
export const overviewSchema = z.object({
  students: z.object({
    enrolled: count,
    active: count,
    onHold: count,
    withdrawn: count,
    completed: count,
    attention: count,
  }),
  attendance: z.object({
    present: count,
    absent: count,
    frequentAbsentees: count,
  }),
  homework: z.object({
    total: count,
    submitted: count,
    completed: count,
    missing: count,
    notSubmitted: count,
    notPassed: count,
    pending: count,
    locked: count,
  }),
  care: z.object({
    visits: count,
    coveredActive: count,
    dissatisfied: count,
    authors: z.array(z.object({ name: z.string(), visits: count })),
  }),
  feedback: z.object({ teacher: count, ecorp: count, responses: count }),
  followUp: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      missing: count,
      absences: count,
      teacher_flags: count,
      ecorp_flags: count,
      care_flags: count,
      low: count.default(0),
      care_count: count,
      unhappy_count: count,
      last_care_date: z.string().nullable(),
    }),
  ),
});
export type ClassOverviewData = z.infer<typeof overviewSchema>;
export function percent(numerator: number, denominator: number): number | null {
  return denominator > 0
    ? Math.min(100, Math.max(0, Math.round((numerator / denominator) * 100)))
    : null;
}
export function routeProgress(
  sessions: { id: string; is_vlog?: boolean; starts_at?: string }[],
  windows: { session_id: string; cancelled: boolean; opened_at?: string; closes_at: string }[],
  now = Date.now(),
) {
  const teaching = sessions.filter((s) => !s.is_vlog),
    vlogs = sessions.length - teaching.length;
  const taught = teaching.filter((s) =>
    windows.some(
      (w) =>
        w.session_id === s.id &&
        !w.cancelled &&
        new Date(w.opened_at ?? w.closes_at).getTime() <= now,
    ),
  ).length;
  return {
    total: sessions.length,
    teaching: teaching.length,
    vlogs,
    taught,
    vlogsCompleted: sessions.filter(s => s.is_vlog && s.starts_at && Date.parse(s.starts_at) <= now).length,
  };
}
