import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { PortalLink } from "@/features/portal/portal-link";
import { loadClassOptions } from "@/features/classes/data";
import { BookOpen, Eye } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function AssignmentCatalog() {
  const v = await portalViewer();
  if (!v.isAdmin) notFound();
  const [templates, assignments, options] = await Promise.all([
    v.db
      .from("lesson_templates")
      .select("id,title,course_version_id,template_key")
      .order("title")
      .then(requireData),
    v.db
      .from("class_assignments")
      .select("id,template_id,class_id")
      .then(requireData),
    loadClassOptions(),
  ]);
  return (
    <div className="profile-page">
      <div className="student-page-heading">
        <span className="student-page-symbol">
          <BookOpen />
        </span>
        <div>
          <h1>Bài tập khóa học</h1>
          <p>Danh mục bài tập theo khóa học.</p>
        </div>
      </div>
      <section className="teacher-card portal-table-card">
        <div
          className="portal-table-scroll portal-table-frame"
          tabIndex={0}
          role="region"
          aria-label="Danh mục bài tập; cuộn ngang"
        >
          <table
            className="portal-table portal-table--named"
            style={{ minWidth: 700 }}
          >
            <thead>
              <tr>
                <th>Khóa học</th>
                <th>Bài tập</th>
                <th>Lộ trình</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((t) => {
                const course = options?.versions.find(
                    (c) => c.id === t.course_version_id,
                  ),
                  a = assignments.find((a) => a.template_id === t.id);
                return (
                  <tr key={t.id}>
                    <th scope="row">{course?.name ?? "—"}</th>
                    <td>{t.title}</td>
                    <td>{course?.track ?? "—"}</td>
                    <td>
                      {a ? (
                        <PortalLink
                          className="portal-round-arrow"
                          href={`/teacher/assignments/${a.id}/preview`}
                          aria-label={`Xem ${t.title}`}
                        >
                          <Eye size={17} />
                        </PortalLink>
                      ) : (
                        <button type="button" disabled aria-label="Xem bài tập">
                          <Eye size={17} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!templates.length && (
          <p className="live-empty">Chưa có bài tập trong danh mục.</p>
        )}
      </section>
    </div>
  );
}
