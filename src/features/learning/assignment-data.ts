import { cache } from "react";
import { notFound } from "next/navigation";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
import { lessonOneTemplateKey } from "./lesson-one";

// Request-local only. Both roles read the same class assignment and curriculum;
// callers must establish student membership or teacher scope before material loads.
export const loadAssignmentHeader = cache(async (id: string) => {
  if (!databaseId.safeParse(id).success) notFound();
  const { db } = await authenticated();
  const assignment = requireData(
    await db
      .from("class_assignments")
      .select(
        "class_id,session_id,opened_at,class_sessions(number,title,classes(id,name,branch_id,archived_at)),lesson_templates(template_key)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!assignment) notFound();
  const group = assignment.class_sessions?.classes;
  if (!group) notFound();
  return { assignment, group };
});

export const loadAssignmentMaterial = cache(
  async (
    id: string,
    header?: Awaited<ReturnType<typeof loadAssignmentHeader>>,
  ) => {
    const { db } = await authenticated();
    const { assignment } = header ?? (await loadAssignmentHeader(id));
    const [questionResult, sessionResult, catalogResult, assignmentResult] =
      await Promise.all([
        db
          .from("assignment_questions")
          .select("id,ui_key,kind,options,position,prompt,max_points")
          .eq("assignment_id", id)
          .order("position"),
        db
          .from("class_sessions")
          .select("id,number,title")
          .eq("class_id", assignment.class_id)
          .order("number"),
        db
          .rpc("class_course_catalog")
          .eq("class_id", assignment.class_id)
          .maybeSingle(),
        db
          .from("class_assignments")
          .select("id,session_id,opened_at,title")
          .eq("class_id", assignment.class_id)
          .order("id"),
      ]);
    const questions = requireData(questionResult);
    const assignmentsBySession = new Map<
      string,
      { id: string; title: string; locked: boolean }[]
    >();
    for (const item of requireData(assignmentResult)) {
      const list = assignmentsBySession.get(item.session_id) ?? [];
      list.push({ id: item.id, title: item.title, locked: !item.opened_at });
      assignmentsBySession.set(item.session_id, list);
    }
    const lessons = requireData(sessionResult).map((s) => ({
      ...s,
      exercises: assignmentsBySession.get(s.id),
      assignmentId:
        s.id === assignment.session_id
          ? id
          : assignmentsBySession.get(s.id)?.[0]?.id,
    }));
    return {
      questions,
      lessons,
      courseTitle: requireData(catalogResult)?.course_name ?? "Khóa học",
      fullLesson:
        assignment.lesson_templates?.template_key === lessonOneTemplateKey &&
        questions.length === 31 &&
        questions.every((q) => q.ui_key),
    };
  },
);


export async function loadClassWorksheet(id: string, includeKey = false) {
  const { db } = await authenticated();
  const result = await db.rpc("read_class_worksheet", { aid: id, include_key: includeKey });
  const data = requireData(result);
  if (data === null) return null;
  const [{ exerciseSchema }, { cleanLessonHtml }] = await Promise.all([
    import("@/features/training/exercises/model"),
    import("./lesson-html"),
  ]);
  const document = exerciseSchema.parse(data);
  for (const part of document.parts) part.html = cleanLessonHtml(part.html, { audio: true });
  return document;
}
