import { studentDisplayName } from "@/features/portal/presentation";
import { overviewSchema, type ClassOverviewData } from "./overview-model";

import { client } from "@v2/session";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireData, portalViewer } from "@/lib/data";
import type { Tables } from "@/lib/database.types";
import type { TeacherClassSummary } from "./teacher-data";
import type { ClassTab } from "./class-tab-state";
export type TeacherClassData = {
  classes: (Tables<"classes"> & {
    course_versions: Pick<Tables<"course_versions">, "title" | "policy_id">;
  })[];
  summaries: TeacherClassSummary[];
  enrollments: Tables<"enrollments">[];
  sessions: Tables<"class_sessions">[];
  assignments: Tables<"class_assignments">[];
  lessons: Tables<"lesson_results">[];
  assessments: Tables<"assessment_scores">[];
  published: Tables<"published_results">[];
  policies: Tables<"grading_policies">[];
  questions: Tables<"assignment_questions">[];
  submissions: (Tables<"submissions"> & {
    submission_answers: Tables<"submission_answers">[];
  })[];
  care: { id: string; classId: string; name: string; note: string }[];
  permissions?: string[];
  overview?: ClassOverviewData;
  students: (Pick<
    Tables<"profiles">,
    "id" | "full_name" | "phone" | "gender" | "birth_year"
  > & {
    displayName: string;
    email?: string | null;
    parent_name?: string | null;
    parent_phone?: string | null;
  })[];
  submittedLessonScores?: Pick<Tables<"lesson_results">, "enrollment_id" | "session_id" | "score">[];
  lessonCompletions?: {
    enrollment_id: string;
    session_id: string;
    value: 0 | 1 | null;
  }[];
  attendanceFeedback?: {
    enrollment_id: string;
    session_id: string;
    teacher_rating: number;
    ecorp_rating: number;
  }[];
  assignmentCounts?: { total: number; submitted: number; pending: number };
  attendance: {
    enrollment_id: string;
    session_id: string;
    status: "present" | "absent" | "pending" | "vlog";
  }[];
  attendanceWindows: {
    id: string;
    class_id: string;
    session_id: string;
    opened_at: string;
    closes_at: string;
    closed_at: string | null;
    cancelled: boolean;
  }[];
};
const array = z.array(z.unknown());
const snapshotSchema = z.object({
  permissions: z.array(z.string()).optional(),
  overview: overviewSchema.optional(),
  submittedLessonScores: array.optional(),
  lessonCompletions: array.optional(),
  attendanceFeedback: array.optional(),
  assignmentCounts: z
    .object({ total: z.number(), submitted: z.number(), pending: z.number() })
    .optional(),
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
  attendance: array,
  attendanceWindows: array,
});
const readPanel = async (
  classId: string,
  tab: ClassTab | "grading",
  enrollmentId?: string,
): Promise<TeacherClassData> => {
  const v = await portalViewer();
  if (v.isCareStaff && tab !== "roster" && tab !== "care") notFound();
  const { db } = v;
  const snapshot = requireData(
    v.isCareStaff
      ? await db.rpc("care_class_panel", { cid: classId })
      : await db.rpc("teacher_class_panel", {
          cid: classId,
          view_name: tab,
          ...(enrollmentId ? { target_enrollment: enrollmentId } : {}),
        }),
  );
  // The RPC is a versioned internal contract; validate its envelope before rendering.
  const data = snapshotSchema.parse(snapshot) as unknown as TeacherClassData;
  if (!data.summaries.some((c) => c.id === classId)) notFound();
  data.students = data.students.map((student) => ({
    ...student,
    displayName: studentDisplayName(student.full_name),
  }));
  data.care = data.care.map((entry) => ({
    ...entry,
    name: studentDisplayName(entry.name),
  }));
  data.summaries = data.summaries.map((group) => {
    const course = data.classes.find((c) => c.id === group.id);
    return {
      ...group,
      days: course?.schedule_days?.length
        ? course.schedule_days
            .map((d) => (d === 7 ? "CN" : `T${d + 1}`))
            .join(" - ")
        : group.days,
      time:
        course?.start_time && course.end_time
          ? `${course.start_time.slice(0, 5)}–${course.end_time.slice(0, 5)}`
          : group.time,
    };
  });
  for (const e of data.enrollments) {
    if (e.status !== "active" || data.care.some((c) => c.id === e.id)) continue;
    if (
      data.attendance.filter(
        (a) => a.enrollment_id === e.id && a.status === "absent",
      ).length >= 2
    )
      data.care.push({
        id: e.id,
        classId,
        name:
          data.students.find((s) => s.id === e.student_id)?.displayName ??
          "Học viên",
        note: "Nghỉ từ 2 buổi",
      } as TeacherClassData["care"][number]);
  }
  return data;
};

export async function loadTeacherClassTab(
  classId: string,
  tab: ClassTab | "grading",
  enrollmentId?: string,
  fresh = false,
) {
  const v = await portalViewer();
  return client.fetchQuery({
    queryKey: ["class", v.user.id, classId, tab, enrollmentId],
    queryFn: () => readPanel(classId, tab, enrollmentId),
    retry: false,
    staleTime: fresh || tab === "grades" || tab === "attendance" ? 0 : 45000,
  });
}
