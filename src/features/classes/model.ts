import { z } from "zod";
import { databaseId } from "@/lib/identifiers";
import { overviewSchema } from "@/features/teaching/overview-model";
export const classMetaSchema = z.object({
  id: databaseId,
  branch_id: databaseId,
  course_version_id: databaseId,
  name: z.string(),
  starts_on: z.string().nullable(),
  start_time: z.string().nullable(),
  end_time: z.string().nullable(),
  schedule_days: z.array(z.number()),
  revision: z.number().int(),
  locked_course: z.boolean(),
  teacher_id: databaseId.nullable(),
});
export const optionsSchema = z.object({
  canCreate: z.boolean().optional(),
  canEdit: z.boolean().optional(),
  canDelete: z.boolean().optional(),
  branches: z.array(z.object({ id: databaseId, name: z.string() })),
  versions: z.array(
    z.object({ id: databaseId, name: z.string(), track: z.string() }),
  ),
  teachers: z.array(
    z.object({
      id: databaseId,
      name: z.string(),
      gender: z.string().nullable(),
    }),
  ),
  classes: z.array(classMetaSchema),
});
export const reportSchema = z.array(
  z.object({
    id: databaseId,
    overview: overviewSchema.omit({ followUp: true }),
    planned: z.number(),
    vlogs: z.number(),
    taught: z.number(),
  }),
);
export type ClassMeta = z.infer<typeof classMetaSchema>;
export type ClassOptions = z.infer<typeof optionsSchema>;
export type ClassReport = z.infer<typeof reportSchema>[number];
export const saveClassSchema = z
  .object({
    id: databaseId,
    is_new: z.boolean(),
    revision: z.number().int().nonnegative(),
    branch_id: databaseId,
    course_version_id: databaseId,
    teacher_id: databaseId,
    name: z.string().trim().min(1).max(80),
    starts_on: z.iso
      .date()
      .refine((s) => s >= "2000-01-01" && s <= "2100-12-31"),
    start_time: z.enum(["14:00", "17:30", "19:30"]),
    end_time: z.enum(["16:00", "19:30", "21:30"]),
    schedule_days: z.union([
      z.tuple([z.literal(1), z.literal(3), z.literal(5)]),
      z.tuple([z.literal(2), z.literal(4)]),
    ]),
  })
  .refine(
    (x) =>
      ({ "14:00": "16:00", "17:30": "19:30", "19:30": "21:30" })[
        x.start_time
      ] === x.end_time,
    { message: "Ca học không hợp lệ" },
  );
