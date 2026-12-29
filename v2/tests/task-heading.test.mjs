import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeTaskTitle, worksheetTaskHeading } from "../lib/task-heading.ts";

test("legacy task headings and imports select Question or Questions by task size", () => {
  for (const title of ["Task 1 - Question 1–5", "TASK 1 · Quesion 1–5", "Questions 1–5"]) {
    assert.equal(worksheetTaskHeading(title, 0), "Task 1 · Questions 1–5");
    assert.equal(normalizeTaskTitle(normalizeTaskTitle(title)), normalizeTaskTitle(title));
  }
  assert.equal(normalizeTaskTitle("Task 2 – Questions 54"), "Task 2 – Question 54");
  assert.equal(worksheetTaskHeading("Questions 54", 0, 1), "Task 1 · Question 54");
  assert.equal(normalizeTaskTitle("Question 3", 2), "Questions 3");
  assert.equal(normalizeTaskTitle("Read Question 1"), "Read Question 1");
  assert.equal(normalizeTaskTitle("Question tags"), "Question tags");
});
