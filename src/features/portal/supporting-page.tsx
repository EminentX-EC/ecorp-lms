import {loadClassNotices} from "@/features/notices/data";
import {
  NotificationsPage,
  ResourcesPage,
  SupportPage,
} from "@/features/demo/student-pages";
import { sampleNotices } from "./sample-notices";
export async function SupportingPage({
  kind,
}: {
  kind: "notifications" | "resources" | "support";
}) {
  return (
    <>
      {kind === "notifications" ? (
        <NotificationsPage items={[...await loadClassNotices(), ...sampleNotices]} />
      ) : kind === "resources" ? (
        <ResourcesPage />
      ) : (
        <SupportPage />
      )}
    </>
  );
}
