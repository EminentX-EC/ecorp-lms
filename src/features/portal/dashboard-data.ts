import { attendanceOption } from "@/features/attendance/model";
import { lessonDraftKey } from "@/features/learning/draft-progress";
import { studentDisplayName } from "@/features/portal/presentation";
import { redirect } from "next/navigation";
import { z } from "zod";
import { portalViewer, requireData } from "@/lib/data";
export async function loadStudentDashboard(
  view: "dashboard" | "courses" | "profile" = "dashboard",
  classId?: string,
) {
  const { db, user, profile, teacher, isCareStaff } = await portalViewer();
  if (teacher && view !== "profile") redirect("/teacher");
  if (isCareStaff) redirect("/care/information");
  // Course detail/review only needs the requested class. Keep RLS and membership
  // checks in place, and never fetch response bodies/answer scores for navigation.
  const classesQuery = db
    .from("classes")
    .select("id,name,archived_at,course_versions(title)")
    .is("deleted_at", null);
  const enrollmentsQuery = db
    .from("enrollments")
    .select("id,class_id")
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
    infoResult,
    catalogResult,
    sessionsResult,
    progressResult,
    statsResult,
    attendanceResult,
    resets,
  ] = await Promise.all([
    classesQuery,
    enrollmentsQuery,
    needsTasks ? assignmentsQuery : { data: [], error: null },
    needsTasks ? submissionsQuery : { data: [], error: null },
    view === "dashboard"
      ? db.from("published_results").select("*")
      : Promise.resolve({ data: [], error: null }),
    db.rpc("my_student_information"),
    db.rpc("class_course_catalog"),
    sessionsQuery,
    view === "courses"
      ? { data: { statuses: {}, rates: {} }, error: null }
      : db.rpc("student_lesson_progress", {
          include_rates: false,
        }),
    view === "dashboard"
      ? db.rpc("student_dashboard_stats")
      : { data: [], error: null },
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
  const stats = z
    .array(
      z.object({
        classId: z.string(),
        missed: z.number().nullable(),
        averageMissed: z.number().nullable(),
        lessons: z.record(z.string(), z.number()).nullable(),
        averages: z.array(z.number().nullable()).nullable(),
      }),
    )
    .parse(requireData(statsResult));
  const progress = z
    .object({
      statuses: z.record(z.string(), z.string()),
    })
    .parse(requireData(progressResult));
  const published = requireData(publishedResult);
  const name = teacher
    ? profile.full_name
    : studentDisplayName(profile?.full_name ?? "bạn");
  const info = z
    .object({
      classes: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          status: z.string(),
          course: z.string(),
          learning_path: z.string().nullable().optional(),
        }),
      ),
    })
    .parse(requireData(infoResult));
  // An archived class is read-only even if an older enrollment still says active.
  info.classes = info.classes.map((item) => {
    const enrollment = enrollments.find((e) => e.id === item.id);
    const archived = classes.find(
      (c) => c.id === enrollment?.class_id,
    )?.archived_at;
    return archived && item.status === "active"
      ? { ...item, status: "completed" }
      : item;
  });
  const catalog = requireData(catalogResult);
  info.classes = info.classes.filter((c) =>
    enrollments.some(
      (e) => e.id === c.id && classes.some((group) => group.id === e.class_id),
    ),
  );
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
    stats,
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
