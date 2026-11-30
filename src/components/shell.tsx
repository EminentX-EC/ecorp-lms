import type { ReactNode } from "react";
export function Shell({
  children,
}: {
  children: ReactNode;
  name?: string;
  teacher?: boolean;
}) {
  return <>{children}</>;
}
