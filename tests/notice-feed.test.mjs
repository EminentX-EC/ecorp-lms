import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const r = await build({
  entryPoints: ["src/features/notices/feed.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { noticeFeed } = await import(
  `data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString("base64")}`
);
const n = (id, source, day, classId) => ({
  id,
  source,
  classId,
  publishedAt: `2026-12-0${day}T00:00:00Z`,
  title: id,
  text: id,
  time: "",
  tag: source,
});
const system = [
  n("ecorp", "ECORP", 1),
  n("quality", "Academic Dept", 2),
  n("wrong-source", "Teacher", 5, "other"),
];
const lessons = [
  n("class-a", "Teacher", 4, "a"),
  n("class-b", "Teacher", 3, "b"),
];
test("student feed merges authorized class notices with system broadcasts newest first", () =>
  assert.deepEqual(
    noticeFeed("student", system, lessons).map((n) => n.id),
    ["class-a", "class-b", "quality", "ecorp"],
  ));
test("teacher general feed excludes all Teacher messages", () =>
  assert.deepEqual(
    noticeFeed("teacher", system, lessons).map((n) => n.id),
    ["quality", "ecorp"],
  ));
test("teacher class context includes only the requested class with system notices", () =>
  assert.deepEqual(
    noticeFeed("teacher", system, lessons, "a").map((n) => n.id),
    ["class-a", "quality", "ecorp"],
  ));
test("student class links retain class scope without dropping broadcasts", () =>
  assert.deepEqual(
    noticeFeed("student", system, lessons, "b").map((n) => n.id),
    ["class-b", "quality", "ecorp"],
  ));

test("class source identifies author without expanding staff general-feed audience", () => {
  const mixed = [
    ...lessons,
    n("admin-class-a", "ECORP", 5, "a"),
    n("qlcl-class-b", "Academic Dept", 6, "b"),
  ];
  assert.deepEqual(
    noticeFeed("student", system, mixed).map((n) => n.id),
    ["qlcl-class-b", "admin-class-a", "class-a", "class-b", "quality", "ecorp"],
  );
  assert.deepEqual(
    noticeFeed("teacher", system, mixed).map((n) => n.id),
    ["quality", "ecorp"],
  );
  assert.deepEqual(
    noticeFeed("teacher", system, mixed, "a").map((n) => n.id),
    ["admin-class-a", "class-a", "quality", "ecorp"],
  );
  assert.deepEqual(
    noticeFeed("student", system, mixed, "b").map((n) => n.id),
    ["qlcl-class-b", "class-b", "quality", "ecorp"],
  );
  assert.deepEqual(
    noticeFeed(
      "teacher",
      [...system, n("not-broadcast", "ECORP", 6, "private")],
      [],
    ).map((n) => n.id),
    ["quality", "ecorp"],
  );
});
