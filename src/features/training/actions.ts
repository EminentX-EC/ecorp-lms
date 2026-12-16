"use server";
import { portalViewer } from "@/lib/data";
import { revalidatePath } from "next/cache";
import { createCoursesSchema, deleteLessonsSchema } from "./model";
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

export async function deleteLessons(input: unknown) {
  const parsed = deleteLessonsSchema.safeParse(input);
  if (!parsed.success) return { error: "Vui lòng chọn bài học cần xóa." };
  const { db } = await portalViewer();
  const result = await db.rpc("delete_training_lessons", {
    vid: parsed.data.version,
    numbers: parsed.data.numbers,
  });
  if (result.error)
    return {
      error:
        result.error.code === "42501"
          ? "Bạn chưa được cấp quyền biên soạn."
          : result.error.code === "22023"
            ? result.error.message
            : "Không thể xóa bài học. Vui lòng thử lại.",
    };
  revalidatePath("/admin/training/assignments");
  return { success: true, count: result.data };
}

export async function reorderCourses(
  track: string,
  previous: string[],
  ordered: string[],
) {
  const { db } = await portalViewer();
  const result = await db.rpc("reorder_training_courses", {
    track,
    previous_ids: previous,
    ordered_ids: ordered,
  });
  if (result.error || !result.data)
    return result.error?.code === "22023"
      ? "Danh sách đã thay đổi. Tải lại trang rồi thử lại."
      : "Không thể lưu thứ tự. Kiểm tra quyền quản lý khóa học và thử lại.";
  revalidatePath("/admin/training/assignments");
  return "";
}

export async function archiveTrainingCourse(version: string) {
  const { db } = await portalViewer();
  const { error, data } = await db.rpc("archive_training_course", {
    vid: version,
  });
  if (error || !data)
    return error?.code === "22023"
      ? error.message
      : error?.code === "42501"
        ? "Bạn không có quyền xóa khóa học."
        : "Không thể xóa khóa học. Vui lòng thử lại.";
  revalidatePath("/admin/training/assignments");
  return "";
}

export async function addTrainingLesson(
  version: string,
  number: number,
  title: string,
  vlog: boolean,
) {
  const { db } = await portalViewer();
  const { data, error } = await db.rpc("add_training_lesson", {
    vid: version,
    expected_number: number,
    lesson_title: title.trim(),
    vlog,
  });
  if (error || data !== number)
    return error?.code === "22023"
      ? error.message
      : error?.code === "42501"
        ? "Bạn không có quyền tạo Lesson."
        : "Không thể tạo Lesson. Vui lòng thử lại.";
  revalidatePath("/admin/training/assignments");
  return "";
}

export async function renameTrainingTitle(
  version: string,
  number: number,
  previous: string,
  title: string,
  previousVlog?: boolean,
  vlog = false,
) {
  const { db } = await portalViewer();
  const args = {
    vid: version,
    lesson_no: number,
    previous_title: previous,
    new_title: title,
  };
  const { data, error } = number
    ? await db.rpc("edit_training_lesson", {
        ...args,
        previous_vlog: previousVlog ?? false,
        new_vlog: vlog,
      })
    : await db.rpc("rename_training_title", args);
  if (error || !data)
    return error?.code === "22023"
      ? error.message
      : error?.code === "42501"
        ? "Bạn chưa được cấp quyền chỉnh sửa."
        : "Không thể lưu thay đổi. Vui lòng thử lại.";
  revalidatePath("/admin/training/assignments");
  return "";
}
