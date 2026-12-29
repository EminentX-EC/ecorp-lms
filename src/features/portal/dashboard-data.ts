import { attendanceOption } from "@/features/attendance/model";
import { lessonDraftKey } from "@/features/learning/draft-progress";
import { studentDisplayName } from "@/features/portal/presentation";
import { redirect } from "next/navigation";
import { z } from "zod";
import { portalViewer, requireData } from "@/lib/data";
import { client } from "@v2/session";

export async function loadStudentStats() {
  const { db } = await portalViewer();
  return z
    .array(
      z.object({
        classId: z.string(),
        missed: z.number().nullable(),
        vlogs: z.number().default(0),
        averageMissed: z.number().nullable(),
        lessons: z.record(z.string(), z.number()).nullable(),
        averages: z.array(z.number().nullable()).nullable(),
      }),
    )
    .parse(requireData(await db.rpc("student_dashboard_stats")));
}

export async function loadStudentDashboard(
  view: "dashboard" | "courses" | "profile" = "dashboard",
  classId?: string,
) {
  const { db, user, profile, teacher, isCareStaff } = await portalViewer();
  if (teacher && view !== "profile") redirect("/teacher");
  if (isCareStaff) redirect("/care/information");
  // Course detail/review only needs the requested class. Keep RLS and membership
  // checks in place, and never fetch response bodies/answer scores for navigation.
  // Cache reference data only. Recheck membership, attempts, grades and attendance every refresh.
  function reference<T extends { error: unknown }>(key: string, query: PromiseLike<T>) {
    return client.fetchQuery({
      queryKey: ["summary", user.id, "student", key, classId ?? null],
      queryFn: async () => {
        const result = await query;
        if (result.error) throw result.error;
        return result;
      },
      staleTime: 180000,
      retry: false,
    });
  }
  const classesQuery = db
    .from("classes")
    .select("id,name,archived_at,course_versions(title)")
    .is("deleted_at", null);
  const enrollmentsQuery = db
    .from("enrollments")
    .select("id,class_id,status")
    .eq("student_id", user.id);
  const assignmentsQuery = db
    .from("class_assignments")
    .select("id,class_id,session_id,title,due_at,opened_at");
  const submissionsQuery = db
    .from("submissions")
    .select("id,assignment_id,enrollment_id");
  const needsTasks = view !== "courses" || Boolean(classId);
  const sessionsQuery = db
    .from("class_sessions")
    .select("id,class_id,number,title")
    .order("number");
  if (classId) {
    classesQuery.eq("id", classId);
    enrollmentsQuery.eq("class_id", classId);
    assignmentsQuery.eq("class_id", classId);
    submissionsQuery.eq("class_id", classId);
    sessionsQuery.eq("class_id", classId);
  }
  const [
    classesResult,
    enrollmentsResult,
    assignmentsResult,
    submissionsResult,
    publishedResult,
    catalogResult,
    sessionsResult,
    progressResult,
    attendanceResult,
    resets,
  ] = await Promise.all([
    reference("classes", classesQuery),
    enrollmentsQuery,
    needsTasks ? assignmentsQuery : { data: [], error: null },
    needsTasks ? submissionsQuery : { data: [], error: null },
    view === "dashboard"
      ? db.from("published_results").select("*")
      : Promise.resolve({ data: [], error: null }),
    reference("catalog", db.rpc("class_course_catalog")),
    reference("sessions", sessionsQuery),
    view === "courses"
      ? { data: { statuses: {}, rates: {} }, error: null }
      : db.rpc("student_lesson_progress", {
          include_rates: false,
        }),
    view === "dashboard" ? db.rpc("student_attendance_options") : null,
    view === "dashboard"
      ? db
          .from("homework_reset_history")
          .select("assignment_id,request_id,enrollment_id")
          .order("reset_at", { ascending: false })
      : null,
  ]);
  const attendance = z
    .array(attendanceOption)
    .safeParse(attendanceResult?.data);
  const enrollments = requireData(enrollmentsResult);
  const classes = requireData(classesResult).filter((c) =>
    enrollments.some((e) => e.class_id === c.id),
  );
  const progress = z
    .object({
      statuses: z.record(z.string(), z.string()),
    })
    .parse(requireData(progressResult));
  const published = requireData(publishedResult);
  const name = teacher
    ? profile.full_name
    : studentDisplayName(profile?.full_name ?? "bạn");
  const catalog = requireData(catalogResult);
  const info = { classes: enrollments.flatMap(e => {
    const group = classes.find(c => c.id === e.class_id);
    if (!group) return [];
    const entry = catalog.find(v => v.class_id === e.class_id);
    return [{
      id: e.id, name: group.name,
      course: entry?.course_name ?? group.course_versions.title,
      learning_path: entry?.learning_path,
      status: group.archived_at && e.status === "active" ? "completed" : e.status,
    }];
  }) };
  const activeClasses = classes.filter((c) =>
    enrollments.some(
      (e) =>
        e.class_id === c.id &&
        info.classes.some((i) => i.id === e.id && i.status === "active"),
    ),
  );
  const assignments = requireData(assignmentsResult).filter((a) =>
    activeClasses.some((c) => c.id === a.class_id),
  );
  const submissions = requireData(submissionsResult).filter(
    (s) =>
      enrollments.some((e) => e.id === s.enrollment_id) &&
      assignments.some((a) => a.id === s.assignment_id),
  );
  const completed = Array.from(
    new Map(
      info.classes
        .filter((c) => c.status === "completed")
        .map((c) => [
          `${c.learning_path}:${c.course}`,
          { title: c.course, path: c.learning_path ?? null, className: c.name },
        ]),
    ).values(),
  );
  const sessions = requireData(sessionsResult).filter((s) =>
    activeClasses.some((c) => c.id === s.class_id),
  );
  const taskProgress = assignments.map((a) => {
    const status = !a.opened_at
      ? "locked"
      : (progress.statuses[a.id] ?? "open");
    return {
      id: a.id,
      classId: a.class_id,
      sessionId: a.session_id,
      title: a.title,
      status,
      dueAt: a.due_at,
      draftKey: Array.isArray(resets?.data)
        ? lessonDraftKey(
            user.id,
            a.id,
            resets.data.find(
              (r) =>
                r.assignment_id === a.id &&
                enrollments.some((e) => e.id === r.enrollment_id),
            )?.request_id,
          )
        : null,
      submitted: submissions.some((s) => s.assignment_id === a.id),
    };
  });
  return {
    name,
    attendance: attendance.success ? attendance.data : null,
    userId: user.id,
    teacher,
    email: user.email ?? "",
    phone: profile.phone,
    studentClasses: info.classes.map((c) => ({
      ...c,
      classId: enrollments.find((e) => e.id === c.id)?.class_id,
    })),
    courses: activeClasses.map((c) => ({
      id: c.id,
      name: c.name,
      title:
        catalog.find((v) => v.class_id === c.id)?.course_name ??
        c.course_versions.title,
      path:
        catalog.find((v) => v.class_id === c.id)?.learning_path ?? undefined,
      sessions: sessions
        .filter((s) => s.class_id === c.id)
        .map((s) => ({ id: s.id, number: s.number, title: s.title })),
      completedLessons: sessions.filter(
        (s) =>
          s.class_id === c.id &&
          taskProgress.some((t) => t.sessionId === s.id) &&
          taskProgress
            .filter((t) => t.sessionId === s.id)
            .every((t) => t.status === "completed"),
      ).length,
    })),
    tasks: taskProgress,
    scores: published
      .filter((p) => enrollments.some((e) => e.id === p.enrollment_id))
      .map((p) => ({
        ...p,
        classId: enrollments.find((e) => e.id === p.enrollment_id)!.class_id,
        lessons: z
          .array(z.object({ number: z.number(), score: z.number().nullable() }))
          .parse(p.lesson_scores),
      })),
    completed,
  };
}
