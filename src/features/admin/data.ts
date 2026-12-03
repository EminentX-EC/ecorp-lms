import "server-only";
import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { reportMonth, reportSchema } from "./model";
export async function loadAdminReport(month: string) {
  const { db, isAdmin } = await portalViewer();
  if (!isAdmin) notFound();
  reportMonth.parse(month);
  return reportSchema.parse(
    requireData(
      await db.rpc("admin_dashboard_report", { report_month: month + "-01" }),
    ),
  );
}
