"use client";

import "./dashboard-banner.css";
import { type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { AccountAvatar } from "@/features/account/account-context";
import { useBannerClock } from "@/features/demo/use-banner-clock";
import { AccountMenu } from "@/features/account/account-menu";

export function PortalHeader({
  name,
  profileHref,
  role,
  banner,
  menu,
  dateAction,
}: {
  name: string;
  profileHref: string;
  role: string;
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
          <AccountMenu
            name={name}
            profileHref={profileHref}
            role={role}
            className="dashboard-portrait"
          >
            <AccountAvatar className="dashboard-photo" name={name} />
          </AccountMenu>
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
          ) : (
            <div className="dashboard-day">{date}</div>
          )}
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
          <AccountMenu
            name={name}
            profileHref={profileHref}
            role={role}
            className="portal-avatar"
          >
            <AccountAvatar className="account-compact-avatar" name={name} />
          </AccountMenu>
        </div>
      </div>
    </header>
  );
}
