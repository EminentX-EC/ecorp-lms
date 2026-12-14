"use server";
import { databaseId } from "@/lib/identifiers";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { authenticated } from "@/lib/data";
import type { ActionState } from "@/components/action-form";
export async function login(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const input = z
    .object({ email: z.email(), password: z.string().min(1).max(1024) })
    .safeParse(Object.fromEntries(form));
  if (!input.success)
    return { error: "Enter a valid email address and password." };
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword(input.data);
  if (error)
    return {
      error: "Unable to sign in. Check your email address and password, then try again.",
    };
  redirect("/");
}
export async function logout() {
  const db = await createClient();
  await db.auth.signOut();
  redirect("/login");
}
async function mutation(
  name:
    | "open_assignment"
    | "override_answer_score"
    | "submit_assignment"
    | "grade_written"
    | "save_assessments"
    | "publish_scores",
  args: import("@/lib/database.types").Database["public"]["Functions"][typeof name]["Args"],
): Promise<ActionState> {
  const { db } = await authenticated();
  const { error } = await db.rpc(name, args);
  if (error)
    return {
      error:
        error.code === "23514" || error.code === "22P02"
          ? "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại."
          : error.code === "P0001"
            ? error.message
            : "Chưa thể lưu dữ liệu. Vui lòng thử lại.",
    };
  revalidatePath("/", "layout");
  return { success: "Đã lưu thành công." };
}
export async function submitAssignment(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  if (!databaseId.safeParse(id).success)
    return { error: "Bài tập không hợp lệ." };
  const answers = Object.fromEntries(
    [...form.entries()]
      .filter(([key]) => key.startsWith("q-"))
      .map(([key, value]) => [key.slice(2), String(value)]),
  );
  return mutation("submit_assignment", { aid: id, answers });
}
export async function gradeWritten(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const value = form.get("points");
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    !databaseId.safeParse(id).success ||
    !z.coerce.number().finite().min(0).safeParse(value).success
  )
    return { error: "Nhập điểm hợp lệ." };
  return mutation("grade_written", { answer_id: id, points: Number(value) });
}
export async function saveAssessments(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  if (!databaseId.safeParse(id).success)
    return { error: "Học viên không hợp lệ." };
  const values: Record<string, number | null> = {};
  for (const key of ["mid", "final", "exp1", "exp2", "exp3", "exp4"]) {
    const value = form.get(key);
    if (value === null || value === "") {
      values[key] = null;
      continue;
    }
    const parsed = z.coerce.number().finite().min(0).max(10).safeParse(value);
    if (!parsed.success)
      return { error: "Điểm phải từ 0 đến 10. Để trống nếu chưa có điểm." };
    values[key] = parsed.data;
  }
  return mutation("save_assessments", { eid: id, values_json: values });
}
export async function publishScores(
  id: string,
  _: ActionState,
  _form: FormData,
): Promise<ActionState> {
  if (!databaseId.safeParse(id).success)
    return { error: "Học viên không hợp lệ." };
  return mutation("publish_scores", { eid: id });
}

export async function openAssignment(
  id: string,
  _: ActionState,
  _form: FormData,
): Promise<ActionState> {
  if (!databaseId.safeParse(id).success)
    return { error: "Bài tập không hợp lệ." };
  return mutation("open_assignment", { aid: id });
}
export async function overrideAnswerScore(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const value = z
    .object({
      points: z.coerce.number().finite().min(0),
      reason: z.string().trim().min(3).max(2000),
    })
    .safeParse(Object.fromEntries(form));
  if (
    !databaseId.safeParse(id).success ||
    !value.success ||
    form.get("points") === ""
  )
    return { error: "Nhập điểm và lý do sửa (tối thiểu 3 ký tự)." };
  return mutation("override_answer_score", { answer_id: id, ...value.data });
}
