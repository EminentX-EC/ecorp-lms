"use server";
import { z } from "zod";
import { authenticated } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
const resultSchema = z.array(
  z.object({
    question_id: databaseId,
    position: z.number().int(),
    correct: z.boolean().nullable(),
  }),
);
export async function checkTeacherPreview(
  assignmentId: string,
  form: FormData,
) {
  if (!databaseId.safeParse(assignmentId).success)
    return { error: "Bài tập không hợp lệ." };
  const answers = Object.fromEntries(
    [...form.entries()]
      .filter(([k]) => k.startsWith("q-"))
      .map(([k, v]) => [k.slice(2), v]),
  );
  if (
    !z.record(databaseId, z.string().min(1).max(20000)).safeParse(answers)
      .success
  )
    return { error: "Câu trả lời không hợp lệ." };
  const { db } = await authenticated();
  const { data, error } = await db.rpc("check_teacher_preview", {
    aid: assignmentId,
    answers: answers as Record<string, string>,
  });
  if (error)
    return {
      error: "Không thể kiểm tra bài. Kiểm tra quyền lớp học và thử lại.",
    };
  return { results: resultSchema.parse(data) };
}
