import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { loadClassNotices, studentNoticeFeed } from "@/features/notices/data";
import { StudentDashboard } from "@/features/portal/student-dashboard";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  const viewer = await portalViewer();
  if (viewer.isAdmin) redirect("/admin");
  if (viewer.isCareStaff) redirect("/care");
  const [data, rows] = await Promise.all([
    loadStudentDashboard(),
    loadClassNotices(),
  ]);
  const notices = await studentNoticeFeed(rows, new Set(data.studentClasses.flatMap(c => c.classId ? [c.classId] : [])));
  return <StudentDashboard {...data} notices={notices} />;
}
