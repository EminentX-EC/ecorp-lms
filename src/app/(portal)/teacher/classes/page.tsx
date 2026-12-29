import { loadClassOptions } from "@/features/classes/data";
import { portalViewer } from "@/lib/data";
import { loadNoticeFeed } from "@/features/notices/data";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherHome } from "@/features/teaching/teacher-home";
export const dynamic = "force-dynamic";
export default async function TeacherClasses({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const viewer = await portalViewer();
  const { tab } = await searchParams;
  const [data, notices, options] = await Promise.all([
    loadTeacherWorkspace(),
    loadNoticeFeed("teacher"),
    loadClassOptions(),
  ]);
  return (
    <TeacherHome
      management={viewer.isAdmin || viewer.managedBranchIds.length > 0}
      assignmentView={tab === "assignments"}
      options={options}
      viewerId={viewer.user.id}
      assignmentHref={
        viewer.isAdmin
          ? "/admin/training/assignments"
          : "/teacher/classes?tab=assignments"
      }
      notices={notices}
      classes={data.summaries}
      care={data.care}
      teachingDates={data.teachingDates}
    />
  );
}
