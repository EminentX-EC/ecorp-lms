"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { databaseId } from "@/lib/identifiers";
import { authenticated } from "@/lib/data";
import type { ActionState } from "@/components/action-form";
export async function updateLearner(
  id: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const value = z
    .object({
      fullName: z.string().trim().min(2).max(150),
      phone: z.string().trim().max(30),
    })
    .safeParse(Object.fromEntries(form));
  if (!databaseId.safeParse(id).success || !value.success)
    return { error: "Kiểm tra lại họ tên và số điện thoại." };
  const { db } = await authenticated();
  const { error } = await db.rpc("update_profile", {
    pid: id,
    new_name: value.data.fullName,
    new_phone: value.data.phone,
  });
  if (error) return { error: "Không thể cập nhật học viên này." };
  revalidatePath("/", "layout");
  return { success: "Đã lưu thông tin." };
}
export async function updateMembership(
  classId: string,
  studentId: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const value = z
    .enum(["active", "on_hold", "withdrawn"])
    .safeParse(form.get("status"));
  if (
    !databaseId.safeParse(classId).success ||
    !databaseId.safeParse(studentId).success ||
    !value.success
  )
    return { error: "Trạng thái không hợp lệ." };
  const { db } = await authenticated();
  const { error } = await db.rpc("set_enrollment", {
    cid: classId,
    pid: studentId,
    next_status: value.data,
  });
  if (error) return { error: "Không thể thay đổi ghi danh." };
  revalidatePath("/", "layout");
  return { success: "Đã cập nhật ghi danh." };
}
