import { test } from "node:test";
import assert from "node:assert/strict";
import { moveCourse } from "../src/features/training/course-order.ts";
test("manual course order preserves the original until saved and respects bounds", () => {
  const original = ["Advanced", "Foundation", "Level 2"];
  const next = moveCourse(original, 1, -1);
  assert.deepEqual(next, ["Foundation", "Advanced", "Level 2"]);
  assert.deepEqual(moveCourse(next, 0, 1), original);
  assert.equal(moveCourse(next, 0, -1), next);
  assert.equal(moveCourse(next, 2, 1), next);
});

test("dropping across several rows shifts the intervening courses in order", () => {
  const items = ["A", "B", "C", "D"];
  const next = moveCourse(items, 0, 3);
  assert.deepEqual(next, ["B", "C", "D", "A"]);
  assert.deepEqual(moveCourse(next, 3, -3), items);
  assert.equal(moveCourse(items, 1, 0), items);
});
