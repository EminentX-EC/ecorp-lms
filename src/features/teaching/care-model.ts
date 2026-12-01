export const careQuestions = ["Chuyên môn của giáo viên", "Kỹ năng truyền đạt", "Sự quan tâm của giáo viên", "Sự nhiệt tình của giáo viên", "Về ECORP"];
export const careColumns = ["Chuyên môn", "Truyền đạt", "Quan tâm", "Nhiệt tình", "Về ECORP"];
export const careRatingLabels: Record<number, string> = {3: "Rất hài lòng", 2: "Hài lòng", 1: "Không hài lòng"};
export type CareStudent = {enrollmentId: string; name: string};
export type CareRecord = {id: string; enrollment_id: string; actor_name: string; visit_number: number; ratings: number[]; notes: string; created_at: string};
export type CarePage = {records: CareRecord[]; total: number};
