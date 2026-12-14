import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const result = await build({
  entryPoints: ["src/features/attendance/student-options.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const { attendanceChoices } = await import(
  `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
);
const a = { class_id: "A", is_open: true };
const checked = { class_id: "B", is_open: true, checked_at: "2026-12-14" };
const b = { class_id: "B", is_open: true };
test("Dashboard never checks in a different class even if only that class is open", () => {
  assert.deepEqual(attendanceChoices([a], "A", "B"), {
    rows: [],
    selected: undefined,
  });
  assert.deepEqual(attendanceChoices([a, checked, b], "A", "B"), {
    rows: [checked, b],
    selected: b,
  });
});
test("Profile prioritizes the selected class and can reopen its saved feedback", () => {
  assert.deepEqual(attendanceChoices([a, checked], "B"), {
    rows: [a, checked],
    selected: checked,
  });
  assert.equal(attendanceChoices([a, checked, b], "B").selected, b);
});
