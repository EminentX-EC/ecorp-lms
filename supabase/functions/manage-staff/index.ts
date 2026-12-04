import { createClient } from "npm:@supabase/supabase-js@2.119.0";
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
type Scope = { branch_id: string | null; class_id: string | null };
type Person = {
  email: string;
  full_name: string;
  phone: string;
  gender: string;
  birth_year: number | "";
};
type Existing = {
  id: string;
  revision: number;
  full_name: string | null;
  role: string;
};
type Client = ReturnType<typeof createClient>;
type ImportResult = {
  email: string;
  status: "ready" | "created" | "existing" | "error";
  message?: string;
};
function person(raw: Record<string, unknown>): Person {
  const email = String(raw.email ?? "")
      .trim()
      .toLowerCase(),
    name = typeof raw.full_name === "string" ? raw.full_name.trim() : "";
  const phone = typeof raw.phone === "string" ? raw.phone.trim() : "",
    gender = String(raw.gender ?? ""),
    year =
      raw.birth_year == null || raw.birth_year === ""
        ? ""
        : Number(raw.birth_year);
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    name.length < 2 ||
    name.length > 150 ||
    phone.length > 30 ||
    !["", "male", "female", "other"].includes(gender) ||
    (year !== "" &&
      (!Number.isInteger(year) ||
        year < 1900 ||
        year > new Date().getFullYear()))
  )
    throw Error("Thông tin nhân sự không hợp lệ.");
  return { email, full_name: name, phone, gender, birth_year: year };
}
async function validateScopes(
  admin: Client,
  role: string,
  raw: unknown,
  pid?: string,
): Promise<Scope[]> {
  if (
    !Array.isArray(raw) ||
    raw.length > 200 ||
    !["admin", "qlcl", "teacher", "cskh"].includes(role)
  )
    throw Error("Chức danh hoặc phạm vi không hợp lệ.");
  const guid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
  const scopes: Scope[] = raw.map((s) => {
    if (!s || typeof s !== "object") throw Error("Phạm vi không hợp lệ.");
    const b = s.branch_id ?? null,
      c = s.class_id ?? null;
    if (
      Boolean(b) === Boolean(c) ||
      (b && !guid.test(b)) ||
      (c && !guid.test(c)) ||
      (role === "teacher" && b) ||
      (role === "qlcl" && c) ||
      role === "admin"
    )
      throw Error("Phạm vi không phù hợp chức danh.");
    return { branch_id: b, class_id: c };
  });
  if (role === "qlcl" && !scopes.length)
    throw Error("Chọn cơ sở phụ trách cho QLCL.");
  const bids = [
      ...new Set(scopes.flatMap((s) => (s.branch_id ? [s.branch_id] : []))),
    ],
    cids = [
      ...new Set(scopes.flatMap((s) => (s.class_id ? [s.class_id] : []))),
    ];
  if (bids.length) {
    const r = await admin.from("branches").select("id").in("id", bids);
    if (r.error || r.data.length !== bids.length)
      throw Error("Cơ sở không khả dụng.");
  }
  if (cids.length) {
    const r = await admin
      .from("classes")
      .select("id")
      .in("id", cids)
      .is("deleted_at", null);
    if (r.error || r.data.length !== cids.length)
      throw Error("Lớp không khả dụng.");
  }
  if (role === "teacher" && cids.length) {
    const r = await admin
      .from("class_teachers")
      .select("teacher_id")
      .in("class_id", cids);
    if (r.error || r.data.some((t) => t.teacher_id !== pid))
      throw Error("Lớp đã có giáo viên. Đổi phân công tại thông tin lớp học.");
  }
  return scopes;
}
async function save(
  admin: Client,
  actor: string,
  p: Person,
  role: string,
  scopes: Scope[],
  existing: Existing | null,
  enabled: boolean,
  reuse: boolean,
) {
  let pid = existing?.id;
  if (!pid) {
    const created = await admin.auth.admin.createUser({
      email: p.email,
      password: "123456",
      email_confirm: true,
    });
    if (created.error) {
      const retry = await admin.rpc("staff_account_lookup", {
        actor,
        email_address: p.email,
      });
      if (retry.error || !retry.data)
        return { error: "Chưa tạo được tài khoản. Vui lòng thử lại." };
      return { existing: retry.data as Existing };
    }
    pid = created.data.user.id;
  }
  const payload = {
    ...p,
    id: pid,
    mode: "create",
    role,
    enabled,
    scopes,
    revision: existing?.revision ?? 0,
    reuse_existing: reuse,
  };
  const result = await admin.rpc("commit_staff_account", {
    actor,
    pid,
    payload,
  });
  if (result.error)
    return {
      error: ["22023", "40001"].includes(result.error.code)
        ? result.error.message
        : "Chưa lưu được nhân sự. Có thể thử lại theo email.",
    };
  return { success: true };
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return reply({ error: "Unauthorized" }, 401);
  const {
    data: { user },
    error,
  } = await admin.auth.getUser(token);
  if (error || !user) return reply({ error: "Unauthorized" }, 401);
  try {
    const raw = await req.text();
    if (raw.length > 30000) return reply({ error: "Dữ liệu quá lớn." }, 400);
    const body = JSON.parse(raw);
    if (body.bulk) {
      if (
        !["teacher", "qlcl", "cskh"].includes(body.role) ||
        !Array.isArray(body.people) ||
        body.people.length < 1 ||
        body.people.length > 5 ||
        typeof body.preview !== "boolean"
      )
        return reply({ error: "Danh sách không hợp lệ." }, 400);
      const people: Person[] = body.people.map(person);
      if (new Set(people.map((p) => p.email)).size !== people.length)
        return reply({ error: "Email trùng trong danh sách." }, 400);
      const guard = await admin.rpc("staff_account_lookup", {
        actor: user.id,
        email_address: people[0].email,
      });
      if (guard.error)
        return reply({ error: "Không có quyền nhập nhân sự." }, 403);
      const scopes = await validateScopes(admin, body.role, body.scopes);
      if (body.role === "teacher" && scopes.length)
        return reply(
          { error: "Phân công lớp cho giáo viên sau khi nhập." },
          400,
        );
      const results: ImportResult[] = await Promise.all(
        people.map(async (p) => {
          try {
            const lookup = await admin.rpc("staff_account_lookup", {
              actor: user.id,
              email_address: p.email,
            });
            if (lookup.error)
              return {
                email: p.email,
                status: "error",
                message: "Không có quyền nhập nhân sự.",
              };
            const existing = lookup.data as Existing | null;
            // Existing profiles are never silently changed by bulk import. An Auth-only
            // identity can be completed after a failed SQL step; its password stays intact.
            if (existing?.full_name)
              return { email: p.email, status: "existing" };
            if (body.preview) return { email: p.email, status: "ready" };
            const result = await save(
              admin,
              user.id,
              p,
              body.role,
              scopes,
              existing,
              true,
              !!existing,
            );
            if (result.error)
              return { email: p.email, status: "error", message: result.error };
            if (result.existing) return { email: p.email, status: "existing" };
            return { email: p.email, status: "created" };
          } catch {
            return {
              email: p.email,
              status: "error",
              message: "Kết nối gián đoạn. Có thể thử lại.",
            };
          }
        }),
      );
      return reply({ results });
    }
    const p = person(body);
    if (typeof body.enabled !== "boolean")
      return reply({ error: "Thông tin không hợp lệ." }, 400);
    const lookup = await admin.rpc("staff_account_lookup", {
      actor: user.id,
      email_address: p.email,
    });
    if (lookup.error)
      return reply({ error: "Không có quyền thêm nhân sự." }, 403);
    const existing = lookup.data as Existing | null,
      scopes = await validateScopes(
        admin,
        body.role,
        body.scopes,
        existing?.id,
      );
    if (body.preview)
      return reply(existing ? { existing } : { newAccount: true });
    if (existing && !body.reuse_existing) return reply({ existing });
    if (
      existing &&
      (!Number.isInteger(body.revision) || body.revision !== existing.revision)
    )
      return reply(
        { error: "Tài khoản đã thay đổi. Vui lòng kiểm tra email lại." },
        400,
      );
    const result = await save(
      admin,
      user.id,
      p,
      body.role,
      scopes,
      existing,
      body.enabled,
      !!body.reuse_existing,
    );
    return reply(result, result.error ? 400 : 200);
  } catch (e) {
    return reply(
      {
        error:
          e instanceof Error ? e.message : "Không thể xử lý thông tin nhân sự.",
      },
      400,
    );
  }
});
