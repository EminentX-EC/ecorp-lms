import "server-only";
import { cache } from "react";
import { portalViewer, requireData } from "@/lib/data";
import { optionsSchema, reportSchema } from "./model";
export const loadClassOptions = cache(async () => {
  const v = await portalViewer();
  if (
    !["class.create", "class.edit", "class.delete"].some((c) =>
      v.permissions.includes(c),
    )
  )
    return null;
  const options = optionsSchema.parse(
    requireData(await v.db.rpc("class_management_options")),
  );
  return {
    ...options,
    canCreate: v.permissions.includes("class.create"),
    canEdit: v.permissions.includes("class.edit"),
    canDelete: v.permissions.includes("class.delete"),
  };
});
export const loadClassReport = cache(async () => {
  const v = await portalViewer();
  if (!v.teacher) return [];
  return reportSchema.parse(requireData(await v.db.rpc("class_list_report")));
});
