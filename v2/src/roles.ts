import type { staffRoles } from "@/features/administration/model";
export type Role = (typeof staffRoles)[number];
const home = {
  student: "/",
  teacher: "/teacher",
  admin: "/admin",
  qlcl: "/teacher/classes",
  cskh: "/care",
} satisfies Record<Role, string>;
export function destination(role: Role, path: string, training: boolean) {
  if (path === home[role]) return null;
  const staff = ["teacher", "qlcl", "admin"].includes(role);
  if (staff && path.startsWith("/teacher/")) return null;
  if (staff && training && path.startsWith("/admin/training/")) return null;
  if (role === "admin" && path.startsWith("/admin/")) return null;
  if (
    role === "student" &&
    /^\/(courses|assignments|notifications|resources|support|information)(\/|$)/.test(
      path,
    )
  )
    return null;
  if (role === "cskh" && path.startsWith("/care/")) return null;
  return home[role];
}
