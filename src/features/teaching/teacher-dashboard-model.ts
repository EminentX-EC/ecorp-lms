import { displayScore } from "@/lib/score";
import { z } from "zod";
import { databaseId } from "@/lib/identifiers";

const count = z.number().int().nonnegative();
const sessionSchema = z.object({
  id: databaseId,
  class_id: databaseId,
  day: z.iso.date(),
  number: count,
  taught: z.boolean(),
  present: count.nullable(),
  expected: count.nullable(),
  absent: z.array(databaseId),
  feedback: count,
  homework_expected: count.nullable(),
  homework_submitted: count.nullable(),
  homework_scored: count.nullable(),
  homework_points: z.number().nullable(),
  missing: z.array(databaseId),
  visits: count.nullable(),
  students_cared: count.nullable(),
  reward: z.union([z.literal(0), z.literal(50000)]).nullable(),
});

export const teacherDashboardSchema = z.object({
  week: z.iso.date(),
  month: z.iso.date(),
  classes: z.array(
    z.object({
      id: databaseId,
      code: z.string(),
      course: z.string().nullable().optional(),
      track: z.string().nullable(),
      can_attend: z.boolean(),
      can_assignments: z.boolean(),
      can_grade: z.boolean(),
      can_care: z.boolean(),
      can_record: z.boolean(),
    }),
  ),
  care: z.array(
    z.object({ class_id: databaseId, day: z.iso.date(), visits: count }),
  ),
  sessions: z.array(sessionSchema),
});

type Session = z.infer<typeof sessionSchema>;
export type TeacherDashboardSource = z.infer<typeof teacherDashboardSchema>;
export type DashboardRow = ReturnType<typeof summarizeClass>;
type Class = TeacherDashboardSource["classes"][number];

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const asDate = (day: string) => new Date(`${day}T00:00:00Z`);
const dateLabel = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const formatDay = new Intl.DateTimeFormat("vi-VN", {
  weekday: "short",
  timeZone: "UTC",
});

function addDays(day: string, amount: number) {
  const date = asDate(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

const sum = (values: (number | null)[]) =>
  values.reduce<number>((total, value) => total + (value ?? 0), 0);
const ratio = (present: number, expected: number) =>
  `${number.format(present)}/${number.format(expected)}`;
const percent = (actual: number, expected: number) =>
  expected > 0 ? `${Math.round((actual * 100) / expected)}%` : null;

function issues(sessions: Session[]) {
  const absent = new Map<string, number>();
  for (const session of sessions)
    for (const id of session.absent) absent.set(id, (absent.get(id) ?? 0) + 1);
  const recurring = [...absent.values()].filter((times) => times >= 2).length;
  return {
    absent: absent.size,
    recurring,
    missing: new Set(sessions.flatMap((s) => s.missing)).size,
    feedback: sum(sessions.map((s) => s.feedback)),
  };
}

function issueText(value: ReturnType<typeof issues>) {
  return [
    value.missing ? `Chưa xong bài: ${value.missing} HV` : "",
    value.absent ? `Nghỉ nhiều: ${value.absent} HV` : "",
    value.feedback ? `Phản hồi không hài lòng: ${value.feedback}` : "",
  ].filter(Boolean);
}

function homework(sessions: Session[]) {
  const submitted = sum(sessions.map((s) => s.homework_submitted));
  const graded = sum(sessions.map((s) => s.homework_scored));
  const hasResult = submitted > 0 || sessions.some((s) => s.missing.length > 0);
  return {
    submitted: hasResult
      ? percent(submitted, sum(sessions.map((s) => s.homework_expected)))
      : null,
    score:
      graded > 0
        ? displayScore(sum(sessions.map((s) => s.homework_points)) / graded)
        : null,
  };
}

function summarizeClass(group: Class, sessions: Session[]) {
  const taught = sessions.filter((s) => s.taught);
  const attendance = taught.filter((s) => s.expected && s.present !== null);
  const problem = issues(sessions);
  const needsCare = taught.filter(
    (s) => s.students_cared !== null && s.students_cared < 2,
  );

  return {
    id: group.id,
    code: group.code,
    course: group.course,
    track: group.track,
    planned: sessions.length,
    taught: taught.length,
    attendance: attendance.length
      ? ratio(
          sum(attendance.map((s) => s.present)) / attendance.length,
          sum(attendance.map((s) => s.expected)) / attendance.length,
        )
      : null,
    ...homework(sessions),
    care:
      group.can_care && taught.length
        ? ratio(sum(taught.map((s) => s.visits)), taught.length * 2)
        : null,
    careWarning: needsCare.length > 0,
    issues: issueText(problem),
    counts: problem,
    showStable:
      attendance.length > 0 && group.can_assignments && group.can_grade,
    needsCare: group.can_record ? needsCare.map((s) => s.id) : [],
    sessions: sessions.map((s) => ({
      id: s.id,
      weekday: formatDay.format(asDate(s.day)),
      date: dateLabel(s.day),
      attendance:
        s.expected && s.present !== null ? ratio(s.present, s.expected) : null,
      ...homework([s]),
      care: s.taught && s.visits !== null ? ratio(s.visits, 2) : null,
      careWarning:
        s.taught && s.students_cared !== null && s.students_cared < 2,
      canRecord: group.can_record && s.taught,
      taught: s.taught,
      issues: issueText(issues([s])),
      reward: s.reward,
    })),
  };
}

export function teacherDashboardPeriods(source: TeacherDashboardSource) {
  const monthEndDate = asDate(source.month);
  monthEndDate.setUTCMonth(monthEndDate.getUTCMonth() + 1);
  const monthEnd = monthEndDate.toISOString().slice(0, 10);
  const weekEnd = addDays(source.week, 7);
  const priorWeek = addDays(source.week, -7);

  function period(title: string, label: string, from: string, until: string) {
    const sessions = source.sessions.filter(
      (s) => s.day >= from && s.day < until,
    );
    const byClass = new Map<string, Session[]>();
    for (const session of sessions) {
      const rows = byClass.get(session.class_id) ?? [];
      rows.push(session);
      byClass.set(session.class_id, rows);
    }
    return {
      title,
      label,
      rows: source.classes.map((group) =>
        summarizeClass(group, byClass.get(group.id) ?? []),
      ),
      visits: sum(
        source.care
          .filter((visit) => visit.day >= from && visit.day < until)
          .map((visit) => visit.visits),
      ),
      taught: sessions.filter((s) => s.taught).length,
      scheduled: sessions.length,
      reward: sum(sessions.map((s) => s.reward)),
      hasRewardResults: sessions.some((s) => s.reward !== null),
    };
  }

  const days = source.sessions.map(s => s.day).sort();
  const first = days[0], last = days[days.length - 1];
  const acrossYears = first?.slice(0, 4) !== last?.slice(0, 4);
  const label = (day: string) => dateLabel(day) + (acrossYears ? "/" + day.slice(2, 4) : "");
  return {
    all: period("Toàn khóa", first ? label(first) + " – " + label(last) : "Toàn khóa", "", "9999-12-31"),
    current: period(
      "Tuần này",
      `${dateLabel(source.week)} – ${dateLabel(addDays(weekEnd, -1))}`,
      source.week,
      weekEnd,
    ),
    previous: period(
      "Tuần trước",
      `${dateLabel(priorWeek)} – ${dateLabel(addDays(source.week, -1))}`,
      priorWeek,
      source.week,
    ),
    month: period(
      "Báo cáo tháng",
      `Tháng ${source.month.slice(5, 7)}/${source.month.slice(0, 4)}`,
      source.month,
      monthEnd,
    ),
  };
}
