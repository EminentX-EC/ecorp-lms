import type { NoticeSender } from "@/features/portal/notice-source";
export type NoticeItem = {
  id?: string;
  classId?: string;
  title: string;
  text: string;
  tag: string;
  source: NoticeSender;
  time: string;
  publishedAt: string;
};
/** Inputs have already passed database authorization; apply the requested display scope. */
export function noticeFeed(
  audience: "student" | "teacher",
  system: NoticeItem[],
  classNotices: NoticeItem[],
  classId?: string,
): NoticeItem[] {
  const broadcasts = system.filter(
    (n) => !n.classId && (n.source === "ECORP" || n.source === "Academic Dept"),
  );
  const lessons = classNotices.filter(
    (n) =>
      !!n.classId &&
      ["Teacher", "Academic Dept", "ECORP"].includes(n.source) &&
      (!classId || n.classId === classId),
  );
  return [
    ...broadcasts,
    ...(audience === "student" || classId ? lessons : []),
  ].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function sidebarNoticeTitle(notice: NoticeItem) {
  return notice.classId ? notice.title : notice.title.replace(/^\[Mẫu\]\s*/i, "");
}
