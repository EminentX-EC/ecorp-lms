import { notFound } from "next/navigation";
import { portalViewer, requireData } from "@/lib/data";
import { PortalLink } from "@/features/portal/portal-link";
import { z } from "zod";
export const dynamic = "force-dynamic";
export default async function CareHome() {
  const v = await portalViewer();
  if (!v.isCareStaff) notFound();
  const classes = z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        course: z.string(),
        branch: z.string(),
        students: z.number(),
      }),
    )
    .parse(requireData(await v.db.rpc("care_class_list")));
  return (
    <div className="profile-page">
      <section className="teacher-card portal-table-card care-roster">
        <div className="student-page-heading">
          <div>
            <h1>Danh sách & CSHV</h1>
          </div>
        </div>
        <div className="portal-table-frame">
          <table className="portal-table portal-table--named">
            <thead>
              <tr>
                <th>Lớp</th>
                <th>Khóa học</th>
                <th>Cơ sở</th>
                <th>Học viên</th>
                <th>Chăm sóc</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((c) => (
                <tr key={c.id}>
                  <th>
                    <PortalLink href={`/care/classes/${c.id}`}>
                      {c.name}
                    </PortalLink>
                  </th>
                  <td>{c.course}</td>
                  <td>{c.branch}</td>
                  <td>{c.students}</td>
                  <td>
                    <PortalLink href={`/care/classes/${c.id}?tab=care`}>
                      CSHV
                    </PortalLink>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!classes.length && (
          <p className="live-empty">Chưa có lớp trong phạm vi phụ trách.</p>
        )}
      </section>
    </div>
  );
}
