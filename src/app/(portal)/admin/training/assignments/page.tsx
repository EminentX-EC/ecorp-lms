import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { catalogSchema } from "@/features/training/model";
import { TrainingWorkspace } from "@/features/training/workspace";
export const dynamic = "force-dynamic";
export default async function Training({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const v = await portalViewer();
  if (!requireData(await v.db.rpc("training_access"))) notFound();
  const catalog = catalogSchema.parse(
    requireData(await v.db.rpc("training_catalog")),
  );
  return <TrainingWorkspace catalog={catalog} initialCourse={(await searchParams).course} />;
}
