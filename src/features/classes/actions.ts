"use server";
import { portalViewer } from "@/lib/data";
import { revalidatePath } from "next/cache";
import { databaseId } from "@/lib/identifiers";
import { saveClassSchema } from "./model";
function refresh(id: string) {
  for (const p of [
    "/",
    "/teacher",
    "/teacher/classes",
    "/admin",
    "/information",
    "/teacher/information",
    "/admin/information",
    `/teacher/classes/${id}`,
    `/courses/${id}`,
  ])
    revalidatePath(p);
}
export async function saveClass(input: unknown) {
  const x = saveClassSchema.safeParse(input);
  if (!x.success)
    return { error: "Vui lòng nhập đầy đủ thông tin lớp hợp lệ." };
  const v = await portalViewer();
  if (!v.permissions.includes(x.data.is_new ? "class.create" : "class.edit"))
    return { error: "Không có quyền quản lý lớp." };
  const r = await v.db.rpc("save_managed_class", { payload: x.data });
  if (r.error)
    return {
      error:
        r.error.code === "23505"
          ? "Tên lớp đã tồn tại tại cơ sở này."
          : ["22023", "23514", "40001"].includes(r.error.code)
            ? r.error.message
            : "Không thể lưu lớp. Kiểm tra quyền và thử lại.",
    };
  refresh(r.data);
  return { success: true, id: r.data };
}
export async function deleteClass(id: string, revision: number) {
  if (
    !databaseId.safeParse(id).success ||
    !Number.isInteger(revision) ||
    revision < 0
  )
    return { error: "Thông tin lớp không hợp lệ." };
  const v = await portalViewer();
  if (!v.permissions.includes("class.delete"))
    return { error: "Không có quyền quản lý lớp." };
  const r = await v.db.rpc("delete_managed_class", {
    cid: id,
    expected_revision: revision,
  });
  if (r.error)
    return {
      error:
        r.error.code === "40001"
          ? r.error.message
          : "Không thể xóa lớp. Vui lòng thử lại.",
    };
  refresh(id);
  return { success: true };
}
