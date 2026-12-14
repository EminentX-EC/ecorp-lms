import { test } from "node:test";
import assert from "node:assert/strict";
import { destination } from "../src/roles.ts";

for (const [role, home] of Object.entries({
  student: "/",
  teacher: "/teacher",
  admin: "/admin",
  qlcl: "/teacher/classes",
  cskh: "/care",
})) {
  test(role + " opens own home after sign-in", () => {
    assert.equal(destination(role, "/login", false), home);
    assert.equal(destination(role, home, false), null);
    assert.equal(destination(role, "/teacher", false) ?? "/teacher", home);
  });
}
test("staff and student deep links stay in scope", () => {
  assert.equal(destination("teacher", "/admin/settings", true), "/teacher");
  assert.equal(
    destination("teacher", "/admin/training/assignments", false),
    "/teacher",
  );
  assert.equal(
    destination("teacher", "/admin/training/assignments", true),
    null,
  );
  assert.equal(destination("student", "/teacher/classes", true), "/");
  assert.equal(destination("cskh", "/teacher/classes", true), "/care");
  assert.equal(destination("student", "/courses/123", false), null);
});
