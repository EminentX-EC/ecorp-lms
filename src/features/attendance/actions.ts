"use server";
import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import { attendanceOption } from "./model";
export async function loadAttendanceOptions() {
  const { db } = await authenticated();
  return z
    .array(attendanceOption)
    .parse(requireData(await db.rpc("student_attendance_options")));
}
export async function submitAttendance(
  wid: string,
  teacher: number,
  ecorp: number,
) {
  databaseId.parse(wid);
  z.number().int().min(1).max(3).parse(teacher);
  z.number().int().min(1).max(3).parse(ecorp);
  const { db } = await authenticated();
  const r = await db.rpc("check_in_with_feedback", {
    wid,
    teacher_rating: teacher,
    ecorp_rating: ecorp,
  });
  if (r.error)
    return {
      error:
        "Chưa thể điểm danh. Giáo viên cần mở điểm danh và bạn phải trả lời đủ hai câu hỏi.",
    };
  return {
    result: z
      .object({
        checked_at: z.string(),
        teacher_rating: z.number().nullable(),
        ecorp_rating: z.number().nullable(),
      })
      .parse(r.data),
  };
}
export async function loadAttendanceDetail(eid: string, sid: string) {
  databaseId.parse(eid);
  databaseId.parse(sid);
  const { db } = await authenticated();
  const [record, feedback] = await Promise.all([
    db
      .from("attendance_records")
      .select("checked_at")
      .eq("enrollment_id", eid)
      .eq("session_id", sid)
      .maybeSingle(),
    db
      .from("attendance_feedback")
      .select("teacher_rating,ecorp_rating")
      .eq("enrollment_id", eid)
      .eq("session_id", sid)
      .maybeSingle(),
  ]);
  const r = requireData(record);
  if (!r) throw Error("Không thể xem thông tin điểm danh.");
  return { ...r, ...requireData(feedback) };
}
