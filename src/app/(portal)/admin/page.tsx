import { AdminDashboard } from "@/features/admin/dashboard";
import { loadAdminReport } from "@/features/admin/data";
import { currentReportMonth } from "@/features/admin/model";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  return (
    <AdminDashboard initial={await loadAdminReport(currentReportMonth())} />
  );
}
