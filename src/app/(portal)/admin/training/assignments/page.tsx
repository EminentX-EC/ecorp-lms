import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { catalogSchema } from "@/features/training/model";
import { TrainingWorkspace } from "@/features/training/workspace";
export const dynamic = "force-dynamic";
export default async function Training({
  searchParams,
}: {
  searchParams: Promise<{
    course?: string;
    preview?: string;
    exercise?: string;
  }>;
}) {
  const v = await portalViewer();
  if (!requireData(await v.db.rpc("training_access"))) notFound();
  const catalog = catalogSchema.parse(
    requireData(await v.db.rpc("training_catalog")),
  );
  const { course, preview, exercise } = await searchParams;
  if (preview !== undefined) {
    const selected = catalog.courses.find((c) => c.version === course);
    const lesson = selected?.lessons.find((l) => String(l.number) === preview);
    if (!selected || !lesson) notFound();
    const { coursePreview } =
      await import("@/features/training/course-preview");
    return coursePreview(v.db, selected, lesson, exercise === "1");
  }
  return <TrainingWorkspace isAdmin={v.isAdmin} catalog={catalog} initialCourse={course} />;
}
