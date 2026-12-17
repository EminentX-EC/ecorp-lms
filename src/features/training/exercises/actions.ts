"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { cleanLessonHtml } from "@/features/learning/lesson-html";
import { audioPathPattern } from "@/features/learning/rich-media";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { authenticated, portalViewer } from "@/lib/data";
import { exerciseSchema, exerciseScope, validateDraft } from "./model";

const saveInput = exerciseScope.extend({
  document: exerciseSchema,
  revision: z.number().int().nonnegative(),
});

export async function saveExerciseDraft(input: unknown, approve = false) {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Bản nháp không hợp lệ." };
  const { version, number, revision, document } = parsed.data;
  if (approve && (!document.parts.length || validateDraft(document).length))
    return { error: "Hãy xử lý các cảnh báo trước khi lưu bài tập." };
  if (approve && document.parts.some(part => part.tasks.some(task => task.questions.some(q => q.kind === "speaking"))))
    return { error: "Câu Speaking hiện chỉ ghi âm thử. Chưa thể lưu bài có câu Speaking để giao cho lớp." };
  for (const part of document.parts) {
    part.html = cleanLessonHtml(part.html, { audio: true });
    for (const task of part.tasks) {
      task.multipleMatches = task.questions.some(q => q.kind === "match" && q.correct.length > 1) || undefined;
    }
  }
  if (new TextEncoder().encode(JSON.stringify(document)).length > 400000)
    return { error: "Bản nháp quá lớn. Hãy rút gọn nội dung trong Part." };
  const { db } = await portalViewer();
  const result = await db.rpc(approve ? "approve_training_exercise" : "save_training_exercise_document", {
    vid: version, lesson: number, draft: document, expected_revision: revision,
  });
  if (result.error) return { error: result.error.code === "40001"
    ? "Bản nháp đã được lưu ở nơi khác. Nội dung đang sửa vẫn ở đây. Hãy sao chép nội dung cần giữ trước khi tải lại."
    : "Chưa lưu được bản nháp. Kiểm tra quyền hoặc thử lại." };
  if (approve) revalidatePath("/", "layout");
  return { revision: result.data };
}

export async function prepareExerciseAudio(input: unknown) {
  const scope = exerciseScope.safeParse(input);
  if (!scope.success) return { error: "Lesson không hợp lệ." };
  const { db } = await portalViewer();
  const { version, number } = scope.data;
  const path = `${version}/${number}/${crypto.randomUUID()}.mp3`;
  const { data, error } = await db.storage.from("exercise-audio").createSignedUploadUrl(path);
  if (error || !data) return { error: "Không thể tải audio lên. Kiểm tra quyền biên soạn." };
  const config = getSupabaseConfig();
  if (!config) return { error: "Không thể kết nối kho audio." };
  return { path, token: data.token, config };
}

export async function playExerciseAudio(path: string) {
  if (typeof path !== "string" || !audioPathPattern.test(path)) return { error: "Audio không hợp lệ." };
  const { db } = await portalViewer();
  const { data, error } = await db.storage.from("exercise-audio").createSignedUrl(path, 1800);
  if (error || !data) return { error: "Không thể mở audio. Kiểm tra quyền hoặc file đã tải." };
  return { url: data.signedUrl };
}

export async function previewExerciseDraft(input: unknown) {
  await authenticated();
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return { error: "Kiểm tra lại nội dung trước khi xem thử." };
  for (const part of parsed.data.parts) part.html = cleanLessonHtml(part.html, { audio: true });
  return { document: parsed.data };
}
