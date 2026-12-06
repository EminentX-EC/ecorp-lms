import { PortalLink } from "@/features/portal/portal-link";
import { notFound } from "next/navigation";
import { loadStudentDashboard } from "@/features/portal/dashboard-data";
import { AssignmentNavigation } from "@/features/learning/assignment-navigation";
import {
  cleanLessonHtml,
  legacyLessonHtml,
} from "@/features/learning/lesson-html";
import { authenticated, requireData } from "@/lib/data";
import { databaseId } from "@/lib/identifiers";

export default async function LessonContent({
  params,
}: {
  params: Promise<{ id: string; sessionId: string }>;
}) {
  const { id, sessionId } = await params;
  if (
    !databaseId.safeParse(id).success ||
    !databaseId.safeParse(sessionId).success
  )
    notFound();
  const { db } = await authenticated();
  const [data, content] = await Promise.all([
    loadStudentDashboard("courses", id),
    db.rpc("student_lesson_document", { cid: id, sid: sessionId }),
  ]);
  const course = data.courses.find((item) => item.id === id);
  const session = course?.sessions.find((item) => item.id === sessionId);
  if (!course || !session) notFound();
  const html = cleanLessonHtml(
    requireData(content) ?? legacyLessonHtml(course.title, session.number),
  );
  const tasks = data.tasks.filter((task) => task.sessionId === session.id);
  const firstTask = tasks.find((task) => task.status !== "locked") ?? tasks[0];
  return (
    <div className="assignment-page assignment-player lesson-content-page">
      <AssignmentNavigation
        courseId={course.id}
        courseTitle={course.title}
        className={course.name}
        sessionId={session.id}
        number={session.number}
        title={session.title}
        lessons={course.sessions}
        active="content"
        assignmentId={firstTask?.id}
      />
      <article className="lesson-editor-card lesson-reading">
        {html ? (
          <div
            className="lesson-rich-text"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <p>Chưa có nội dung bài học.</p>
        )}
        {tasks.length > 0 && (
          <div className="lesson-content-footer">
            {tasks.map((task) => (
              <PortalLink
                key={task.id}
                className="portal-lesson-button"
                href={`/assignments/${task.id}`}
              >
                {task.status === "locked"
                  ? "Xem trạng thái bài tập"
                  : task.submitted
                    ? "Xem bài làm"
                    : "Làm bài tập"}
              </PortalLink>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
