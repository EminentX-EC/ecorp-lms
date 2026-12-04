import type { TeacherClassData } from "./class-data";
import { loadCareRecords } from "./care-actions";
import { CareTable } from "./care-table";
export async function CarePanel({
  data,
  classId,
  selected,
}: {
  data: TeacherClassData;
  classId: string;
  selected?: string;
}) {
  const students = data.enrollments
    .filter((e) => e.class_id === classId)
    .map((e) => ({
      enrollmentId: e.id,
      name:
        data.students.find((s) => s.id === e.student_id)?.full_name ??
        "Học viên",
    }));
  const validStudent = students.some((s) => s.enrollmentId === selected)
    ? selected
    : undefined;
  const initial = await loadCareRecords(classId, validStudent);
  return (
    <CareTable
      classId={classId}
      className={data.summaries.find((c) => c.id === classId)!.code}
      students={students}
      canCreate={data.permissions?.includes("care.create") ?? false}
      initial={initial}
      initialStudent={validStudent}
    />
  );
}
