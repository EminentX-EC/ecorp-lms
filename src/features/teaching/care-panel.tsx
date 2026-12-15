import { ContentLoader } from "@/components/loading";
import { useQuery } from "@tanstack/react-query";
import type { TeacherClassData } from "./class-data";
import { loadCareRecords } from "./care-actions";
import { CareTable } from "./care-table";
import { displayDate, portalViewer } from "@/lib/data";
import { notFound } from "next/navigation";
async function renderCare({
  data,
  classId,
  selected,
  sessionId,
}: {
  data: TeacherClassData;
  classId: string;
  selected?: string;
  sessionId?: string;
}) {
  const students = data.enrollments
    .filter((e) => e.class_id === classId)
    .map((e) => ({
      enrollmentId: e.id,
      name:
        data.students.find((s) => s.id === e.student_id)?.displayName ??
        "Học viên",
    }));
  const validStudent = students.some((s) => s.enrollmentId === selected)
    ? selected
    : undefined;
  const initial = await loadCareRecords(classId, validStudent);
  const session = sessionId
    ? data.sessions.find(
        (s) =>
          s.id === sessionId &&
          s.class_id === classId &&
          !s.is_vlog &&
          data.attendanceWindows.some(
            (w) =>
              w.session_id === s.id &&
              !w.cancelled &&
              Date.parse(w.closes_at) <= Date.now(),
          ),
      )
    : undefined;
  if (
    sessionId &&
    (!session ||
      !(await portalViewer()).isTeachingStaff ||
      !data.permissions?.includes("care.create"))
  )
    notFound();
  return (
    <CareTable
      classId={classId}
      className={data.summaries.find((c) => c.id === classId)!.code}
      students={students}
      canCreate={data.permissions?.includes("care.create") ?? false}
      initial={initial}
      initialStudent={validStudent}
      session={
        session
          ? {
              id: session.id,
              label: `Buổi ${session.number} · ${displayDate(session.starts_at)}`,
            }
          : undefined
      }
    />
  );
}

export function CarePanel(props: Parameters<typeof renderCare>[0]) {
  const state = useQuery({
    queryKey: ["care", props.classId, props.selected, props.sessionId],
    queryFn: () => renderCare(props),
    structuralSharing: false,
  });
  if (state.isError)
    return (
      <p role="alert">
        Không thể tải phiếu.{" "}
        <button onClick={() => state.refetch()}>Thử lại</button>
      </p>
    );
  return state.data ?? <ContentLoader label="Đang tải phiếu" />;
}
