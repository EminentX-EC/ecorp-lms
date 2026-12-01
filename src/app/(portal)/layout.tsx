import { portalViewer } from "@/lib/data";
import { teacherDisplayName } from "@/features/portal/presentation";
import { PortalShell } from "@/features/portal/portal-shell";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, teacher } = await portalViewer();
  return (
    <PortalShell
      name={
        teacher
          ? teacherDisplayName(profile.full_name, profile.gender)
          : profile.full_name
      }
      teacher={teacher}
    >
      {children}
    </PortalShell>
  );
}
