import { test } from "node:test";
import assert from "node:assert/strict";
import { compareCourses } from "../src/features/training/course-order.ts";

test("course levels use numeric order and familiar level names", () => {
  for (const expected of [
    ["IELTS Foundation", "Pre-Intermediate", "Intermediate", "Upper Intermediate", "Advanced", "Writing"],
    ["Level 0: Starter", "Level 2", "Level 10"],
    ["IELTS Foundation", "IELTS 4.5", "IELTS 6.5"],
  ]) {
    const courses = expected.map(name => ({ name })).reverse();
    assert.deepEqual(courses.sort(compareCourses).map(c => c.name), expected);
  }
});
