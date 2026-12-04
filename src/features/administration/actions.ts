"use server";
import { portalViewer, requireData } from "@/lib/data";
import { staffImportRequest, staffImportResult } from "./import-model";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  staffInputSchema,
  roleSaveSchema,
  userGrantsSchema,
  accountsPageSchema,
  adminSnapshotSchema,
} from "./model";
async function admin() {
  const v = await portalViewer();
  if (!v.isAdmin) throw new Error("Không có quyền quản trị.");
  return v.db;
}
function errorMessage(error: { code?: string; message: string }) {
  return ["22023", "40001"].includes(error.code ?? "")
    ? error.message
    : "Không thể lưu. Kiểm tra quyền và thử lại.";
}
function refresh() {
  revalidatePath("/", "layout");
}
export async function readAdministration() {
  return adminSnapshotSchema.parse(
    requireData(await (await admin()).rpc("administration_snapshot")),
  );
}
export async function readAccounts(query: string, page = 0) {
  z.string().max(150).parse(query);
  z.number().int().min(0).max(10000).parse(page);
  return accountsPageSchema.parse(
    requireData(
      await (await admin()).rpc("admin_accounts", { q: query, page }),
    ),
  );
}
export async function saveRolePermissions(input: unknown) {
  const p = roleSaveSchema.safeParse(input);
  if (!p.success) return { error: "Kiểm tra bộ quyền." };
  const r = await (
    await admin()
  ).rpc("save_role_permissions", { payload: p.data });
  if (r.error) return { error: errorMessage(r.error) };
  refresh();
  return { success: true };
}
export async function saveUserPermissions(input: unknown) {
  const p = userGrantsSchema.safeParse(input);
  if (!p.success) return { error: "Kiểm tra quyền và phạm vi." };
  const r = await (
    await admin()
  ).rpc("save_user_permissions", { payload: p.data });
  if (r.error) return { error: errorMessage(r.error) };
  refresh();
  return { success: true };
}
export async function saveStaff(input: unknown) {
  const p = staffInputSchema.safeParse(input);
  if (!p.success || !p.data.id)
    return { error: "Kiểm tra thông tin tài khoản." };
  const r = await (
    await admin()
  ).rpc("save_staff_account", { payload: p.data });
  if (r.error) return { error: errorMessage(r.error) };
  refresh();
  return { success: true };
}
export async function createStaff(input: unknown, preview = false) {
  const p = staffInputSchema.safeParse(input);
  if (!p.success) return { error: "Kiểm tra thông tin nhân sự." };
  const db = await admin();
  const r = await db.functions.invoke("manage-staff", {
    body: { ...p.data, preview },
  });
  if (r.error)
    return { error: "Không thể tạo nhân sự. Kiểm tra quyền hoặc thử lại." };
  if (r.data?.success) refresh();
  return r.data as {
    error?: string;
    success?: boolean;
    existing?: {
      id: string;
      full_name: string;
      role: string;
      revision: number;
      phone?: string;
      gender?: string;
      birth_year?: number;
    };
    newAccount?: boolean;
  };
}

export async function importStaff(
  input: unknown,
): Promise<{
  error?: string;
  results?: import("./import-model").StaffImportResult[];
}> {
  const p = staffImportRequest.safeParse(input);
  if (!p.success)
    return {
      error: p.error.issues[0]?.message ?? "Kiểm tra danh sách nhân sự.",
    };
  const db = await admin();
  const r = await db.functions.invoke("manage-staff", {
    body: {
      bulk: true,
      ...p.data.settings,
      people: p.data.people,
      preview: p.data.preview,
    },
  });
  if (r.error)
    return { error: "Không thể xử lý danh sách. Kiểm tra kết nối và thử lại." };
  const result = z
    .object({ results: z.array(staffImportResult) })
    .safeParse(r.data);
  if (!result.success)
    return { error: r.data?.error ?? "Chưa đọc được kết quả nhập." };
  if (result.data.results.some((r) => r.status === "created")) refresh();
  return result.data;
}
