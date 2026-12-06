"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { cleanLessonHtml } from "@/features/learning/lesson-html";
import { authenticated, portalViewer } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";

const lessonSave = z.object({
  version: databaseId,
  number: z.number().int().min(1).max(200),
  html: z.string().max(150000),
  revision: z.number().int().nonnegative(),
});

export async function saveLessonContent(input: unknown) {
  const parsed = lessonSave.safeParse(input);
  if (!parsed.success) return { error: "Nội dung không hợp lệ hoặc quá dài." };
  const { db } = await portalViewer();
  const { version, number, html, revision } = parsed.data;
  const result = await db.rpc("save_training_lesson_document", {
    vid: version,
    lesson_number: number,
    body_html: cleanLessonHtml(html),
    expected_revision: revision,
  });
  if (result.error) {
    return {
      error:
        result.error.code === "40001"
          ? "Bài học đã được cập nhật ở nơi khác. Hãy sao chép phần đang soạn rồi tải lại."
          : "Chưa lưu được bài học. Kiểm tra quyền hoặc thử lại.",
    };
  }
  revalidatePath("/courses/[id]/lessons/[sessionId]", "page");
  return { revision: result.data };
}

export async function previewLessonContent(html: unknown) {
  await authenticated();
  if (typeof html !== "string" || html.length > 150000)
    return { error: "Nội dung không hợp lệ hoặc quá dài." };
  return { html: cleanLessonHtml(html) };
}
