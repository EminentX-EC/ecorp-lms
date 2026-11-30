import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { NotificationsPage } from "@/features/demo/student-pages";
import { sampleNotices } from "@/features/portal/sample-notices";
export const dynamic = "force-dynamic";
export default async function TeacherNotices() {
  const { teacher } = await portalViewer();
  if (!teacher) redirect("/");
  return (
    <NotificationsPage items={sampleNotices.slice(0, 2)} audience="teacher" />
  );
}
