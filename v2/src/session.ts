import { createClient as connect } from "@supabase/supabase-js";
import { QueryClient } from "@tanstack/react-query";
import type { Database } from "@/lib/database.types";
import { accountContextSchema } from "@/features/administration/model";
import { teacherDashboardSchema } from "@/features/teaching/teacher-dashboard-model";
declare const __URL__: string, __KEY__: string;
const url = import.meta.env.VITE_SUPABASE_URL || __URL__;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || __KEY__;
export function getSupabaseConfig() {
  return { url, publishableKey: key };
}
export const db =
  url && key
    ? connect<Database>(url, key, {
        auth: { storageKey: "ecorp-v2-" + new URL(url).hostname },
      })
    : null;
export const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60000, retry: 1, refetchOnWindowFocus: false },
  },
});
export async function createClient() {
  if (!db) throw Error("Thiếu cấu hình Supabase");
  return db;
}
export const identity = (id: string) => ({
  queryKey: ["viewer", id],
  queryFn: async ({ signal }: { signal: AbortSignal }) => {
    const supabase = await createClient();
    const [account, profile] = await Promise.all([
      supabase.rpc("account_context").abortSignal(signal).throwOnError(),
      supabase
        .from("profiles")
        .select("full_name,phone,gender")
        .eq("id", id)
        .abortSignal(signal)
        .single()
        .throwOnError(),
    ]);
    const access = accountContextSchema.parse(account.data);
    if (!access.enabled) return null;
    const managedBranchIds =
      access.role === "qlcl"
        ? (
            await supabase
              .from("branch_managers")
              .select("branch_id")
              .eq("manager_id", id)
              .abortSignal(signal)
              .throwOnError()
          ).data.map((b) => b.branch_id)
        : [];
    return { access, profile: profile.data, managedBranchIds };
  },
});
export const dashboard = (id: string) => ({
  queryKey: ["dashboard", id],
  queryFn: async ({ signal }: { signal: AbortSignal }) => {
    const supabase = await createClient();
    return teacherDashboardSchema.parse(
      (
        await supabase
          .rpc("teacher_dashboard_report")
          .abortSignal(signal)
          .throwOnError()
      ).data,
    );
  },
});
export async function authenticated() {
  const supabase = await createClient();
  const user = (await supabase.auth.getSession()).data.session?.user;
  if (!user) throw Error("Phiên đăng nhập đã hết hạn");
  return { user, db: supabase };
}
export async function portalViewer() {
  const auth = await authenticated();
  const info = await client.ensureQueryData(identity(auth.user.id));
  if (!info) throw Error("Không có quyền truy cập");
  return {
    ...auth,
    profile: info.profile,
    role: info.access.role as string,
    teacher: ["teacher", "admin", "qlcl"].includes(info.access.role),
    isTeachingStaff: info.access.role === "teacher",
    isAdmin: info.access.role === "admin",
    isCareStaff: info.access.role === "cskh",
    permissions: info.access.permissions,
    teacherClassIds: info.access.classIds,
    managedBranchIds: info.managedBranchIds,
  };
}
export async function teacherRequest(path: string, body: BodyInit) {
  const supabase = await createClient();
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  if (!token) throw Error("Phiên đăng nhập đã hết hạn");
  return fetch(path, {
    method: "POST",
    body,
    headers: { Authorization: "Bearer " + token },
  });
}
export function requireData<
  R extends { data: unknown; error: { message: string } | null },
>(result: R): Exclude<R, { error: { message: string } }>["data"] {
  if (result.error) throw new Error("Không thể tải dữ liệu. Vui lòng thử lại.");
  return result.data as Exclude<R, { error: { message: string } }>["data"];
}
export const displayScore = (value: number | null | undefined) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("vi-VN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(value);
export const displayDate = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));

export async function logout() {
  const result = await db?.auth.signOut({ scope: "local" });
  if (result?.error) window.alert("Không thể đăng xuất. Hãy thử lại.");
}
