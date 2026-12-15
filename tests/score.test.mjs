import { test } from "node:test";
import assert from "node:assert/strict";
import { displayScore } from "../src/lib/score.ts";

test("scores use a decimal point and preserve zero and missing results", () => {
  assert.deepEqual(
    [8.1, 2.1, 8.5625, 0, 10, null, undefined].map(displayScore),
    ["8.1", "2.1", "8.6", "0.0", "10.0", "—", "—"],
  );
});
