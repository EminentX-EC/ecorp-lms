import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { adminSnapshotSchema } from "@/features/administration/model";
import { Administration } from "@/features/administration/workspace";
export const dynamic = "force-dynamic";
export default async function Settings() {
  const v = await portalViewer();
  if (!v.isAdmin) notFound();
  const data = adminSnapshotSchema.parse(
    requireData(await v.db.rpc("administration_snapshot")),
  );
  return <Administration initial={data} currentId={v.user.id} />;
}
