import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAddress, revalidatePath } from "./navigation";
import "./teacher.css";
// Fetch only the module on navigation intent. Data stays behind the page query.
const sections = {
  "/teacher/classes": () => import("@/app/(portal)/teacher/classes/page"),
  "/teacher/notifications": () =>
    import("@/app/(portal)/teacher/notifications/page"),
  "/teacher/information": () => import("@/features/teaching/staff-profile"),
  "/admin/training/assignments": () =>
    import("@/app/(portal)/admin/training/assignments/page"),
};
export async function preload(path: string) {
  await sections[path as keyof typeof sections]?.();
}
async function load(address: string) {
  const url = new URL(address, window.location.origin);
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  const path = url.pathname;
  if (path === "/teacher/classes")
    return (await sections[path]()).default({
      searchParams,
    });
  if (path === "/teacher/information")
    return (await sections[path]()).StaffProfile();
  if (path === "/teacher/notifications")
    return (await sections[path]()).default({
      searchParams,
    });
  const group = path.match(/^\/teacher\/classes\/([\da-f-]{36})$/i);
  if (group)
    return (await import("@/app/(portal)/teacher/classes/[id]/page")).default({
      params: Promise.resolve({ id: group[1] }),
      searchParams,
    });
  const preview = path.match(
    /^\/teacher\/assignments\/([\da-f-]{36})\/preview$/i,
  );
  if (preview)
    return (
      await import("@/app/(portal)/teacher/assignments/[id]/preview/page")
    ).default({ params: Promise.resolve({ id: preview[1] }), searchParams });
  if (path === "/admin/training/assignments")
    return (await sections[path]()).default({ searchParams });
  const editor = path.match(
    /^\/admin\/training\/(assignments|lessons)\/([\da-f-]{36})\/(\d+)$/i,
  );
  if (editor) {
    const params = Promise.resolve({ version: editor[2], number: editor[3] });
    return editor[1] === "lessons"
      ? (
          await import("@/app/(portal)/admin/training/lessons/[version]/[number]/page")
        ).default({ params })
      : (
          await import("@/app/(portal)/admin/training/assignments/[version]/[number]/page")
        ).default({ params });
  }
  throw Error("Đường dẫn không hợp lệ");
}
export function Teacher({ userId }: { userId: string }) {
  const address = useAddress();
  const inClass = address.startsWith("/teacher/classes/");
  const params = new URL(address, window.location.origin).searchParams;
  const key = inClass
    ? JSON.stringify([
        address.split("?")[0],
        params.get("student"),
        params.get("session"),
      ])
    : address;
  const page = useQuery({
    queryKey: ["page", userId, key],
    queryFn: () => load(address),
    retry: false,
    structuralSharing: false,
    gcTime: 180000,
  });
  useEffect(() => {
    const update = () => revalidatePath();
    window.addEventListener("ecorp-homework-reset", update);
    return () => window.removeEventListener("ecorp-homework-reset", update);
  }, []);
  return (
    <div
      className={
        "workspace reference-demo live-portal reference-inner reference-supporting teacher-demo live-teacher " +
        (inClass ? "teacher-class-workspace" : "")
      }
    >
      <div className="main-shell">
        <main
          id="portal-content"
          data-grid-style={/assignments\//.test(address) ? "flat" : "clay"}
          key={key}
        >
          {page.isError ? (
            <div className="teacher-card p-6" role="alert">
              Không thể tải nội dung. Kiểm tra kết nối và quyền của tài khoản.{" "}
              <button onClick={() => page.refetch()}>Thử lại</button>
            </div>
          ) : (
            (page.data ?? (
              <div className="teacher-card p-6" role="status">
                Đang tải nội dung…
              </div>
            ))
          )}
        </main>
      </div>
    </div>
  );
}
