import {loadNoticeFeed} from "@/features/notices/data";
import { loadTeacherWorkspace } from "@/features/teaching/teacher-data";
import { TeacherHome } from "@/features/teaching/teacher-home";
export const dynamic = "force-dynamic";
export default async function TeacherPage({searchParams}: {searchParams: Promise<{tab?: string}>}) {
  const {tab} = await searchParams;
  const [data,notices]=await Promise.all([loadTeacherWorkspace(),loadNoticeFeed("teacher")]);
  return (
    <TeacherHome
      assignmentView={tab === "assignments"}
      notices={notices}
      classes={data.summaries}
      care={data.care}
      upcoming={data.upcoming}
    />
  );
}
