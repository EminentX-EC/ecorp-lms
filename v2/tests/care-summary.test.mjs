import { test } from "node:test";
import assert from "node:assert/strict";
import { groupCare } from "../../src/features/teaching/care-summary.ts";
test("one care row per learner, with distinct class links and totals", () => {
  const e = {
    studentId: "u",
    name: "Minh",
    id: "a",
    classId: "A",
    code: "A",
    missing: 1,
    low: 1,
    absences: 2,
  };
  const rows = groupCare([
    e,
    { ...e, id: "b", classId: "B", code: "B", absences: 0 },
    { ...e, studentId: "v", id: "c" },
    { ...e, studentId: "w", missing: 0, low: 0, absences: 1 },
  ]);
  assert.equal(rows.length, 2);
  assert.deepEqual(
    rows[0].rows.map((r) => r.id),
    ["a", "b"],
  );
  assert.deepEqual([rows[0].missing, rows[0].low, rows[0].absences], [2, 2, 2]);
});
