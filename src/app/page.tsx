import { redirect } from "next/navigation";
import { StudentDashboard } from "@/features/portal/student-dashboard";
import { z } from "zod";
import { authenticated, requireData } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function StudentPage() {
  const { db, user } = await authenticated();
  const [
    profileResult,
    classesResult,
    enrollmentsResult,
    assignmentsResult,
    submissionsResult,
    publishedResult,
    teacherResult,
    managerResult,
  ] = await Promise.all([
    db.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    db.from("classes").select("*, course_versions(title, policy_id)"),
    db.from("enrollments").select("*").eq("student_id", user.id),
    db.from("class_assignments").select("*"),
    db
      .from("submissions")
      .select("*, submission_answers(earned_points)")
      .order("submitted_at", { ascending: false }),
    db.from("published_results").select("*"),
    db.from("class_teachers").select("*").eq("teacher_id", user.id),
    db.from("branch_managers").select("*").eq("manager_id", user.id),
  ]);
  const profile = requireData(profileResult);
  const enrollments = requireData(enrollmentsResult);
  const classes = requireData(classesResult).filter((c) =>
    enrollments.some((e) => e.class_id === c.id),
  );
  const published = requireData(publishedResult);
  const admin =
    requireData(
      await db.from("platform_admins").select("user_id").eq("user_id", user.id),
    ).length > 0;
  const teacher =
    admin ||
    requireData(teacherResult).length > 0 ||
    requireData(managerResult).length > 0;
  if (teacher) redirect("/teacher");
  const name = profile?.full_name ?? "bạn";
  const info = z
    .object({
      classes: z.array(
        z.object({ id: z.string(), status: z.string(), course: z.string() }),
      ),
    })
    .parse(requireData(await db.rpc("my_student_information")));
  const catalog = requireData(await db.rpc("class_course_catalog"));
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
    new Set(
      info.classes.filter((c) => c.status === "completed").map((c) => c.course),
    ),
  );
  return (
    <StudentDashboard
      name={name}
      teacher={teacher}
      courses={activeClasses.map((c) => ({
        id: c.id,
        name: c.name,
        title:
          catalog.find((v) => v.class_id === c.id)?.course_name ??
          c.course_versions.title,
        path:
          catalog.find((v) => v.class_id === c.id)?.learning_path ?? undefined,
      }))}
      tasks={assignments.map((a) => ({
        id: a.id,
        title: a.title,
        submitted: submissions.some((s) => s.assignment_id === a.id),
      }))}
      scores={published
        .filter((p) => enrollments.some((e) => e.id === p.enrollment_id))
        .map((p) => ({
          id: p.enrollment_id,
          name:
            classes.find((c) =>
              enrollments.some(
                (e) => e.id === p.enrollment_id && e.class_id === c.id,
              ),
            )?.name || "Lớp học",
          score: p.overall,
        }))}
      completed={completed}
      submitted={submissions.length}
      total={assignments.length}
    />
  );
}
