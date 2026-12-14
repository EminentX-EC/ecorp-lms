"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Sun, Sunset, Moon } from "lucide-react";
import { AccountAvatar } from "@/features/account/account-context";
import { getHomeBannerTime } from "@/features/demo/home-banner-time";
import { PortalLink } from "@/features/portal/portal-link";

export function PortalHeader({
  name,
  profileHref,
  banner,
}: {
  name: string;
  profileHref: string;
  banner: boolean;
}) {
  const [clock, setClock] = useState<ReturnType<
    typeof getHomeBannerTime
  > | null>(null);
  useEffect(() => {
    const update = () => setClock(getHomeBannerTime(new Date()));
    update();
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const Icon =
    clock?.period === "evening"
      ? Moon
      : clock?.period === "afternoon"
        ? Sunset
        : Sun;
  const date = (
    <>
      <CalendarDays size={18} aria-hidden="true" />
      <time dateTime={clock?.dateTime}>
        {clock?.dateLabel ?? "Đang cập nhật ngày…"}
      </time>
    </>
  );

  return (
    <header
      className={banner ? "reference-hero home-banner" : "compact-home-banner"}
    >
      {banner ? (
        <div className="home-banner-inner">
          <div className="reference-person">
            <AccountAvatar className="live-person-initial" name={name} />
            <div className="reference-welcome">
              <p>
                <Icon aria-hidden="true" />
                {clock?.greeting ?? "Chào bạn,"}
              </p>
              <h1>{name}</h1>
              <div className="reference-motto">
                With ECORP, be your better version.
              </div>
            </div>
          </div>
          <div
            className="home-date-frame"
            aria-label="Ngày hiện tại theo giờ Việt Nam"
          >
            {date}
          </div>
        </div>
      ) : (
        <div className="compact-banner-inner">
          <div className="compact-welcome">
            <Icon size={21} aria-hidden="true" />
            <div>
              <span>{clock?.greeting ?? "Chào bạn,"}</span>
              <strong>{name}</strong>
            </div>
          </div>
          <div className="compact-account">
            <div className="compact-date">{date}</div>
            <PortalLink
              href={profileHref}
              className="portal-avatar"
              aria-label={`Hồ sơ ${name}`}
            >
              <AccountAvatar name={name} className="account-compact-avatar" />
            </PortalLink>
          </div>
        </div>
      )}
    </header>
  );
}
