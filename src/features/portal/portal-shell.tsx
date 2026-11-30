"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  FolderOpen,
  Headphones,
  House,
  BookOpen,
  UserRound,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from "lucide-react";
import { logout } from "@/app/actions";
import { HomeBanner } from "@/features/demo/reference-dashboard";
import "@/features/demo/reference-dashboard.css";
import "@/features/demo/home-layout.css";
import "@/features/demo/navigation-refresh.css";
import "@/features/demo/compact-lesson-header.css";
import "@/features/demo/student-pages.css";
import { CompactHeader } from "./compact-header";
import "@/features/demo/course-pages.css";
import "@/features/demo/blue-refinement.css";
import "./portal.css";
export function PortalShell({
  name,
  teacher = false,
  children,
}: {
  name: string;
  teacher?: boolean;
  children: ReactNode;
}) {
  const path = usePathname();
  const [expanded, setExpanded] = useState(
    !(path.startsWith("/assignments/") || path.includes("/lessons/")),
  );
  useEffect(() => {
    try {
      setExpanded(
        path.startsWith("/assignments/") || path.includes("/lessons/")
          ? false
          : localStorage.getItem("ecorp-live-sidebar") !== "false",
      );
    } catch {}
  }, [path]);
  function toggle() {
    setExpanded((v) => {
      try {
        localStorage.setItem("ecorp-live-sidebar", String(!v));
      } catch {}
      return !v;
    });
  }
  const items = [
    { href: "/", label: "Dashboard", icon: House },
    { href: "/courses", label: "Bài học", icon: BookOpen },
    { href: "/notifications", label: "Thông báo", icon: Bell },
    { href: "/resources", label: "Tài liệu", icon: FolderOpen },
    { href: "/information", label: "Thông tin", icon: UserRound },
    { href: "/support", label: "Hỗ trợ", icon: Headphones },
    ...(teacher
      ? [{ href: "/teacher", label: "Quản lý lớp", icon: GraduationCap }]
      : []),
  ];
  return (
    <div
      className={`reference-demo live-portal ${path === "/" ? "reference-home" : "reference-inner reference-supporting blue-refinement"} ${expanded ? "sidebar-expanded" : "sidebar-collapsed"}`}
    >
      <div className="app-shell">
        <aside className="sidebar">
          <Link href="/" className="brand">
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
          </Link>
          <nav aria-label="Menu LMS">
            {items.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`demo-nav ${path === href || (href === "/courses" && (path.startsWith("/assignments/") || path.includes("/lessons/") || path.startsWith("/courses/"))) ? "active" : ""}`}
                aria-current={
                  path === href ||
                  (href === "/courses" &&
                    (path.startsWith("/assignments/") ||
                      path.includes("/lessons/") ||
                      path.startsWith("/courses/")))
                    ? "page"
                    : undefined
                }
                title={label}
              >
                <Icon size={22} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="live-sidebar-controls">
            <form action={logout} className="live-sidebar-logout">
              <button className="demo-nav" title="Đăng xuất">
                <LogOut size={21} />
                <span>Đăng xuất</span>
              </button>
            </form>
            <button
              type="button"
              className="sidebar-toggle live-sidebar-toggle"
              onClick={toggle}
              aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
              title={expanded ? "Thu gọn menu" : "Mở rộng menu"}
              aria-expanded={expanded}
            >
              {expanded ? (
                <PanelLeftClose size={21} />
              ) : (
                <PanelLeftOpen size={21} />
              )}
              <span>{expanded ? "Thu gọn menu" : "Mở rộng menu"}</span>
            </button>
          </div>
        </aside>
        <div className="main-shell">
          {path === "/" ? (
            <HomeBanner name={name} />
          ) : (
            <CompactHeader name={name} />
          )}
          <div className="live-mobile-account">
            <span>{name}</span>
            <form action={logout}>
              <button>
                <LogOut size={17} />
                Đăng xuất
              </button>
            </form>
          </div>
          <main>{children}</main>
          <footer>ECORP English · With ECORP, be your better version.</footer>
        </div>
        <nav className="mobile-bottom-nav" aria-label="Menu điện thoại">
          {items.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={
                path === href ||
                (href === "/courses" &&
                  (path.startsWith("/assignments/") ||
                    path.includes("/lessons/") ||
                    path.startsWith("/courses/")))
                  ? "selected"
                  : ""
              }
            >
              <Icon size={21} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
