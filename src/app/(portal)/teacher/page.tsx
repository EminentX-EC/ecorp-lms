import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherHome } from "@/features/teaching/teacher-home";
export const dynamic = "force-dynamic";
export default async function TeacherPage() {
  const data = await loadTeacherWorkspace();
  return (
    <TeacherHome
      classes={data.summaries}
      care={data.care}
      upcoming={data.upcoming}
    />
  );
}
