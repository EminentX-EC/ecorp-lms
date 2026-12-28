import { cache } from "react";
import { authenticated, requireData, displayDate } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";
export const loadClassNotices = cache(async function loadClassNotices(
  classId?: string,
) {
  if (classId) databaseId.parse(classId);
  const { db } = await authenticated();
  let query = db
    .from("class_notices")
    .select("id,class_id,class_name,author_name,title,body,created_at,source")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(200);
  if (classId) query = query.eq("class_id", classId);
  return requireData(await query).map((n) => ({
    id: n.id,
    classId: n.class_id,
    title: n.title,
    text: n.body,
    tag: `${n.class_name} · ${n.author_name}`,
    source: n.source,
    time: displayDate(n.created_at),
    publishedAt: n.created_at,
  }));
});

export async function studentNoticeFeed(
  rows: Awaited<ReturnType<typeof loadClassNotices>>,
  ids: Set<string>,
  classId?: string,
) {
  const { noticeFeed } = await import("./feed");
  const { newestNotices } = await import("@/features/portal/sample-notices");
  return noticeFeed("student", newestNotices, rows.filter(n => ids.has(n.classId)), classId);
}

/** Same role-scoped feed drives dashboard summaries and their notification menu. */
export const loadNoticeFeed = cache(async function loadNoticeFeed(
  audience: "student" | "teacher",
  classId?: string,
) {
  const { portalViewer } = await import("@/lib/data");
  const { noticeFeed } = await import("./feed");
  const { newestNotices } = await import("@/features/portal/sample-notices");
  const viewer = await portalViewer();
  if (audience === "teacher") {
    if (!viewer.teacher) return [];
    const examples = newestNotices.map((n) => ({
      ...n,
      title: "[Mẫu] " + n.title,
    }));
    if (!classId) return noticeFeed("teacher", examples, []);
    databaseId.parse(classId);
    const group = requireData(
      await viewer.db
        .from("classes")
        .select("id,branch_id")
        .eq("id", classId)
        .maybeSingle(),
    );
    if (
      !group ||
      !(
        viewer.isAdmin ||
        viewer.teacherClassIds.includes(classId) ||
        viewer.managedBranchIds.includes(group.branch_id)
      )
    )
      return [];
    return noticeFeed(
      "teacher",
      examples,
      await loadClassNotices(classId),
      classId,
    );
  }
  const memberships = requireData(
    await viewer.db
      .from("enrollments")
      .select("class_id")
      .eq("student_id", viewer.user.id),
  );
  const ids = new Set(memberships.map((e) => e.class_id));
  return studentNoticeFeed(await loadClassNotices(classId), ids, classId);
});
