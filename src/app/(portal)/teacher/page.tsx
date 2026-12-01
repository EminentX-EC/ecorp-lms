import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherHome } from "@/features/teaching/teacher-home";
export const dynamic = "force-dynamic";
export default async function TeacherPage({searchParams}: {searchParams: Promise<{tab?: string}>}) {
  const {tab} = await searchParams;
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
