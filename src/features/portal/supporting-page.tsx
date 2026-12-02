import {loadNoticeFeed} from "@/features/notices/data";
import {
  NotificationsPage,
  ResourcesPage,
  SupportPage,
} from "@/features/demo/student-pages";
export async function SupportingPage({
  kind,
}: {
  kind: "notifications" | "resources" | "support";
}) {
  return (
    <>
      {kind === "notifications" ? (
        <NotificationsPage items={await loadNoticeFeed("student")} />
      ) : kind === "resources" ? (
        <ResourcesPage />
      ) : (
        <SupportPage />
      )}
    </>
  );
}
