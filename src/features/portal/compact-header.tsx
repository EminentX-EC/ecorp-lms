"use client";
import { PortalLink } from "@/features/portal/portal-link";

import { useEffect, useState } from "react";
import { CalendarDays, Sun, Sunset, Moon } from "lucide-react";
import { getHomeBannerTime } from "@/features/demo/home-banner-time";
import {AccountAvatar} from "@/features/account/account-context";
export function CompactHeader({
  name,
  profileHref = "/information",
}: {
  name: string;
  profileHref?: string;
}) {
  const [clock, setClock] = useState<ReturnType<
    typeof getHomeBannerTime
  > | null>(null);
  useEffect(() => {
    const update = () => setClock(getHomeBannerTime(new Date()));
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);
  const Icon =
    clock?.period === "evening"
      ? Moon
      : clock?.period === "afternoon"
        ? Sunset
        : Sun;
  return (
    <header className="compact-home-banner">
      <div className="compact-banner-inner">
        <div className="compact-welcome">
          <Icon size={21} />
          <div>
            <span>{clock?.greeting ?? "Chào bạn,"}</span>
            <strong>{name}</strong>
          </div>
        </div>
        <div className="compact-account">
          <div className="compact-date">
            <CalendarDays size={18} />
            <time dateTime={clock?.dateTime}>
              {clock?.dateLabel ?? "Đang cập nhật ngày…"}
            </time>
          </div>
          <PortalLink
            href={profileHref}
            className="portal-avatar"
            aria-label={`Hồ sơ ${name}`}
          >
            <AccountAvatar name={name} className="account-compact-avatar"/>
          </PortalLink>
        </div>
      </div>
    </header>
  );
}
