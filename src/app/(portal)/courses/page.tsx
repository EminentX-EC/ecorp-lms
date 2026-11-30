import { loadStudentDashboard } from "@/features/portal/dashboard-data";
import { CourseCatalog } from "@/features/portal/course-catalog";
export const dynamic = "force-dynamic";
export default async function Page() {
  const data = await loadStudentDashboard("courses");
  return <CourseCatalog courses={data.courses} completed={data.completed} />;
}
