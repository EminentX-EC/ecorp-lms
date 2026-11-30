import { authenticated, requireData } from "@/lib/data";
import { PortalShell } from "./portal-shell";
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
  const { db, user } = await authenticated();
  const profile = requireData(
    await db.from("profiles").select("full_name").eq("id", user.id).single(),
  );
  return (
    <PortalShell name={profile.full_name}>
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
    </PortalShell>
  );
}
