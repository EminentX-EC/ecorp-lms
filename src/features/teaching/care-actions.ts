"use server";
import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import type { CarePage } from "./care-model";
export async function loadCareRecords(classId: string, enrollmentId = "", page = 0): Promise<CarePage> {
  databaseId.parse(classId);
  if (enrollmentId) databaseId.parse(enrollmentId);
  z.number().int().min(0).max(100000).parse(page);
  const {db} = await authenticated();
  let query = db.from("student_care_records")
    .select("id,enrollment_id,actor_name,visit_number,ratings,notes,created_at", {count: "exact"})
    .eq("class_id", classId).order("created_at", {ascending: false}).order("id", {ascending: false})
    .range(page * 20, page * 20 + 19);
  if (enrollmentId) query = query.eq("enrollment_id", enrollmentId);
  const result = await query;
  return {records: requireData(result), total: result.count ?? 0};
}
export async function saveCareRecord(classId: string, form: FormData) {
  const parsed = z.object({
    classId: databaseId, enrollmentId: databaseId, nonce: databaseId,
    ratings: z.array(z.number().int().min(1).max(3)).length(5),
    notes: z.string().trim().max(4000),
  }).safeParse({classId, enrollmentId: form.get("enrollmentId"), nonce: form.get("nonce"),
    ratings: Array.from({length: 5}, (_, i) => Number(form.get(`rating${i}`))), notes: form.get("notes") ?? ""});
  if (!parsed.success) return {error: "Chọn học viên và trả lời đầy đủ 5 câu hỏi."};
  const {db} = await authenticated();
  const {data, error} = await db.rpc("record_student_care", {
    cid: classId, eid: parsed.data.enrollmentId, nonce: parsed.data.nonce,
    answers: parsed.data.ratings, comment_text: parsed.data.notes,
  });
  if (error) return {error: "Không thể lưu phiếu. Kiểm tra quyền chăm sóc và thử lại."};
  return {id: data};
}
