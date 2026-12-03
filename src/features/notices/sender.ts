import type { NoticeSender } from "@/features/portal/notice-source";
/** Display preview only; the database independently snapshots sender identity. */
export function noticeSender(viewer: {
  isAdmin: boolean;
  managedBranchIds: readonly string[];
  teacherClassIds: readonly string[];
}): NoticeSender | null {
  return viewer.isAdmin
    ? "ECORP"
    : viewer.managedBranchIds.length
      ? "Academic Dept"
      : viewer.teacherClassIds.length
        ? "Teacher"
        : null;
}
export function noticeHref(
  notice: { source: NoticeSender; classId?: string },
  audience: "student" | "teacher",
) {
  return `${audience === "student" ? "/notifications" : "/teacher/notifications"}?source=${encodeURIComponent(notice.source)}${notice.classId ? `&class=${encodeURIComponent(notice.classId)}` : ""}`;
}
