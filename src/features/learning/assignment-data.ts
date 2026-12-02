import "server-only";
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
      .select("*,class_sessions(number,title),lesson_templates(template_key)")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!assignment) notFound();
  const group = requireData(
    await db
      .from("classes")
      .select("id,name,branch_id,archived_at")
      .eq("id", assignment.class_id)
      .maybeSingle(),
  );
  if (!group) notFound();
  return { assignment, group };
});

export const loadAssignmentMaterial = cache(async (id: string) => {
  const { db } = await authenticated();
  const { assignment } = await loadAssignmentHeader(id);
  const [questionResult, sessionResult, catalogResult, assignmentResult] =
    await Promise.all([
      db
        .from("assignment_questions")
        .select("*")
        .eq("assignment_id", id)
        .order("position"),
      db
        .from("class_sessions")
        .select("id,number,title")
        .eq("class_id", assignment.class_id)
        .order("number"),
      db.rpc("class_course_catalog"),
      db
        .from("class_assignments")
        .select("id,session_id")
        .eq("class_id", assignment.class_id)
        .order("id"),
    ]);
  const questions = requireData(questionResult);
  const assignments = requireData(assignmentResult);
  const lessons = requireData(sessionResult).map((s) => ({
    ...s,
    assignmentId:
      s.id === assignment.session_id
        ? id
        : assignments.find((a) => a.session_id === s.id)?.id,
  }));
  return {
    questions,
    lessons,
    courseTitle:
      requireData(catalogResult).find((c) => c.class_id === assignment.class_id)
        ?.course_name ?? "Khóa học",
    fullLesson:
      assignment.lesson_templates?.template_key === lessonOneTemplateKey &&
      questions.length === 31 &&
      questions.every((q) => q.ui_key),
  };
});
