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

export async function saveStudentDetails(
  classId: string,
  studentId: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const value = z
    .object({
      fullName: z.string().trim().min(2).max(150),
      phone: z.string().trim().max(30),
      parentName: z.string().trim().max(150),
      parentPhone: z.string().trim().max(30),
      gender: z.enum(["", "male", "female", "other"]),
      birthYear: z.union([
        z.literal(""),
        z.coerce.number().int().min(1900).max(new Date().getFullYear()),
      ]),
      status: z.enum(["active", "on_hold", "withdrawn", "completed"]),
    })
    .safeParse(Object.fromEntries(form));
  if (
    !databaseId.safeParse(classId).success ||
    !databaseId.safeParse(studentId).success ||
    !value.success
  )
    return { error: "Kiểm tra lại thông tin học viên." };
  const { db } = await authenticated();
  const v = value.data;
  const { error } = await db.rpc("update_student_details_with_parent", {
    cid: classId,
    pid: studentId,
    new_name: v.fullName,
    new_phone: v.phone,
    new_gender: v.gender || null,
    new_birth_year: v.birthYear === "" ? null : v.birthYear,
    next_status: v.status,
    new_parent_name: v.parentName,
    new_parent_phone: v.parentPhone,
  });
  if (error) return { error: "Không thể cập nhật học viên này." };
  revalidatePath("/", "layout");
  return { success: "Đã lưu thông tin học viên." };
}
export async function openAttendance(
  classId: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const sid = databaseId.safeParse(form.get("session"));
  if (!sid.success || !databaseId.safeParse(classId).success)
    return { error: "Chọn buổi học cần điểm danh." };
  const { db } = await authenticated();
  const { error } = await db.rpc("open_attendance", {
    cid: classId,
    sid: sid.data,
  });
  if (error)
    return {
      error: error.code === "P0001" ? error.message : "Không thể mở điểm danh.",
    };
  revalidatePath("/", "layout");
  return { success: "Đã mở điểm danh đến 24:00 và mở các bài tập sẵn sàng của buổi này." };
}
export async function closeAttendance(
  windowId: string,
  _: ActionState,
  _form: FormData,
): Promise<ActionState> {
  if (!databaseId.safeParse(windowId).success)
    return { error: "Phiên không hợp lệ." };
  const { db } = await authenticated();
  const { error } = await db.rpc("close_attendance", { wid: windowId });
  if (error)
    return {
      error:
        error.code === "P0001" ? error.message : "Không thể đóng điểm danh.",
    };
  revalidatePath("/", "layout");
  return { success: "Đã hủy phiên điểm danh." };
}
