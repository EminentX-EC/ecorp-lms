import { z } from "zod";
const count = z.number().int().nonnegative();
export const classSchema = z.object({
  id: z.string(),
  code: z.string(),
  ended: z.boolean(),
  enrolled: count,
  active: count,
  on_hold: count,
  withdrawn: count,
  attention: count,
  taught: count,
  absences: count,
  missing: count,
  absence_percent: z.number().nullable(),
  missing_percent: z.number().nullable(),
  care_visits: count,
  feedback_teacher: count,
  feedback_ecorp: count,
});
export const branchSchema = classSchema
  .omit({ code: true, ended: true })
  .extend({
    name: z.string(),
    classes: count,
    new_classes: count,
    class_details: z.array(classSchema),
    care_under_four: count.nullable(),
    care_qlcl: count.nullable(),
    care_cshv: count.nullable(),
    care_tg: count.nullable(),
    feedback_resolved: count.nullable(),
    feedback_noted: count.nullable(),
  });
export const reportSchema = z.object({
  month: z.string(),
  branches: z.array(branchSchema),
});
export type AdminBranch = z.infer<typeof branchSchema>;
export type AdminReport = z.infer<typeof reportSchema>;
export const reportMonth = z.string().regex(/^(20\d{2}|2100)-(0[1-9]|1[0-2])$/);
export const metricKeys = [
  "classes",
  "new_classes",
  "enrolled",
  "active",
  "on_hold",
  "withdrawn",
  "attention",
  "taught",
  "absences",
  "missing",
  "care_visits",
  "feedback_teacher",
  "feedback_ecorp",
  "care_under_four",
  "care_qlcl",
  "care_cshv",
  "care_tg",
  "feedback_resolved",
  "feedback_noted",
] as const;
export function summarize(branches: AdminBranch[]) {
  const total = Object.fromEntries(
    metricKeys.map((key) => [
      key,
      (!branches.length &&
        [
          "care_under_four",
          "care_qlcl",
          "care_cshv",
          "care_tg",
          "feedback_resolved",
          "feedback_noted",
        ].includes(key)) ||
      branches.some((b) => b[key] === null)
        ? null
        : branches.reduce((sum, b) => sum + (b[key] ?? 0), 0),
    ]),
  ) as Record<(typeof metricKeys)[number], number | null>;
  const mean = (key: "absence_percent" | "missing_percent") => {
    const values = branches
      .map((b) => b[key])
      .filter((v): v is number => v !== null);
    return values.length
      ? values.reduce((s, n) => s + n, 0) / values.length
      : null;
  };
  return {
    ...total,
    absence_percent: mean("absence_percent"),
    missing_percent: mean("missing_percent"),
  };
}
export function currentReportMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}
