import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { loadNoticeFeed } from "@/features/notices/data";
import { StudentDashboard } from "@/features/portal/student-dashboard";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  const viewer = await portalViewer();
  if (viewer.isAdmin) redirect("/admin");
  if (viewer.isCareStaff) redirect("/care");
  const [data, notices] = await Promise.all([
    loadStudentDashboard(),
    loadNoticeFeed("student"),
  ]);
  return <StudentDashboard {...data} notices={notices} />;
}
