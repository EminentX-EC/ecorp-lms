import { cache } from "react";
import { accountContextSchema } from "@/features/administration/model";
import { getSupabaseConfig } from "./supabase/config";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
export const authenticated = cache(async function authenticated() {
  if (!getSupabaseConfig()) redirect("/login?setup=required");
  const db = await createClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) redirect("/login");
  const access = accountContextSchema.parse(
    requireData(await db.rpc("account_context")),
  );
  if (!access.enabled) redirect("/login?disabled=1");
  return { db, user: data.user, access };
});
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
// Request-local sharing only: never cache authenticated data across users.
export const portalViewer = cache(async () => {
  const { db, user, access } = await authenticated();
  const [profile, managers] = await Promise.all([
    db
      .from("profiles")
      .select("full_name,phone,gender")
      .eq("id", user.id)
      .single(),
    db.from("branch_managers").select("branch_id").eq("manager_id", user.id),
  ]);
  return {
    db,
    user,
    role: access.role,
    isCareStaff: access.role === "cskh",
    permissions: access.permissions,
    profile: requireData(profile),
    isAdmin: access.role === "admin",
    teacherClassIds: access.role === "cskh" ? [] : access.classIds,
    managedBranchIds: requireData(managers).map((m) => m.branch_id),
    isTeachingStaff: access.role === "teacher",
    teacher: ["admin", "qlcl", "teacher"].includes(access.role),
  };
});
