import { z } from "zod";
import { databaseId } from "@/lib/identifiers";
export const staffRoles = [
  "admin",
  "qlcl",
  "teacher",
  "cskh",
  "student",
] as const;
export const roleLabels = {
  admin: "Admin",
  qlcl: "QLCL",
  teacher: "Teacher",
  cskh: "CSKH",
  student: "Student",
};
export const accountContextSchema = z.object({
  role: z.enum(staffRoles),
  enabled: z.boolean(),
  permissions: z.array(z.string()),
  classIds: z.array(databaseId),
});
export const scopeSchema = z
  .object({ branch_id: databaseId.nullable(), class_id: databaseId.nullable() })
  .refine((x) => Boolean(x.branch_id) !== Boolean(x.class_id));
const grantSchema = z
  .object({
    code: z.string().max(80),
    scope_type: z.enum(["assigned", "course"]),
    course_version_id: databaseId.nullable(),
  })
  .refine((x) =>
    x.scope_type === "course" ? !!x.course_version_id : !x.course_version_id,
  );
export const staffInputSchema = z.object({
  id: databaseId.optional(),
  mode: z.enum(["create", "edit"]),
  revision: z.number().int().nonnegative(),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  full_name: z.string().trim().min(2).max(150),
  phone: z.string().max(30),
  gender: z.enum(["", "male", "female", "other"]),
  birth_year: z.union([
    z.literal(""),
    z.number().int().min(1900).max(new Date().getFullYear()),
  ]),
  role: z.enum(staffRoles),
  enabled: z.boolean(),
  scopes: z.array(scopeSchema).max(200),
  reuse_existing: z.boolean().optional(),
});
export const roleSaveSchema = z.object({
  role: z.enum(["teacher", "qlcl"]),
  revision: z.number().int().nonnegative(),
  allowed: z.array(z.string().max(80)).max(40),
});
export const userGrantsSchema = z.object({
  user_id: databaseId,
  revision: z.number().int().nonnegative(),
  grants: z.array(grantSchema).max(80),
});
export const accountSchema = z.object({
  id: databaseId,
  full_name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  gender: z.string().nullable(),
  birth_year: z.number().nullable(),
  role: z.enum(staffRoles),
  enabled: z.boolean(),
  revision: z.number(),
  scopes: z.array(scopeSchema),
  legacyBranches: z.array(scopeSchema),
  legacyClasses: z.array(scopeSchema),
  grants: z.array(grantSchema),
});
export const accountsPageSchema = z.object({
  total: z.number(),
  items: z.array(accountSchema),
});
export const adminSnapshotSchema = z.object({
  revision: z.number(),
  catalog: z.array(
    z.object({
      code: z.string(),
      label: z.string(),
      area: z.string(),
      available: z.boolean(),
    }),
  ),
  roles: z.array(
    z.object({ role: z.string(), code: z.string(), allowed: z.boolean() }),
  ),
  branches: z.array(z.object({ id: databaseId, name: z.string() })),
  classes: z.array(
    z.object({ id: databaseId, name: z.string(), branch_id: databaseId }),
  ),
  courses: z.array(z.object({ id: databaseId, name: z.string() })),
  accounts: accountsPageSchema,
  history: z.array(
    z.object({
      id: z.union([z.number(), z.string()]),
      event: z.string(),
      created_at: z.string(),
      actor: z.string().nullable(),
      entity_id: z.string().nullable(),
    }),
  ),
});
export type StaffAccount = z.infer<typeof accountSchema>;
export type AdminSnapshot = z.infer<typeof adminSnapshotSchema>;
export type StaffInput = z.infer<typeof staffInputSchema>;
