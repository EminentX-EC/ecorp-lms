import { notFound } from "next/navigation";
import { z } from "zod";
import { LessonEditor } from "@/features/training/lesson-editor";
import {
  cleanLessonHtml,
  legacyLessonHtml,
} from "@/features/learning/lesson-html";
import { portalViewer } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";

export const dynamic = "force-dynamic";
const documentSchema = z.object({
  courseTitle: z.string(),
  title: z.string(),
  html: z.string().nullable(),
  revision: z.number().int().nonnegative(),
});

export default async function TrainingLesson({
  params,
}: {
  params: Promise<{ version: string; number: string }>;
}) {
  const { version, number: rawNumber } = await params;
  const number = Number(rawNumber);
  if (
    !databaseId.safeParse(version).success ||
    !/^\d+$/.test(rawNumber) ||
    number < 1 ||
    number > 200
  )
    notFound();
  const { db } = await portalViewer();
  const result = await db.rpc("training_lesson_document", {
    vid: version,
    lesson_number: number,
  });
  const parsed = documentSchema.safeParse(result.data);
  if (result.error?.code === "42501" || (!result.error && !parsed.success))
    notFound();
  if (result.error || !parsed.success) throw Error("Không thể tải bài học.");
  const { courseTitle, title, html, revision } = parsed.data;
  return (
    <LessonEditor
      version={version}
      number={number}
      courseTitle={courseTitle}
      title={title}
      initialHtml={cleanLessonHtml(
        html ?? legacyLessonHtml(courseTitle, number),
      )}
      initialRevision={revision}
    />
  );
}
