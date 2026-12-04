import { notFound } from "next/navigation";
import { portalViewer } from "@/lib/data";
import { PortalLink } from "@/features/portal/portal-link";
import { loadTeacherClassTab } from "@/features/teaching/class-data";
import { ClassPanel } from "@/features/teaching/class-panel";
import { ClassTabs, ClassTabContent } from "@/features/teaching/class-tabs";
import { loadClassPanel } from "@/features/teaching/class-panel-action";
export const dynamic = "force-dynamic";
export default async function CareClass({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  if (!(await portalViewer()).isCareStaff) notFound();
  const { id } = await params;
  const { tab: query } = await searchParams;
  const tab = query === "care" ? "care" : "roster";
  const data = await loadTeacherClassTab(id, tab);
  return (
    <div className="profile-page">
      <div className="student-page-heading">
        <PortalLink href="/care">← Danh sách lớp</PortalLink>
        <h1>{data.summaries[0].code}</h1>
      </div>
      <ClassTabs
        classId={id}
        initialTab={tab}
        initialContent={<ClassPanel data={data} classId={id} tab={tab} />}
        loadPanel={loadClassPanel.bind(null, id)}
        allowedTabs={["roster", "care"]}
      >
        <ClassTabContent />
      </ClassTabs>
    </div>
  );
}
