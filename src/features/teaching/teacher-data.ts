import { groupCare } from "./care-summary";
import { cache } from "react";
import { redirect } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import {
  studentDisplayName,
  teacherDisplayName,
} from "@/features/portal/presentation";
import { classAttention, type LearningStatus } from "./attention";
export type TeacherClassSummary = {
  id: string;
  code: string;
  startsOn?: string | null;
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
  homeworkCount: number;
  absenceCount: number;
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
export const loadTeacherWorkspace = cache(readTeacherWorkspace);

async function readTeacherWorkspace(
  view: "dashboard" | "profile" = "dashboard",
) {
  const viewer = await portalViewer();
  if (!viewer.teacher) redirect("/");
  const { db, user, profile, isAdmin, teacherClassIds, managedBranchIds } =
    viewer;
  const allClasses = requireData(
    await db
      .from("classes")
      .select(
        "id,name,branch_id,starts_on,schedule_days,start_time,end_time,archived_at,course_versions(title)",
      )
      .is("deleted_at", null),
  );
  const classes = allClasses.filter(
    (c) =>
      isAdmin ||
      teacherClassIds.includes(c.id) ||
      managedBranchIds.includes(c.branch_id),
  );
  const ids = classes.map((c) => c.id);
  const showActivity = view === "dashboard" && ids.length > 0;
  const [
    enrollments,
    students,
    overviewRows,
    sessions,
    branches,
    catalog,
    classTeachers,
    attendanceSummary,
  ] = await Promise.all([
    ids.length
      ? db
          .from("enrollments")
          .select("id,class_id,student_id,status")
          .in("class_id", ids)
          .then(requireData)
      : [],
    showActivity
      ? db.from("profiles").select("id,full_name,gender").then(requireData)
      : [],
    showActivity &&
    viewer.permissions.includes("grades.view") &&
    viewer.permissions.includes("report.view")
      ? db.rpc("teacher_care_counts", {
          class_ids: classes.filter(c => !c.archived_at).map(c => c.id),
        }).then(requireData)
      : [],
    showActivity
      ? db
          .from("class_sessions")
          .select("id,class_id,starts_at,title,is_vlog")
          .in("class_id", ids)
          .order("number")
          .then(requireData)
      : [],
    showActivity ? db.from("branches").select("id,name").then(requireData) : [],
    ids.length ? db.rpc("class_course_catalog").then(requireData) : [],
    showActivity
      ? db
          .from("class_teachers")
          .select("class_id,teacher_id")
          .in("class_id", ids)
          .then(requireData)
      : [],
    showActivity ? db.rpc("teacher_attendance_summary").then(requireData) : [],
  ]);
  const outcomes: LearningStatus[] = overviewRows
    .filter(row => row.missing > 0)
    .map((row) => ({
      enrollmentId: row.enrollment_id,
      assignmentId: "aggregate",
      status: "not_completed",
    }));
  const summaries: TeacherClassSummary[] = classes.map((c) => {
    const members = enrollments.filter(
      (e) => e.class_id === c.id && e.status === "active",
    );
    const attention = classAttention(
      members.map((e) => e.id),
      outcomes,
      Object.fromEntries(
        attendanceSummary
          .filter((a) => a.class_id === c.id)
          .map((a) => [a.enrollment_id, a.absence_count]),
      ),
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
      startsOn: c.starts_on,
      course: entry?.course_name ?? c.course_versions.title,
      track: entry?.learning_path ?? "—",
      students: members.length,
      days: c.schedule_days.length
        ? c.schedule_days.map((d) => (d === 7 ? "CN" : `T${d + 1}`)).join(" - ")
        : dates.join(" - ") || "—",
      time:
        c.start_time && c.end_time
          ? `${c.start_time.slice(0, 5)}–${c.end_time.slice(0, 5)}`
          : scheduled[0]
            ? time(scheduled[0].starts_at)
            : "—",
      room: branches.find((b) => b.id === c.branch_id)?.name ?? "—",
      ended: Boolean(c.archived_at),
      teacherName:
        classTeachers
          .filter((t) => t.class_id === c.id)
          .map((t) => {
            const p = students.find((s) => s.id === t.teacher_id);
            return p ? teacherDisplayName(p.full_name, p.gender) : undefined;
          })
          .filter(Boolean)
          .join(", ") || "—",
      attention: attention.flagged,
      attentionCount: failed.size,
      homeworkCount: failed.size,
      absenceCount: attention.absentIds.length,
    };
  });
  const active = new Map(summaries.filter(c => !c.ended).map(c => [c.id,c]));
  const counts = new Map(overviewRows.map(row => [row.enrollment_id,row]));
  const missed = new Map(attendanceSummary.map(a => [a.enrollment_id,a.absence_count]));
  const names = new Map(students.map(s => [s.id,s.full_name]));
  const care = groupCare(enrollments.flatMap(e => {
    const group = active.get(e.class_id);
    if (e.status !== "active" || !group) return [];
    const row = counts.get(e.id);
    return [{
      id:e.id, studentId:e.student_id, classId:e.class_id, code:group.code,
      name:studentDisplayName(names.get(e.student_id) ?? "Học viên"),
      missing:row?.missing ?? 0, low:row?.low_scores ?? 0, absences:missed.get(e.id) ?? 0,
    }];
  }));
  const teachingDates = sessions.filter(s => !s.is_vlog && active.has(s.class_id) && s.starts_at)
    .map(s => ({classId:s.class_id, startsAt:s.starts_at, time:time(s.starts_at)}));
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
  return {
    name: teacherDisplayName(profile.full_name, profile.gender),
    phone: profile.phone,
    email: user.email ?? "",
    summaries,
    teachingClassIds: teacherClassIds,
    enrollments,
    care,
    upcoming,
    teachingDates,
  };
}
export type TeacherWorkspace = Awaited<ReturnType<typeof loadTeacherWorkspace>>;
