import { createClient } from 'npm:@supabase/supabase-js@2.119.0';
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return reply({ error: 'Unauthorized' }, 401);
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user) return reply({ error: 'Unauthorized' }, 401);
  try {
    if (Number(req.headers.get('content-length') ?? 0) > 100000) return reply({ error: 'Danh sách quá lớn' }, 400);
    const raw = await req.text(); if (raw.length > 100000) return reply({ error: 'Danh sách quá lớn' }, 400);
    const body = JSON.parse(raw);
    if (!/^[0-9a-f-]{36}$/i.test(body.cid) || !/^[0-9a-f-]{36}$/i.test(body.request_id) || !Array.isArray(body.students) || !body.students.length || body.students.length > 100) return reply({ error: 'Dữ liệu không hợp lệ' }, 400);
    const scoped = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
    const { data: preview, error } = await scoped.rpc('student_import_preview', { cid: body.cid, students: body.students });
    if (error) return reply({ error: 'Không thể nhập danh sách. Kiểm tra dữ liệu và quyền của lớp.' }, 403);
    if (preview.some((r: {status: string}) => r.status === 'staff_account')) return reply({ error: 'Danh sách có email tài khoản nhân sự.' }, 400);
    const results: { email: string; status: string; message?: string }[] = new Array(body.students.length);
    let cursor = 0;
    async function worker() {
      while (cursor < body.students.length) {
        const index = cursor++, student = body.students[index];
        const email = String(student.email).trim().toLowerCase();
        try {
          const lookup = await admin.rpc('student_import_lookup', { actor: user!.id, cid: body.cid, email_address: email });
          if (lookup.error) throw Error('Không thể thêm học viên vào lớp.');
          let pid = lookup.data;
          if (!pid) {
            const created = await admin.auth.admin.createUser({ email, password: '123456', email_confirm: true });
            if (created.error) {
              // Another import may have created this email concurrently. Never reset its password.
              const retry = await admin.rpc('student_import_lookup', { actor: user!.id, cid: body.cid, email_address: email });
              if (retry.error || !retry.data) throw Error('Không tạo được tài khoản. Vui lòng thử lại.');
              pid = retry.data;
            } else pid = created.data.user.id;
          }
          const saved = await admin.rpc('student_import_commit', { actor: user!.id, cid: body.cid, request_id: body.request_id, student, pid });
          if (saved.error) throw Error('Chưa thêm được vào lớp. Có thể thử lại an toàn.');
          results[index] = saved.data;
        } catch (e) { results[index] = { email, status: 'error', message: e instanceof Error ? e.message : 'Chưa nhập được học viên.' }; }
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    return reply({ results });
  } catch { return reply({ error: 'Không thể xử lý danh sách.' }, 400); }
});
