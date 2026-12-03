"use client";
// Lucian UX/UI Prompt #040 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#040
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from "lucide-react";
import { PortalLink } from "./portal-link";
import { logout } from "@/app/actions";
import "./portal-sidebar.css";
export function PortalSidebar({
  items,
  expanded,
  toggle,
  active,
  home,
  path,
}: {
  items: {
    href: string;
    label: string;
    icon: LucideIcon;
    disabled?: boolean;
  }[];
  expanded: boolean;
  toggle: () => void;
  active: (href: string) => boolean;
  home: string;
  path: string;
}) {
  const [hover, setHover] = useState(false),
    [focus, setFocus] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    setHover(false);
    setFocus(false);
  }, [path]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const wide = expanded || hover || focus;
  const selected = items.findIndex((i) => active(i.href));
  return (
    <aside
      className={`sidebar ecorp-rail ${wide ? "is-wide" : ""}`}
      data-preview={!expanded && wide}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !expanded)
          timer.current = setTimeout(() => setHover(true), 100);
      }}
      onPointerLeave={() => {
        if (timer.current) clearTimeout(timer.current);
        setHover(false);
      }}
      onFocusCapture={(e) => {
        if (e.target.matches(":focus-visible")) setFocus(true);
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
      }}
    >
      <PortalLink href={home} className="brand" aria-label="ECORP Dashboard">
        <img
          className="reference-logo"
          src="/images/ecorp-logo.png"
          alt="ECORP"
        />
        <img
          className="compact-ecorp-logo"
          src="/images/ecorp-symbol.png"
          alt="ECORP"
        />
      </PortalLink>
      <nav
        aria-label="Menu LMS"
        onKeyDown={(e) => {
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
          const links = Array.from(
            e.currentTarget.querySelectorAll<HTMLAnchorElement>("a.demo-nav"),
          );
          const current = links.indexOf(
            document.activeElement as HTMLAnchorElement,
          );
          if (current < 0) return;
          e.preventDefault();
          const next =
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? links.length - 1
                : (current + (e.key === "ArrowDown" ? 1 : -1) + links.length) %
                  links.length;
          links[next]?.focus();
        }}
      >
        {selected >= 0 && (
          <i
            className="ecorp-rail-highlight"
            aria-hidden="true"
            style={{ transform: `translateY(${selected * 60}px)` }}
          />
        )}
        {items.map(({ href, label, icon: Icon, disabled }, i) =>
          disabled ? (
            <button
              key={href}
              type="button"
              disabled
              className="demo-nav"
              title={label}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          ) : (
            <PortalLink
              key={href}
              href={href}
              style={{ "--rail-index": i } as CSSProperties}
              className={`demo-nav ${active(href) ? "active" : ""}`}
              aria-current={active(href) ? "page" : undefined}
              title={label}
            >
              <Icon size={22} />
              <span>{label}</span>
            </PortalLink>
          ),
        )}
      </nav>
      <div className="live-sidebar-controls">
        <form action={logout} className="live-sidebar-logout">
          <button className="demo-nav" title="Đăng xuất">
            <LogOut size={22} />
            <span>Đăng xuất</span>
          </button>
        </form>
        <button
          type="button"
          className="sidebar-toggle live-sidebar-toggle"
          aria-expanded={wide}
          aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
          title={
            hover && !expanded
              ? "Giữ menu mở"
              : expanded
                ? "Thu gọn menu"
                : "Mở rộng menu"
          }
          onClick={() => {
            setHover(false);
            setFocus(false);
            toggle();
          }}
        >
          {expanded ? (
            <PanelLeftClose size={22} />
          ) : (
            <PanelLeftOpen size={22} />
          )}
          <span>{expanded ? "Thu gọn menu" : "Mở rộng menu"}</span>
        </button>
      </div>
    </aside>
  );
}
