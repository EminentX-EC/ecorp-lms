import { z } from "zod";
import { databaseId } from "@/lib/identifiers";
export const courseDraftSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    total: z.number().int().min(1).max(200),
    interval: z.number().int().min(0).max(200),
    maximum: z.number().int().min(0).max(200),
    vlogs: z.array(z.number().int().min(1).max(200)).max(200).optional(),
    policy: z.literal("standard-v1"),
  })
  .refine(
    ({ vlogs, interval, maximum, total }) =>
      vlogs === undefined ||
      (interval === 0 && maximum === 0 && new Set(vlogs).size === vlogs.length &&
        vlogs.every(n => n <= total)),
    { message: "Kiểm tra lại các buổi Vlog đã chọn." },
  )
  .refine(
    (x) =>
      x.maximum === 0 ||
      x.interval === 0 ||
      x.maximum <= Math.floor(x.total / x.interval),
    { message: "Số Vlog tối đa vượt quá lịch buổi học." },
  );
export const createCoursesSchema = z
  .object({
    id: databaseId,
    path: z.string().min(1),
    courses: z.array(courseDraftSchema).min(1).max(20),
  })
  .superRefine((x, ctx) => {
    const names = x.courses.map((c) =>
      c.name.replace(/\s+/g, " ").toLocaleLowerCase("vi"),
    );
    if (new Set(names).size !== names.length)
      ctx.addIssue({
        code: "custom",
        message: "Tên khóa học trong danh sách bị trùng.",
      });
  });
export function vlogNumbers(total: number, interval: number, maximum: number) {
  if (!interval || !maximum) return [];
  return Array.from(
    { length: Math.min(maximum, Math.floor(total / interval)) },
    (_, i) => (i + 1) * interval,
  );
}
export const catalogSchema = z.object({
  canCreate:z.boolean().optional(),
  paths: z.array(z.object({ id: z.string(), name: z.string() })),
  policies: z.array(
    z.object({ id: z.string(), experience: z.boolean(), version: z.number() }),
  ),
  courses: z.array(
    z.object({
      id: databaseId,
      name: z.string(),
      path: z.string(),
      version: databaseId,
      canEdit: z.boolean().optional(),
      nextNumber: z.number().int().positive().optional(),
      canDelete:z.boolean().optional(),
      canWrite: z.boolean().optional(),
      canWriteExercise: z.boolean().optional(),
      policy: z.string(),
      lessons: z.array(
        z.object({
          number: z.number(),
          title: z.string(),
          vlog: z.boolean(),
          exercises: z.number(),
        }),
      ),
    }),
  ),
});
export type TrainingCatalog = z.infer<typeof catalogSchema>;
export type CourseDraft = z.infer<typeof courseDraftSchema>;

export const deleteLessonsSchema = z.object({
  version: databaseId,
  numbers: z.array(z.number().int().positive()).min(1).max(200),
});

export function plannedVlogs(course: CourseDraft) {
  return course.vlogs?.filter(n => n <= course.total) ??
    vlogNumbers(course.total, course.interval, course.maximum);
}

export function coursePayload(course: CourseDraft): CourseDraft {
  if (course.vlogs !== undefined)
    return { ...course, interval: 0, maximum: 0, vlogs: plannedVlogs(course) };
  return course.interval === 0 ? { ...course, maximum: 0 } : course;
}
