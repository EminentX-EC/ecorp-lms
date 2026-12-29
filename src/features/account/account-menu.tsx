"use client";
import { useId, useRef, type ReactNode } from "react";
import { Camera, LockKeyhole, LogOut } from "lucide-react";
import { logout } from "@v2/session";
import { PortalLink } from "@/features/portal/portal-link";
import { AccountAvatar } from "./account-context";
import { AccountControls } from "./account-controls";
import "./account.css";
import "./account-menu.css";

export function AccountMenu({
  name,
  profileHref,
  role,
  className,
  children,
}: {
  name: string;
  profileHref: string;
  role: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  if (profileHref === "/") return <div className={className}>{children}</div>;
  return (
    <AccountControls
      name={name}
      trigger={(open) => (
        <>
          <button
            type="button"
            className={`crm-account-trigger ${className || ""}`}
            popoverTarget={id}
            aria-label={`Tài khoản ${name}`}
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const style = panel.current!.style;
              const left = Math.max(10, rect.right - 294);
              style.left = left + "px";
              style.top = rect.bottom + 8 + "px";
              style.maxHeight = innerHeight - rect.bottom - 18 + "px";
              style.setProperty(
                "--account-origin",
                rect.left + rect.width / 2 - left + "px",
              );
            }}
          >
            {children}
          </button>
          <div id={id} popover="auto" className="crm-account-menu" ref={panel}>
            <PortalLink
              href={profileHref}
              className="crm-account-identity"
              onClick={() => panel.current?.hidePopover()}
            >
              <AccountAvatar name={name} className="crm-menu-photo" />
              <div className="crm-account-details">
                <div className="crm-account-name">
                  <strong>{name}</strong>
                  <span className="crm-account-role">{role}</span>
                </div>
                <span className="crm-account-code">Thông tin tài khoản</span>
              </div>
            </PortalLink>
            <div className="crm-account-items">
              <span className="crm-account-highlight" />
              <button
                type="button"
                onClick={() => {
                  panel.current?.hidePopover();
                  open("password");
                }}
              >
                <LockKeyhole className="crm-account-icon" />
                Đổi mật khẩu
              </button>
              <button
                type="button"
                onClick={() => {
                  panel.current?.hidePopover();
                  open("avatar");
                }}
              >
                <Camera className="crm-account-icon" />
                Đổi ảnh đại diện
              </button>
              <hr className="crm-account-divider" />
              <button
                type="button"
                data-account-logout
                onClick={() => {
                  panel.current?.hidePopover();
                  void logout();
                }}
              >
                <LogOut className="crm-account-icon" />
                Đăng xuất
              </button>
            </div>
          </div>
        </>
      )}
    />
  );
}
