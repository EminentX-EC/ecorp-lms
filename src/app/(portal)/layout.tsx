import { portalViewer } from "@/lib/data";
import { PortalShell } from "@/features/portal/portal-shell";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, teacher } = await portalViewer();
  return (
    <PortalShell name={profile.full_name} teacher={teacher}>
      {children}
    </PortalShell>
  );
}
