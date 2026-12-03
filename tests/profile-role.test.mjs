import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const output = await build({
  entryPoints: ["src/features/account/profile-role.ts"],
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { profileRole } = await import(
  `data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString("base64")}`
);
test("profile titles distinguish management from teaching when privileges overlap", () => {
  const viewer = { isAdmin: false, managedBranchIds: [], teacherClassIds: [] };
  assert.equal(profileRole(viewer), "Học viên");
  assert.equal(profileRole({ ...viewer, isTeachingStaff: true }), "Teacher");
  assert.equal(
    profileRole({ ...viewer, teacherClassIds: ["class"] }),
    "Teacher",
  );
  assert.equal(
    profileRole({
      ...viewer,
      teacherClassIds: ["class"],
      managedBranchIds: ["branch"],
    }),
    "QLCL",
  );
  assert.equal(
    profileRole({
      ...viewer,
      isAdmin: true,
      managedBranchIds: ["branch"],
      teacherClassIds: ["class"],
    }),
    "Admin",
  );
});
