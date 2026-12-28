import { test } from "node:test";
import assert from "node:assert/strict";
import { lessonDraftKey } from "../../src/features/learning/draft-progress.ts";
import {
  readDraft,
  worksheetScore,
} from "../../src/features/learning/worksheet-progress.ts";

test("draft restores only the same learner, assignment, attempt and question version", () => {
  const key = lessonDraftKey("student", "worksheet");
  const draft = { key, ids: ["a", "b", "c"], version: "v1" };
  const saved = { a: "tennis", b: ["one", "two"], c: [null], old: "gone" };
  globalThis.localStorage = {
    getItem: (k) =>
      k === key ? JSON.stringify({ version: "v1", answers: saved }) : null,
  };
  try {
    assert.deepEqual(readDraft(draft), { a: saved.a, b: saved.b });
    for (const k of [
      lessonDraftKey("another", "worksheet"),
      lessonDraftKey("student", "worksheet", "reset"),
      lessonDraftKey("student", "other"),
    ])
      assert.deepEqual(readDraft({ ...draft, key: k }), {});
    assert.deepEqual(readDraft({ ...draft, version: "v2" }), {});
    globalThis.localStorage.getItem = () => "{";
    assert.deepEqual(readDraft(draft), {});
    assert.deepEqual(readDraft(), {});
  } finally {
    delete globalThis.localStorage;
  }
});

test("worksheet uses actual point weights and keeps ungraded responses pending", () => {
  const questions = [
    { id: "a", max_points: 1 },
    { id: "b", max_points: 3 },
  ];
  const answers = new Map([["a", { earned_points: 1 }]]);
  assert.equal(worksheetScore(questions, answers), null);
  answers.set("b", { earned_points: null });
  assert.equal(worksheetScore(questions, answers), null);
  answers.set("b", { earned_points: 0 });
  assert.equal(worksheetScore(questions, answers), 2.5);
  answers.set("b", { earned_points: 3 });
  assert.equal(worksheetScore(questions, answers), 10);
});
