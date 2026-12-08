import { Client } from "pg";
import { readFile } from "node:fs/promises";
if (!process.env.DATABASE_URL)
  throw new Error(
    "Set DATABASE_URL to a disposable Supabase development database (postgres role). All fixtures roll back.",
  );
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  for (const file of [
    "learning-slice",
    "class-identity",
    "assignment-policy",
    "course-catalog",
    "teacher-workspace",
    "teacher-tab-snapshot",
    "teacher-dashboard",
    "teacher-attendance",
    "student-care",
    "teacher-preview",
    "attendance-feedback",
    "late-homework-reset",
    "student-roster",
    "class-overview",
    "class-notices",
    "notice-sender",
    "class-lifecycle",
    "training-courses",
    "training-lesson-deletion",
    "training-exercise-drafts",
    "administration",
    "student-class-details",
    "admin-dashboard",
  ]) {
    const results = await client.query(
      await readFile(new URL(`../tests/${file}.sql`, import.meta.url), "utf8"),
    );
    console.log(results.at(-1).rows[0]);
  }
} finally {
  await client.query("rollback");
  await client.end();
}
