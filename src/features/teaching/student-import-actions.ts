"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import { studentBatch, type StudentInput } from "./student-import-model";
const previewRows = z.array(
  z.object({
    email: z.string(),
    status: z.enum([
      "new_account",
      "existing_account",
      "already_in_class",
      "staff_account",
    ]),
  }),
);
export async function previewStudentImport(cid: string, rows: StudentInput[]) {
  databaseId.parse(cid);
  const students = studentBatch.parse(rows),
    { db } = await authenticated();
  return previewRows.parse(
    requireData(await db.rpc("student_import_preview", { cid, students })),
  );
}
export async function enrollStudents(
  cid: string,
  requestId: string,
  rows: StudentInput[],
) {
  databaseId.parse(cid);
  z.uuid().parse(requestId);
  const students = studentBatch.parse(rows);
  const response = await (
    await import("@v2/session")
  ).teacherRequest(
    "/.netlify/functions/enroll",
    JSON.stringify({ cid, request_id: requestId, students }),
  );
  const data = await response.json();
  if (!response.ok || data?.error)
    return {
      error:
        "Chưa thể nhập học viên. Vui lòng thử lại; dữ liệu đã nhập sẽ không bị tạo trùng.",
    };
  const results = z
    .array(
      z.object({
        email: z.string(),
        status: z.enum(["added", "already_in_class", "error"]),
        message: z.string().optional(),
      }),
    )
    .parse(data.results);
  return { results };
}

// Invalidate navigation snapshots after the result dialog closes. Doing this in
// the save action could replace its server-rendered parent before results appear.
export async function invalidateStudentViews() {
  await authenticated();
  revalidatePath("/teacher", "page");
  revalidatePath("/teacher/classes", "page");
  revalidatePath("/teacher/information", "page");
}
