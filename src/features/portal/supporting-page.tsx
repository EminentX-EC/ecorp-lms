import { portalViewer } from "@/lib/data";
import { redirect } from "next/navigation";
import { loadNoticeFeed } from "@/features/notices/data";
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
  if ((await portalViewer()).isCareStaff) redirect("/care");
  return (
    <>
      {kind === "notifications" ? (
        <NotificationsPage items={await loadNoticeFeed("student")} />
      ) : kind === "resources" ? (
        <ResourcesPage />
      ) : (
        <SupportPage live />
      )}
    </>
  );
}
