import { createClient } from "npm:@supabase/supabase-js@2.119.0";
const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });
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
    error: authError,
  } = await admin.auth.getUser(token);
  if (authError || !user) return reply({ error: "Unauthorized" }, 401);
  try {
    const raw = await req.text();
    if (raw.length > 30000) return reply({ error: "Dữ liệu quá lớn." }, 400);
    const body = JSON.parse(raw);
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !["admin", "qlcl", "teacher", "cskh"].includes(body.role) ||
      !Array.isArray(body.scopes) ||
      body.scopes.length > 200 ||
      typeof body.enabled !== "boolean" ||
      typeof body.full_name !== "string" ||
      body.full_name.trim().length < 2
    )
      return reply({ error: "Thông tin không hợp lệ." }, 400);
    const lookup = await admin.rpc("staff_account_lookup", {
      actor: user.id,
      email_address: email,
    });
    if (lookup.error)
      return reply({ error: "Không có quyền thêm nhân sự." }, 403);
    if (body.preview)
      return reply(
        lookup.data ? { existing: lookup.data } : { newAccount: true },
      );
    let existing = lookup.data,
      pid = existing?.id;
    if (existing && !body.reuse_existing) return reply({ existing });
    if (
      existing &&
      (!Number.isInteger(body.revision) || body.revision !== existing.revision)
    )
      return reply(
        { error: "Tài khoản đã thay đổi. Vui lòng kiểm tra email lại." },
        400,
      );
    if (!pid) {
      if (
        typeof body.password !== "string" ||
        body.password.length < 8 ||
        body.password.length > 1024
      )
        return reply({ error: "Nhập mật khẩu ban đầu ít nhất 8 ký tự." }, 400);
      const created = await admin.auth.admin.createUser({
        email,
        password: body.password,
        email_confirm: true,
      });
      if (created.error) {
        const retry = await admin.rpc("staff_account_lookup", {
          actor: user.id,
          email_address: email,
        });
        if (retry.error || !retry.data)
          return reply(
            { error: "Chưa tạo được tài khoản. Vui lòng thử lại." },
            400,
          );
        return reply({ existing: retry.data });
      }
      pid = created.data.user.id;
    }
    // Never change an existing account password. Only allow explicit profile/scope/role fields into SQL/audit.
    const payload = {
      id: pid,
      mode: "create",
      email,
      full_name: body.full_name.trim(),
      phone: String(body.phone ?? ""),
      gender: String(body.gender ?? ""),
      birth_year: body.birth_year ?? "",
      role: body.role,
      enabled: body.enabled,
      scopes: body.scopes,
      revision: existing?.revision ?? 0,
      reuse_existing: !!body.reuse_existing,
    };
    const result = await admin.rpc("commit_staff_account", {
      actor: user.id,
      pid,
      payload,
    });
    if (result.error)
      return reply(
        {
          error: ["22023", "40001"].includes(result.error.code)
            ? result.error.message
            : "Chưa lưu được nhân sự. Có thể thử lại theo email.",
        },
        400,
      );
    return reply({ success: true });
  } catch {
    return reply({ error: "Không thể xử lý thông tin nhân sự." }, 400);
  }
});
