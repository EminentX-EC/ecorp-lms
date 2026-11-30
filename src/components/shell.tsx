import type { ReactNode } from "react";
import { PortalShell } from "@/features/portal/portal-shell";
export function Shell({
  children,
  name,
  teacher = false,
}: {
  children: ReactNode;
  name: string;
  teacher?: boolean;
}) {
  return (
    <PortalShell name={name} teacher={teacher}>
      {children}
    </PortalShell>
  );
}
