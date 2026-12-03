import { loadNoticeFeed } from "@/features/notices/data";
import { AdminDashboard } from "@/features/admin/dashboard";
import { loadAdminReport } from "@/features/admin/data";
import { currentReportMonth } from "@/features/admin/model";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const [initial, notices] = await Promise.all([
    loadAdminReport(currentReportMonth()),
    loadNoticeFeed("teacher"),
  ]);
  return <AdminDashboard initial={initial} notices={notices} />;
}
