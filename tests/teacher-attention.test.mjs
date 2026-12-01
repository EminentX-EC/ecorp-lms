import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const temp = mkdtempSync(join(tmpdir(), "ecorp-teacher-"));
let domain;
try {
  const outfile = join(temp, "teacher.cjs");
  buildSync({
    entryPoints: ["src/features/teaching/attention.ts"],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile,
  });
  domain = createRequire(import.meta.url)(outfile);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
const ids = Array.from({ length: 20 }, (_, i) => `enrollment-${i}`);
const failures = (n) =>
  ids.slice(0, n).map((enrollmentId) => ({
    enrollmentId,
    assignmentId: "lesson-1",
    status: "not_completed",
  }));
test("homework alert is strictly above 35%, with active enrollment denominator", () => {
  assert.equal(domain.classAttention(ids, failures(7)).flagged, false);
  assert.equal(domain.classAttention(ids, failures(8)).flagged, true);
  assert.equal(domain.classAttention([], failures(8)).flagged, false);
  assert.equal(
    domain.classAttention(ids, [
      {
        enrollmentId: "withdrawn",
        assignmentId: "lesson-1",
        status: "not_completed",
      },
    ]).flagged,
    false,
  );
});
test("pending grading/open/locked work does not become a failure; learners count once across assignments", () => {
  const other = ["locked", "open", "pending_grading", "completed"].flatMap(
    (status) =>
      ids.map((enrollmentId) => ({
        enrollmentId,
        assignmentId: status,
        status,
      })),
  );
  assert.equal(domain.classAttention(ids, other).flagged, false);
  assert.equal(
    domain.classAttention(
      ids,
      failures(7).flatMap((x) => [x, { ...x, assignmentId: "lesson-2" }]),
    ).flagged,
    false,
  );
  assert.equal(
    domain.classAttention(ids, [
      ...failures(4),
      ...ids.slice(4, 8).map((enrollmentId) => ({
        enrollmentId,
        assignmentId: "lesson-2",
        status: "not_completed",
      })),
    ]).flagged,
    true,
  );
});
test("attendance requires at least two absences and at least 35%; either condition flags a class", () => {
  assert.equal(
    domain.classAttention(
      ids,
      [],
      Object.fromEntries(ids.slice(0, 7).map((id) => [id, 2])),
    ).flagged,
    true,
  );
  assert.equal(
    domain.classAttention(
      ids,
      [],
      Object.fromEntries(ids.slice(0, 6).map((id) => [id, 3])),
    ).flagged,
    false,
  );
  assert.equal(
    domain.classAttention(ids, [], Object.fromEntries(ids.map((id) => [id, 1])))
      .flagged,
    false,
  );
  assert.equal(domain.classAttention(ids, []).flagged, false);
});
test("profile pagination shows only 3 current classes and clamps invalid pages", () => {
  assert.deepEqual(domain.pageItems(ids, 1).items, ids.slice(0, 3));
  assert.deepEqual(domain.pageItems(ids, 2).items, ids.slice(3, 6));
  assert.equal(domain.pageItems(ids, 99).page, 7);
  assert.equal(domain.pageItems([], 9).page, 1);
  assert.deepEqual(domain.pageItems([], 9).items, []);
});

test("class cards distinguish absence and homework issues",()=>{
 assert.equal(domain.classIssueLabel(0,0),"Lớp bình thường");
 assert.equal(domain.classIssueLabel(0,2),"2 bạn nghỉ nhiều");
 assert.equal(domain.classIssueLabel(3,0),"3 bạn bài tập chưa đạt yêu cầu");
 assert.equal(domain.classIssueLabel(3,2),"Nhiều bạn nghỉ và chưa làm bài tập");
});
