import "server-only";
import { cache } from "react";
import { portalViewer, requireData } from "@/lib/data";
import { optionsSchema, reportSchema } from "./model";
export const loadClassOptions = cache(async () => {
  const v = await portalViewer();
  if (!v.isAdmin && !v.managedBranchIds.length) return null;
  return optionsSchema.parse(
    requireData(await v.db.rpc("class_management_options")),
  );
});
export const loadClassReport = cache(async () => {
  const v = await portalViewer();
  if (!v.teacher) return [];
  return reportSchema.parse(requireData(await v.db.rpc("class_list_report")));
});
