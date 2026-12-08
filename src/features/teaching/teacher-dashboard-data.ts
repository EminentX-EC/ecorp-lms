import "server-only";
import { cache } from "react";
import { portalViewer, requireData } from "@/lib/data";
import {
  teacherDashboardPeriods,
  teacherDashboardSchema,
} from "./teacher-dashboard-model";

export const loadTeacherDashboard = cache(async () => {
  const viewer = await portalViewer();
  const report = requireData(await viewer.db.rpc("teacher_dashboard_report"));
  return teacherDashboardPeriods(teacherDashboardSchema.parse(report));
});
