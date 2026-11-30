// Development-only account provisioning. No emails are sent and no shared passwords.
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { writeFile, access } from "node:fs/promises";
if (process.env.ECORP_DEMO !== "true")
  throw new Error("Set ECORP_DEMO=true for synthetic development data only.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret)
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL and a server-only SUPABASE_SECRET_KEY. Never commit the key.",
  );
const credentialPath = ".ecorp-demo.json";
try {
  await access(credentialPath);
  throw new Error("Demo credentials already exist. Reuse .ecorp-demo.json.");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const db = createClient(url, secret, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const classId = "84000000-0000-4000-8000-000000000001";
const { data: classRow, error: classError } = await db
  .from("classes")
  .select("id")
  .eq("id", classId)
  .single();
if (classError || !classRow)
  throw new Error("Apply migrations, including synthetic_curriculum, first.");
const accounts = [];
// Persist each created identity immediately so partial setup can be inspected safely.
for (const [role, name] of [
  ["teacher", "Giáo viên mẫu"],
  ["student", "Học viên mẫu An"],
  ["student", "Học viên mẫu Bình"],
]) {
  const email = `ecorp-${role}-${randomBytes(5).toString("hex")}@example.invalid`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user)
    throw new Error(error?.message ?? "Could not provision synthetic account");
  accounts.push({ id: data.user.id, email, password, role, name });
  await writeFile(
    credentialPath,
    JSON.stringify({ url, classId, accounts }, null, 2),
    { mode: 0o600 },
  );
  const { error: profileError } = await db
    .from("profiles")
    .insert({ id: data.user.id, full_name: name });
  if (profileError) throw profileError;
  const { error: scopeError } =
    role === "teacher"
      ? await db
          .from("class_teachers")
          .insert({ class_id: classId, teacher_id: data.user.id })
      : await db
          .from("enrollments")
          .insert({ class_id: classId, student_id: data.user.id });
  if (scopeError) throw scopeError;
  const { error: auditError } = await db
    .from("audit_logs")
    .insert({
      actor_id: null,
      event: "synthetic_account_enrolled",
      class_id: classId,
      entity_id: data.user.id,
      after_value: { role },
    });
  if (auditError) throw auditError;
}
console.log(
  "Synthetic teacher and two students provisioned. Credentials are in ignored .ecorp-demo.json (mode 0600).",
);
