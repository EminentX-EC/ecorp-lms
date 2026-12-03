import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { loadNoticeFeed } from "@/features/notices/data";
import { StudentDashboard } from "@/features/portal/student-dashboard";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  if ((await portalViewer()).isAdmin) redirect("/admin");
  const [data, notices] = await Promise.all([
    loadStudentDashboard(),
    loadNoticeFeed("student"),
  ]);
  return <StudentDashboard {...data} notices={notices} />;
}
