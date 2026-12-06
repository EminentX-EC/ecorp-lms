import { notFound } from "next/navigation";
import { z } from "zod";
import { cleanLessonHtml } from "@/features/learning/lesson-html";
import { ExerciseEditor } from "@/features/training/exercises/editor";
import { exerciseSchema, exerciseScope } from "@/features/training/exercises/model";
import { aiConfigured } from "@/features/training/exercises/word-import";
import { portalViewer } from "@/lib/data";

export const dynamic = "force-dynamic";

const payload = z.object({
  courseTitle: z.string(),
  title: z.string(),
  document: exerciseSchema.nullable(),
  revision: z.number().int().nonnegative(),
});

export default async function TrainingExercisePage({ params }: {
  params: Promise<{ version: string; number: string }>;
}) {
  const raw = await params;
  const scope = exerciseScope.safeParse({ version: raw.version, number: Number(raw.number) });
  if (!/^\d+$/.test(raw.number) || !scope.success) notFound();
  const { db } = await portalViewer();
  const { version, number } = scope.data;
  const response = await db.rpc("training_exercise_document", { vid: version, lesson: number });
  if (response.error?.code === "42501" || (!response.error && !response.data)) notFound();
  const parsed = payload.safeParse(response.data);
  if (response.error || !parsed.success) throw Error("Không thể tải bản nháp bài tập.");
  const { courseTitle, title, revision, document } = parsed.data;
  for (const part of document?.parts ?? []) part.html = cleanLessonHtml(part.html, { audio: true });
  return <ExerciseEditor scope={scope.data} courseTitle={courseTitle} title={title}
    initial={document ?? { parts: [] }} initialRevision={revision} aiAvailable={aiConfigured()} />;
}
