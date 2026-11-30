import {
  NotificationsPage,
  ResourcesPage,
  SupportPage,
} from "@/features/demo/student-pages";
import { sampleNotices } from "./sample-notices";
export async function SupportingPage({
  kind,
}: {
  kind: "notifications" | "resources" | "support";
}) {
  return (
    <>
      <div className="live-demo-notice" role="note">
        Minh họa giao diện ·{" "}
        {kind === "support"
          ? "Biểu mẫu chỉ để xem thử; yêu cầu chưa được gửi đến trung tâm."
          : kind === "resources"
            ? "Tài liệu mẫu, chưa phải tài liệu chính thức của lớp."
            : "Thông báo mẫu; trạng thái đã đọc chỉ dùng trong lần xem này."}
      </div>
      {kind === "notifications" ? (
        <NotificationsPage items={sampleNotices} />
      ) : kind === "resources" ? (
        <ResourcesPage />
      ) : (
        <SupportPage />
      )}
    </>
  );
}
