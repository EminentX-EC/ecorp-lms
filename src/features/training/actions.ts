"use server";
import { portalViewer } from "@/lib/data";
import { revalidatePath } from "next/cache";
import { createCoursesSchema } from "./model";
export async function createCourses(input: unknown) {
  const parsed = createCoursesSchema.safeParse(input);
  if (!parsed.success)
    return {
      error: parsed.error.issues[0]?.message ?? "Kiểm tra thông tin khóa học.",
    };
  const v = await portalViewer();
  const result = await v.db.rpc("create_training_courses", {
    payload: parsed.data,
  });
  if (result.error)
    return {
      error: ["22023", "23505"].includes(result.error.code)
        ? result.error.message
        : result.error.code === "42501"
          ? "Bạn chưa được cấp quyền biên soạn."
          : "Không thể tạo khóa học. Vui lòng thử lại.",
    };
  revalidatePath("/admin/training/assignments");
  revalidatePath("/teacher");
  return { success: true };
}
