import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const output = await build({
  entryPoints: ["src/features/admin/model.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { summarize, currentReportMonth, reportMonth, metricKeys } = await import(
  `data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`
);
const branch = (overrides) => ({
  ...Object.fromEntries(metricKeys.map((k) => [k, 0])),
  absence_percent: null,
  missing_percent: null,
  ...overrides,
});
test("company aggregates follow sheet averages and preserve missing inputs", () => {
  const total = summarize([
    branch({
      classes: 2,
      enrolled: 100,
      absence_percent: 10,
      missing_percent: 20,
      care_qlcl: null,
    }),
    branch({
      classes: 1,
      enrolled: 10,
      absence_percent: 30,
      missing_percent: null,
      care_qlcl: null,
    }),
  ]);
  assert.equal(total.classes, 3);
  assert.equal(total.enrolled, 110);
  assert.equal(total.absence_percent, 20);
  assert.equal(total.missing_percent, 20);
  assert.equal(total.care_qlcl, null);
  const empty = summarize([]);
  assert.equal(empty.classes, 0);
  assert.equal(empty.absence_percent, null);
  assert.equal(empty.care_qlcl, null);
});
test("report month follows Vietnam boundary and validates input", () => {
  assert.equal(currentReportMonth(new Date("2026-11-30T17:00:00Z")), "2026-12");
  assert.equal(currentReportMonth(new Date("2026-11-30T16:59:59Z")), "2026-11");
  assert(reportMonth.safeParse("2026-12").success);
  assert(!reportMonth.safeParse("2026-13").success);
  assert(!reportMonth.safeParse("2026-12-01").success);
});
