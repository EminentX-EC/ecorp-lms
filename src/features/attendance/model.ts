import { z } from "zod";
export const attendanceLabels: Record<number, string> = {
  1: "Không hài lòng",
  2: "Hài lòng",
  3: "Rất hài lòng",
};
export const attendanceOption = z.object({
  enrollment_id: z.string(),
  class_id: z.string(),
  class_name: z.string(),
  session_id: z.string(),
  number: z.number(),
  title: z.string(),
  starts_at: z.string(),
  window_id: z.string().nullable(),
  opened_at: z.string().nullable(),
  closes_at: z.string().nullable(),
  is_open: z.boolean(),
  checked_at: z.string().nullable(),
  teacher_rating: z.number().nullable(),
  ecorp_rating: z.number().nullable(),
});
export type AttendanceOption = z.infer<typeof attendanceOption>;
