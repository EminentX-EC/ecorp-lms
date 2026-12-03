import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const r = await build({
  entryPoints: ["src/features/notices/sender.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { noticeSender, noticeHref } = await import(
  `data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString("base64")}`
);
test("compose preview follows account role priority and has no student sender", () => {
  const viewer = { isAdmin: false, teacherClassIds: [], managedBranchIds: [] };
  assert.equal(noticeSender(viewer), null);
  assert.equal(noticeSender({ ...viewer, teacherClassIds: ["c"] }), "Teacher");
  assert.equal(
    noticeSender({
      ...viewer,
      teacherClassIds: ["c"],
      managedBranchIds: ["b"],
    }),
    "Academic Dept",
  );
  assert.equal(
    noticeSender({
      ...viewer,
      isAdmin: true,
      teacherClassIds: ["c"],
      managedBranchIds: ["b"],
    }),
    "ECORP",
  );
});
test("notice links retain class scope and actual source for both audiences", () => {
  const href = noticeHref(
    { source: "Academic Dept", classId: "class-a" },
    "teacher",
  );
  const u = new URL(href, "https://example.com");
  assert.equal(u.pathname, "/teacher/notifications");
  assert.equal(u.searchParams.get("source"), "Academic Dept");
  assert.equal(u.searchParams.get("class"), "class-a");
  assert.equal(
    noticeHref({ source: "ECORP" }, "student"),
    "/notifications?source=ECORP",
  );
});
