"use server";
import { z } from "zod";
import { authenticated } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import { revalidatePath } from "next/cache";
export async function sendClassNotice(classId: string, form: FormData) {
  const parsed = z
    .object({
      classId: databaseId,
      id: databaseId,
      title: z.string().trim().min(1).max(160),
      body: z.string().trim().min(1).max(5000),
    })
    .safeParse({
      classId,
      id: form.get("nonce"),
      title: form.get("title"),
      body: form.get("body"),
    });
  if (!parsed.success)
    return { error: "Nhập tiêu đề và nội dung thông báo hợp lệ." };
  const { db } = await authenticated();
  const { id, title, body } = parsed.data;
  const { error } = await db
    .from("class_notices")
    .insert({ id, class_id: classId, title, body });
  if (error) {
    if (error.code !== "23505")
      return {
        error: "Không thể gửi thông báo. Kiểm tra quyền lớp và thử lại.",
      };
    const { data } = await db
      .from("class_notices")
      .select("title,body,class_id,author_id")
      .eq("id", id)
      .maybeSingle();
    const { user } = await authenticated();
    if (
      !data ||
      data.class_id !== classId ||
      data.author_id !== user.id ||
      data.title !== title ||
      data.body !== body
    )
      return { error: "Không thể xác nhận thông báo. Vui lòng thử lại." };
  }
  revalidatePath("/");
  revalidatePath(`/teacher/classes/${classId}`);
  revalidatePath("/teacher/notifications");
  revalidatePath("/notifications");
  revalidatePath(`/courses/${classId}/notifications`);
  return { success: true };
}
