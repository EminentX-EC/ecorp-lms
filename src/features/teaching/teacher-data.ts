import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { portalViewer, requireData } from "@/lib/data";
import { classAttention, type LearningStatus } from "./attention";
export type TeacherClassSummary = {
  id: string;
  code: string;
  course: string;
  track: string;
  students: number;
  days: string;
  time: string;
  room: string;
  ended: boolean;
  teacherName: string;
  attention: boolean;
  attentionCount: number;
};
const day = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "short",
  }).format(new Date(value));
const time = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
export const loadTeacherWorkspace = cache(async () => {
  const viewer = await portalViewer();
  if (!viewer.teacher) redirect("/");
  const { db, user, profile, isAdmin, teacherClassIds, managedBranchIds } =
    viewer;
  const allClasses = requireData(
    await db.from("classes").select("*,course_versions(title,policy_id)"),
  );
  const classes = allClasses.filter(
    (c) =>
      isAdmin ||
      teacherClassIds.includes(c.id) ||
      managedBranchIds.includes(c.branch_id),
  );
  const ids = classes.map((c) => c.id);
  const [
    enrollments,
    students,
    assignments,
    submissions,
    questions,
    lessons,
    assessments,
    published,
    sessions,
    policies,
    branches,
    catalog,
    classTeachers,
  ] = await Promise.all([
    db.from("enrollments").select("*").in("class_id", ids).then(requireData),
    db.from("profiles").select("id,full_name,phone").then(requireData),
    db
      .from("class_assignments")
      .select("*")
      .in("class_id", ids)
      .order("id")
      .then(requireData),
    db
      .from("submissions")
      .select("*,submission_answers(*)")
      .in("class_id", ids)
      .then(requireData),
    db.from("assignment_questions").select("*").then(requireData),
    db.from("lesson_results").select("*").in("class_id", ids).then(requireData),
    db.from("assessment_scores").select("*").then(requireData),
    db.from("published_results").select("*").then(requireData),
    db
      .from("class_sessions")
      .select("*")
      .in("class_id", ids)
      .order("number")
      .then(requireData),
    db.from("grading_policies").select("*").then(requireData),
    db.from("branches").select("*").then(requireData),
    db.rpc("class_course_catalog").then(requireData),
    db
      .from("class_teachers")
      .select("class_id,teacher_id")
      .in("class_id", ids)
      .then(requireData),
  ]);
  const outcomeSchema = z.object({ status: z.string() });
  const outcomes: LearningStatus[] = [];
  const jobs = assignments
    .filter((a) => a.opened_at)
    .flatMap((a) =>
      enrollments
        .filter((e) => e.class_id === a.class_id && e.status === "active")
        .map((e) => ({ a, e })),
    );
  // Keep recalculation requests bounded. Closed assignments never produce warnings.
  for (let i = 0; i < jobs.length; i += 8) {
    const batch = await Promise.all(
      jobs.slice(i, i + 8).map(async ({ a, e }) => ({
        enrollmentId: e.id,
        assignmentId: a.id,
        status: outcomeSchema.parse(
          requireData(
            await db.rpc("assignment_progress", { aid: a.id, eid: e.id }),
          ),
        ).status,
      })),
    );
    outcomes.push(...batch);
  }
  // Read derived scores/publication after progress refresh, which may recalculate expired work.
  const refreshed = jobs.length
    ? await Promise.all([
        db
          .from("lesson_results")
          .select("*")
          .in("class_id", ids)
          .then(requireData),
        db.from("published_results").select("*").then(requireData),
      ])
    : ([lessons, published] as const);
  const summaries: TeacherClassSummary[] = classes.map((c) => {
    const members = enrollments.filter(
      (e) => e.class_id === c.id && e.status === "active",
    );
    const attention = classAttention(
      members.map((e) => e.id),
      outcomes,
    );
    const scheduled = sessions.filter((s) => s.class_id === c.id);
    const dates = [...new Set(scheduled.map((s) => day(s.starts_at)))];
    const entry = catalog.find((v) => v.class_id === c.id);
    const failed = new Set(
      outcomes
        .filter(
          (o) =>
            o.status === "not_completed" &&
            members.some((e) => e.id === o.enrollmentId),
        )
        .map((o) => o.enrollmentId),
    );
    return {
      id: c.id,
      code: c.name,
      course: entry?.course_name ?? c.course_versions.title,
      track: entry?.learning_path ?? "—",
      students: members.length,
      days: dates.join(" · ") || "—",
      time: scheduled[0] ? time(scheduled[0].starts_at) : "—",
      room: branches.find((b) => b.id === c.branch_id)?.name ?? "—",
      ended: Boolean(c.archived_at),
      teacherName:
        classTeachers
          .filter((t) => t.class_id === c.id)
          .map((t) => students.find((s) => s.id === t.teacher_id)?.full_name)
          .filter(Boolean)
          .join(", ") || "—",
      attention: attention.flagged,
      attentionCount: failed.size,
    };
  });
  const care = enrollments
    .filter(
      (e) =>
        e.status === "active" &&
        outcomes.some(
          (o) => o.enrollmentId === e.id && o.status === "not_completed",
        ),
    )
    .map((e) => ({
      id: e.id,
      classId: e.class_id,
      name:
        students.find((s) => s.id === e.student_id)?.full_name ?? "Học viên",
      note: "Bài tập chưa hoàn thành",
    }));
  const upcoming = sessions
    .filter(
      (s) =>
        new Date(s.starts_at).getTime() >= Date.now() &&
        summaries.some((c) => c.id === s.class_id && !c.ended),
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 3)
    .map((s) => ({
      id: s.id,
      classId: s.class_id,
      title: s.title,
      className: summaries.find((c) => c.id === s.class_id)!.code,
      startsAt: s.starts_at,
    }));
  const activeIds = new Set(
    enrollments.filter((e) => e.status === "active").map((e) => e.id),
  );
  const pending = submissions.filter(
    (s) =>
      activeIds.has(s.enrollment_id) &&
      s.submission_answers.some((a) => a.earned_points === null),
  ).length;
  return {
    name: profile.full_name,
    phone: profile.phone,
    email: user.email ?? "",
    classes,
    summaries,
    enrollments,
    students,
    assignments,
    submissions,
    questions,
    lessons: refreshed[0],
    assessments,
    published: refreshed[1],
    sessions,
    policies,
    care,
    upcoming,
    pending,
    outcomes,
  };
});
export type TeacherWorkspace = Awaited<ReturnType<typeof loadTeacherWorkspace>>;
