import { redirect } from "next/navigation";
import { z } from "zod";
import { portalViewer, requireData } from "@/lib/data";
export async function loadStudentDashboard(
  view: "dashboard" | "courses" | "profile" = "dashboard",
) {
  const { db, user, profile, teacher } = await portalViewer();
  if (teacher && view !== "profile") redirect("/teacher");
  const [
    classesResult,
    enrollmentsResult,
    assignmentsResult,
    submissionsResult,
    publishedResult,
    infoResult,
    catalogResult,
    sessionsResult,
  ] = await Promise.all([
    db.from("classes").select("*, course_versions(title, policy_id)"),
    db.from("enrollments").select("*").eq("student_id", user.id),
    db.from("class_assignments").select("*"),
    db
      .from("submissions")
      .select("*, submission_answers(earned_points)")
      .order("submitted_at", { ascending: false }),
    view === "dashboard"
      ? db.from("published_results").select("*")
      : Promise.resolve({ data: [], error: null }),
    db.rpc("my_student_information"),
    db.rpc("class_course_catalog"),
    db.from("class_sessions").select("*").order("number"),
  ]);
  const enrollments = requireData(enrollmentsResult);
  const classes = requireData(classesResult).filter((c) =>
    enrollments.some((e) => e.class_id === c.id),
  );
  const published = requireData(publishedResult);
  const name = profile?.full_name ?? "bạn";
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
  const catalog = requireData(catalogResult);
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
  const taskProgress = await Promise.all(
    assignments.map(async (a) => {
      const enrollment = enrollments.find((e) => e.class_id === a.class_id)!;
      const progress = z.object({ status: z.string() }).parse(
        requireData(
          await db.rpc("assignment_progress", {
            aid: a.id,
            eid: enrollment.id,
          }),
        ),
      );
      return {
        id: a.id,
        classId: a.class_id,
        sessionId: a.session_id,
        title: a.title,
        status: progress.status,
        dueAt: a.due_at,
        submitted: submissions.some((s) => s.assignment_id === a.id),
      };
    }),
  );
  return {
    name,
    teacher,
    email: user.email ?? "",
    phone: profile.phone,
    studentClasses: info.classes,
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
