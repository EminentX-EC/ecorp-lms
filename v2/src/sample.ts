const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const classes = [
  { id: uuid(101), code: "S12049", track: "IELTS" },
  { id: uuid(102), code: "S12050", track: "Giao tiếp" },
  { id: uuid(103), code: "S12051", track: "TOEIC" },
].map((group) => ({
  ...group,
  can_attend: true,
  can_assignments: true,
  can_grade: true,
  can_care: true,
  can_record: true,
}));

function classesSessions(
  index: number,
  expected: number,
  entries: [
    string,
    number | null,
    number | null,
    number | null,
    number | null,
    number | null,
    number?,
    number[]?,
  ][],
) {
  return entries.map(
    (
      [
        day,
        present,
        submitted,
        score,
        visits,
        reward,
        feedback = 0,
        missing = [],
      ],
      i,
    ) => {
      const taught = present !== null;
      return {
        id: uuid(200 + index * 30 + i),
        class_id: classes[index].id,
        day,
        number: i + 1,
        taught,
        present,
        expected: taught ? expected : null,
        absent: taught
          ? Array.from({ length: expected - (present ?? 0) }, (_, j) =>
              uuid(1000 + index * 100 + j),
            )
          : [],
        feedback,
        homework_expected: taught ? expected : null,
        homework_submitted: submitted,
        homework_scored: submitted,
        homework_points: taught ? (submitted ?? 0) * (score ?? 0) : null,
        missing: missing.map((n) => uuid(1000 + index * 100 + n)),
        visits,
        students_cared: visits,
        reward,
      };
    },
  );
}

const sessions = [
  ...classesSessions(0, 12, [
    ["2026-11-30", 11, 10, 8.2, 2, 0],
    ["2026-12-02", 8, 7, 7.0, 1, 0, 0, [0]],
    ["2026-12-04", 10, 9, 7.5, 2, 0, 1],
    ["2026-12-07", 10, 9, 7.6, 2, 0, 1],
    ["2026-12-09", 12, 10, 8.4, 2, 0],
  ]),
  ...classesSessions(1, 12, [
    ["2026-12-01", 12, 12, 9.0, 2, 50000],
    ["2026-12-03", 11, 12, 9.2, 2, 50000],
    ["2026-12-07", 12, 12, 9.0, 2, 50000],
    ["2026-12-09", 12, 12, 9.2, 2, 50000],
  ]),
  ...classesSessions(2, 20, [
    ["2026-12-01", 18, 18, 8.4, 2, 0],
    ["2026-12-04", 17, 16, 7.8, 1, 0, 0, [0, 1]],
    ["2026-12-07", 17, 16, 8.2, 1, 0, 0, [0]],
    ["2026-12-08", 19, 18, 8.6, 1, 0],
    ["2026-12-10", null, null, null, null, null],
  ]),
].sort((a, b) => a.day.localeCompare(b.day));

export const sample = {
  week: "2026-12-07",
  month: "2026-12-01",
  classes,
  sessions,
  care: sessions
    .filter((s) => s.visits)
    .map(({ day, class_id, visits }) => ({ day, class_id, visits })),
};
