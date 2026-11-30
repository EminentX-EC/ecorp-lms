import { StudentDashboard } from "@/features/portal/student-dashboard";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  return <StudentDashboard {...await loadStudentDashboard()} />;
}
