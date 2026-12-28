import { studentDisplayName } from "@/features/portal/presentation";
import {
  PendingStudyPath,
  StudentClassProvider,
} from "@/features/portal/student-class";
import { ContentLoader, LoadingScreen } from "@/components/loading";
import { useEffect, useState } from "react";
import { PortalShell } from "@/features/portal/portal-shell";
import { useQuery } from "@tanstack/react-query";
import { DashboardFrame } from "./Dashboard";
import { AccountProvider } from "@/features/account/account-context";
import { logout } from "./session";
import { Navigate } from "@tanstack/react-router";
import "./teacher.css";
import "./student.css";
import { useAddress } from "./navigation";
import type { Role } from "./roles";
import { load } from "./loadPage";
import "@/features/portal/ui-theme.css";
function isStudyPath(path: string) {
  return /^\/(?:courses\/[\da-f-]{36}\/lessons|assignments)\/[\da-f-]{36}$/i.test(
    path,
  );
}
function pageQueryAddress(address: string) {
  const url = new URL(address, window.location.origin);
  if (/^\/(?:teacher|care)\/classes\/[\da-f-]{36}$/i.test(url.pathname) &&
      url.searchParams.get("tab") !== "notices") {
    // ClassTabs owns panel fetches and history for ordinary tab switches.
    url.searchParams.delete("tab");
    return url.pathname + url.search;
  }
  return address;
}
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
  const path = address.split("?")[0];
  const legacy = path.match(/^\/courses\/([\da-f-]{36})\/notifications$/i);
  const student = role === "student";
  const worksheet = student && path.startsWith("/assignments/");
  const study = student && isStudyPath(path);
  const learningPage =
    path === "/" ||
    path === "/courses" ||
    path.startsWith("/courses/") ||
    path === "/information";
  const state = useQuery({
    enabled: !legacy,
    // Retain only the common lesson shell in transit. StudentPlayer replaces
    // its body until the fresh attempt and permissions arrive.
    placeholderData: (previous, query) => {
      const key = query?.queryKey;
      return study &&
        key?.[1] === id &&
        key[2] === role &&
        isStudyPath(String(key[3]).split("?")[0])
        ? previous
        : undefined;
    },
    staleTime: student && !learningPage ? 0 : 60000,
    // Reopen a fresh attempt after a teacher reset, never flash old answers.
    gcTime: worksheet ? 0 : 300000,
    refetchInterval:
      student && (path === "/" || /^\/courses\/[^/]+$/.test(path))
        ? 60000
        : false,
    queryKey: ["page", id, role, pageQueryAddress(address)],
    queryFn: () => page(address),
    structuralSharing: false,
    retry: false,
  });
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (!state.isPending) setOpened(true);
  }, [state.isPending]);
  useEffect(() => {
    if (role === "student") window.scrollTo(0, 0);
  }, [path, role]);
  if (legacy)
    return (
      <Navigate to="/notifications" search={{ class: legacy[1] }} replace />
    );
  if (!opened && state.isPending) return <LoadingScreen />;
  if (role === "student")
    return (
      <StudentClassProvider key={id} userId={id}>
        <AccountProvider initialUrl={avatar}>
          <DashboardFrame
            student
            compact={path !== "/"}
            name={studentDisplayName(name || "Học viên")}
            logout={logout}
          >
            <div
              className={
                "workspace student-workspace reference-demo live-portal blue-refinement " +
                (path === "/"
                  ? "reference-home"
                  : "reference-inner reference-supporting")
              }
            >
              <div className="main-shell">
                <main
                  id="portal-content"
                  key={study ? "study" : path}
                  data-grid-style={
                    path.startsWith("/assignments/") ? "flat" : "clay"
                  }
                >
                  {state.isRefetchError && path === "/" && state.data && (
                    <div role="status" className="student-card student-error">
                      Chưa cập nhật được dữ liệu. Đang hiển thị lần tải gần nhất.{" "}
                      <button disabled={state.isFetching} onClick={() => state.refetch()}>Thử lại</button>
                    </div>
                  )}
                  {state.isError && !(path === "/" && state.data) ? (
                    <div role="alert" className="student-card student-error">
                      Không thể tải nội dung.{" "}
                      <button onClick={() => state.refetch()}>Thử lại</button>
                    </div>
                  ) : (
                    <PendingStudyPath.Provider
                      value={state.isPlaceholderData ? path : null}
                    >
                      {state.data ?? (
                        <ContentLoader label="Đang tải nội dung" />
                      )}
                    </PendingStudyPath.Provider>
                  )}
                </main>
              </div>
            </div>
          </DashboardFrame>
        </AccountProvider>
      </StudentClassProvider>
    );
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
