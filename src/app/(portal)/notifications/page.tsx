import { loadNoticeFeed } from "@/features/notices/data";
import { noticeFilters } from "@/features/notices/filters";
import { NotificationsPage } from "@/features/demo/student-pages";
import { authenticated, requireData } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ source?: string; class?: string; notice?: string }>;
}) {
  const query = await searchParams;
  const { source, classId } = noticeFilters(query);
  const { db, user } = await authenticated();
  const items = await loadNoticeFeed("student", classId);
  const keys = items.map((n) => n.id ?? "system:" + n.publishedAt);
  const read = new Set(
    keys.length
      ? requireData(
          await db
            .from("student_notice_reads")
            .select("notice_key")
            .eq("student_id", user.id)
            .in("notice_key", keys),
        ).map((row) => row.notice_key)
      : [],
  );
  const initialRead = keys.flatMap((key, i) => (read.has(key) ? [i] : []));
  const selected = keys.indexOf(query.notice ?? "");
  return (
    <NotificationsPage
      key={JSON.stringify([classId, source, selected, keys])}
      items={items}
      initialSource={source}
      initialSelected={selected < 0 ? null : selected}
      initialRead={initialRead}
      noticeKeys={keys}
    />
  );
}
