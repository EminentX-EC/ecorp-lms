import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAddress, revalidatePath } from "./navigation";
import "./teacher.css";
import { load } from "./loadPage";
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
