import { portalViewer } from "@/lib/data";
import { loadTeacherDashboard } from "./teacher-dashboard-data";
import { TeacherDashboardTable } from "./teacher-dashboard-table";

export async function TeacherClassWeek({ classId }: { classId: string }) {
  if (!(await portalViewer()).isTeachingStaff) return null;
  const { current } = await loadTeacherDashboard();
  const row = current.rows.find((group) => group.id === classId);
  return row ? (
    <TeacherDashboardTable
      title={current.title}
      label={current.label}
      rows={[row]}
    />
  ) : null;
}
