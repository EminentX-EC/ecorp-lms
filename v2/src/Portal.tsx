import { ContentLoader, LoadingScreen } from "@/components/loading";
import { useEffect, useState } from "react";
import { PortalShell } from "@/features/portal/portal-shell";
import { useQuery } from "@tanstack/react-query";
import { useAddress } from "./navigation";
import type { Role } from "./roles";
import { load } from "./loadPage";
import "@/features/portal/ui-theme.css";
async function page(address: string) {
  const url = new URL(address, location.origin);
  const path = url.pathname;
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  if (path === "/") return (await import("@/app/(portal)/page")).default();
  if (path === "/admin")
    return (await import("@/app/(portal)/admin/page")).default();
  if (path === "/care")
    return (await import("@/app/(portal)/care/page")).default();
  const group = path.match(/^\/care\/classes\/([\da-f-]{36})$/i);
  if (group)
    return (await import("@/app/(portal)/care/classes/[id]/page")).default({
      params: Promise.resolve({ id: group[1] }),
      searchParams,
    });
  if (path === "/care/information")
    return (await import("@/app/(portal)/care/information/page")).default();
  if (path === "/admin/information")
    return (await import("@/app/(portal)/admin/information/page")).default();
  if (path === "/courses")
    return (await import("@/app/(portal)/courses/page")).default();
  if (path === "/notifications")
    return (await import("@/app/(portal)/notifications/page")).default({
      searchParams,
    });
  if (path === "/information")
    return (await import("@/app/(portal)/information/page")).default();
  if (path === "/support")
    return (await import("@/app/(portal)/support/page")).default();
  if (path === "/resources")
    return (await import("@/app/(portal)/resources/page")).default();
  if (path === "/admin/settings")
    return (await import("@/app/(portal)/admin/settings/page")).default();
  const course = path.match(
    /^\/courses\/([\da-f-]{36})(?:\/lessons\/([\da-f-]{36}))?$/i,
  );
  if (course?.[2])
    return (
      await import("@/app/(portal)/courses/[id]/lessons/[sessionId]/page")
    ).default({
      params: Promise.resolve({ id: course[1], sessionId: course[2] }),
    });
  if (course)
    return (await import("@/app/(portal)/courses/[id]/page")).default({
      params: Promise.resolve({ id: course[1] }),
    });
  const task = path.match(/^\/assignments\/([\da-f-]{36})$/i);
  if (task)
    return (await import("@/app/(portal)/assignments/[id]/page")).default({
      params: Promise.resolve({ id: task[1] }),
    });
  return load(address);
}
export default function Portal({
  role,
  id,
  name,
  avatar,
  training,
}: {
  role: Role;
  id: string;
  name: string;
  avatar: string | null;
  training: boolean;
}) {
  const address = useAddress();
  const state = useQuery({
    queryKey: ["page", id, role, address],
    queryFn: () => page(address),
    structuralSharing: false,
    retry: false,
  });
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!state.isPending) setOpened(true);
  }, [state.isPending]);
  if (!opened && state.isPending) return <LoadingScreen />;
  return (
    <PortalShell
      name={name}
      initialAvatarUrl={avatar}
      admin={role === "admin"}
      teacher={role === "qlcl" || role === "admin"}
      care={role === "cskh"}
      training={training}
    >
      {state.isError ? (
        <div role="alert">
          Không thể tải nội dung.{" "}
          <button onClick={() => state.refetch()}>Thử lại</button>
        </div>
      ) : (
        (state.data ?? <ContentLoader label="Đang tải nội dung" />)
      )}
    </PortalShell>
  );
}
