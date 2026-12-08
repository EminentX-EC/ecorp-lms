import { redirect } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { loadNoticeFeed } from "@/features/notices/data";
import { TeacherDashboard } from "@/features/teaching/teacher-dashboard";
import { loadTeacherDashboard } from "@/features/teaching/teacher-dashboard-data";

export const dynamic = "force-dynamic";

export default async function TeacherPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [viewer, { tab }] = await Promise.all([portalViewer(), searchParams]);
  if (!viewer.teacher) redirect("/");
  if (!viewer.isTeachingStaff || tab === "assignments")
    redirect(
      tab === "assignments"
        ? "/teacher/classes?tab=assignments"
        : "/teacher/classes",
    );

  const [data, notices] = await Promise.all([
    loadTeacherDashboard(),
    loadNoticeFeed("teacher"),
  ]);
  return <TeacherDashboard data={data} notices={notices} />;
}
