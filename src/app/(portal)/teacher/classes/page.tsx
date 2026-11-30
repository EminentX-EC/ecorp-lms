import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherHome } from "@/features/teaching/teacher-home";
export const dynamic = "force-dynamic";
export default async function TeacherClasses({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const tab = (await searchParams).tab;
  const data = await loadTeacherWorkspace();
  return (
    <TeacherHome
      assignmentView={tab === "assignments"}
      classes={data.summaries}
      care={data.care}
      upcoming={data.upcoming}
    />
  );
}
