import { noticeHref } from "./sender";
import { Bell, ChevronRight, Megaphone } from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { NoticeSource } from "@/features/portal/notice-source";
import type { NoticeItem } from "./feed";

/** Shared sidebar presentation; callers supply their authorized feed. */
export function NoticePanel({
  notices,
  href = "/teacher/notifications",
}: {
  notices: NoticeItem[];
  href?: string;
}) {
  return (
    <section className="teacher-card teacher-panel portal-notice-panel">
      <h2>
        <Megaphone size={20} aria-hidden="true" />
        Thông báo
      </h2>
      {notices.slice(0, 4).map((n) => (
        <PortalLink
          href={
            href === "/teacher/notifications" ? noticeHref(n, "teacher") : href
          }
          className="teacher-panel-row"
          key={n.id ?? `${n.source}-${n.title}`}
        >
          <span className="teacher-icon">
            <Bell size={17} aria-hidden="true" />
          </span>
          <span>
            <strong>{n.title}</strong>
            <NoticeSource source={n.source} />
          </span>
          <span className="portal-round-arrow" aria-hidden="true">
            <ChevronRight size={15} />
          </span>
        </PortalLink>
      ))}
      {!notices.length && <p className="teacher-empty">Chưa có thông báo.</p>}
    </section>
  );
}
