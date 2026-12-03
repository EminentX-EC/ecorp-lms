import { cache } from "react";
import { getSupabaseConfig } from "./supabase/config";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
export const authenticated = cache(async function authenticated() {
  if (!getSupabaseConfig()) redirect("/login?setup=required");
  const db = await createClient();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) redirect("/login");
  return { db, user: data.user };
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
  const { db, user } = await authenticated();
  const [profile, admin, teachers, managers, staff] = await Promise.all([
    db
      .from("profiles")
      .select("full_name,phone,gender")
      .eq("id", user.id)
      .single(),
    db.from("platform_admins").select("user_id").eq("user_id", user.id),
    db.from("class_teachers").select("class_id").eq("teacher_id", user.id),
    db.from("branch_managers").select("branch_id").eq("manager_id", user.id),
    db.from("teaching_staff").select("user_id").eq("user_id", user.id),
  ]);
  return {
    db,
    user,
    profile: requireData(profile),
    isAdmin: requireData(admin).length > 0,
    teacherClassIds: requireData(teachers).map((t) => t.class_id),
    managedBranchIds: requireData(managers).map((m) => m.branch_id),
    isTeachingStaff: requireData(staff).length > 0,
    teacher: Boolean(
      requireData(staff).length ||
      requireData(admin).length ||
      requireData(teachers).length ||
      requireData(managers).length,
    ),
  };
});
