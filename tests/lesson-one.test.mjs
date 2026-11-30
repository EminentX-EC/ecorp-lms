import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
const temp = mkdtempSync(join(tmpdir(), "ecorp-lesson-test-"));
let lesson;
try {
  const output = join(temp, "lesson.cjs");
  buildSync({
    entryPoints: ["src/features/learning/lesson-one.ts"],
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile: output,
  });
  lesson = createRequire(import.meta.url)(output);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
const {
  lessonOneQuestions,
  lessonOneContent,
  encodeLessonAnswers,
  decodeLessonAnswers,
} = lesson;
const questions = lessonOneQuestions.map((q, i) => ({
  ...q,
  id: `question-${i}`,
}));
function exampleAnswers() {
  const a = {
    intro: "Introduction text",
    overview: "Overview text",
    body1: "Body one text",
    body2: "Body two text",
  };
  for (const q of questions) {
    if (q.ui_key === "writing") continue;
    a[q.ui_key] =
      q.kind === "quiz"
        ? /^read[6-9]$/.test(q.ui_key)
          ? q.options[0].charAt(0)
          : q.options[0]
        : "sample";
  }
  return a;
}
test("all 31 question responses round-trip through persisted form values, including grouped writing", () => {
  const a = exampleAnswers(),
    form = encodeLessonAnswers(questions, a);
  assert.equal([...form.keys()].length, 31);
  const rows = questions.map((q) => ({
    question_id: q.id,
    response: form.get(`q-${q.id}`),
  }));
  assert.deepEqual(decodeLessonAnswers(questions, rows), a);
  assert.equal(
    lessonOneContent.max_points,
    questions.reduce((s, q) => s + q.max_points, 0),
  );
});
test("unknown Reading choices and missing guided-writing sections cannot become submissions", () => {
  const a = exampleAnswers();
  a.read1 = "not an available option";
  assert.throws(() => encodeLessonAnswers(questions, a));
  const b = exampleAnswers();
  b.body2 = " ";
  assert.throws(() => encodeLessonAnswers(questions, b));
});

test("database identifiers accept existing PostgreSQL UUID shapes while rejecting malformed input", async () => {
  const t = mkdtempSync(join(tmpdir(), "ecorp-id-test-"));
  try {
    const out = join(t, "ids.cjs");
    buildSync({
      entryPoints: ["src/lib/identifiers.ts"],
      bundle: true,
      platform: "node",
      format: "cjs",
      outfile: out,
    });
    const { databaseId } = createRequire(import.meta.url)(out);
    assert.equal(
      databaseId.safeParse("ea00bc10-7bf9-b9ac-5ac3-cf972bf25572").success,
      true,
    );
    assert.equal(
      databaseId.safeParse("123e4567-e89b-42d3-a456-426614174000").success,
      true,
    );
    for (const v of [
      "not-an-id",
      "../../teacher",
      "123e4567-e89b-42d3-a456-426614174000; select 1",
      "",
    ])
      assert.equal(databaseId.safeParse(v).success, false);
  } finally {
    rmSync(t, { recursive: true, force: true });
  }
});
