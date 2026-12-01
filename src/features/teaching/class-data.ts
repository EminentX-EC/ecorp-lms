import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
import type { TeacherWorkspace } from "./teacher-data";
import type { ClassTab } from "./class-tab-state";
export type TeacherClassData = Pick<
  TeacherWorkspace,
  | "classes"
  | "summaries"
  | "enrollments"
  | "students"
  | "sessions"
  | "assignments"
  | "lessons"
  | "assessments"
  | "published"
  | "policies"
  | "questions"
  | "submissions"
  | "care"
>;
const array = z.array(z.unknown());
const snapshotSchema = z.object({
  classes: array,
  summaries: array,
  enrollments: array,
  students: array,
  sessions: array,
  assignments: array,
  lessons: array,
  assessments: array,
  published: array,
  policies: array,
  questions: array,
  submissions: array,
  care: array,
});
export const loadTeacherClassTab = cache(
  async (
    classId: string,
    tab: ClassTab | "grading",
    enrollmentId?: string,
  ): Promise<TeacherClassData> => {
    const { db } = await authenticated();
    // The database validates teaching/branch/admin scope on every request.
    const snapshot = requireData(
      await db.rpc("teacher_class_panel", {
        cid: classId,
        view_name: tab,
        ...(enrollmentId ? { target_enrollment: enrollmentId } : {}),
      }),
    );
    // The RPC is a versioned internal contract; validate its envelope before rendering.
    const data = snapshotSchema.parse(snapshot) as unknown as TeacherClassData;
    if (!data.summaries.some((c) => c.id === classId)) notFound();
    return data;
  },
);
