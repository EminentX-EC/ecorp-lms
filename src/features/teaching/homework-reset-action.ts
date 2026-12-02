"use server";
import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
export async function loadHomeworkState(eid: string, sid: string) {
  databaseId.parse(eid);
  databaseId.parse(sid);
  const { db } = await authenticated();
  return z
    .object({ has_submission: z.boolean(), status: z.string() })
    .parse(requireData(await db.rpc("lesson_homework_state", { eid, sid })));
}
export async function resetHomework(eid: string, sid: string, nonce: string) {
  databaseId.parse(eid);
  databaseId.parse(sid);
  databaseId.parse(nonce);
  const { db } = await authenticated();
  const { error } = await db.rpc("reset_homework", { eid, sid, nonce });
  if (error)
    return {
      error:
        "Chưa thể reset bài tập. Kiểm tra quyền lớp học và trạng thái bài nộp.",
    };
  return { success: true };
}
