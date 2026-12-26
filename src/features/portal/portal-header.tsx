"use client";

import "./dashboard-banner.css";
import { type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { AccountAvatar } from "@/features/account/account-context";
import { useBannerClock } from "@/features/demo/use-banner-clock";
import { PortalLink } from "@/features/portal/portal-link";

export function PortalHeader({
  name,
  profileHref,
  banner,
  menu,
  dateAction,
}: {
  name: string;
  profileHref: string;
  banner: boolean;
  menu?: ReactNode;
  dateAction?: ReactNode;
}) {
  const { clock, Icon } = useBannerClock();
  const date = (
    <>
      <CalendarDays size={18} aria-hidden="true" />
      <time dateTime={clock?.dateTime}>
        {clock?.dateLabel ?? "Đang cập nhật ngày…"}
      </time>
    </>
  );

  if (banner)
    return (
      <header className="dashboard-banner">
        <div className="dashboard-banner-inner">
          {menu}
          <PortalLink
            className="dashboard-portrait"
            href={profileHref}
            aria-label={`Hồ sơ ${name}`}
          >
            <AccountAvatar className="dashboard-photo" name={name} />
          </PortalLink>
          <div className="dashboard-welcome">
            <p>
              <Icon size={21} aria-hidden="true" />
              {clock?.greeting ?? "Chào bạn,"}
            </p>
            <h1>{name}!</h1>
            <em>With ECORP, be your better version.</em>
          </div>
          {dateAction ? (
            <div className="dashboard-date-actions">
              <div className="dashboard-day">{date}</div>
              {dateAction}
            </div>
          ) : <div className="dashboard-day">{date}</div>}
        </div>
      </header>
    );
  return (
    <header className="compact-home-banner">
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
    </header>
  );
}
