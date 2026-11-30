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
import "@/features/demo/teacher-dashboard.css";
import "@/features/demo/teacher-class-page.css";
import "@/features/demo/staff-theme.css";
import "./portal.css";
import "@/features/teaching/teaching.css";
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
    !(
      path.startsWith("/assignments/") ||
      path.includes("/lessons/") ||
      path.startsWith("/teacher/classes/")
    ),
  );
  useEffect(() => {
    try {
      setExpanded(
        path.startsWith("/assignments/") ||
          path.includes("/lessons/") ||
          path.startsWith("/teacher/classes/")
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
  const items = teacher
    ? [
        { href: "/teacher", label: "Dashboard", icon: House },
        { href: "/teacher/classes", label: "Lớp học", icon: BookOpen },
        { href: "/teacher/notifications", label: "Thông báo", icon: Bell },
        { href: "/teacher/information", label: "Thông tin", icon: UserRound },
      ]
    : [
        { href: "/", label: "Dashboard", icon: House },
        { href: "/courses", label: "Bài học", icon: BookOpen },
        { href: "/notifications", label: "Thông báo", icon: Bell },
        { href: "/resources", label: "Tài liệu", icon: FolderOpen },
        { href: "/information", label: "Thông tin", icon: UserRound },
        { href: "/support", label: "Hỗ trợ", icon: Headphones },
      ];
  const banner =
    path === "/" ||
    (teacher && path.startsWith("/teacher") && path !== "/teacher/information");
  function active(href: string) {
    return (
      path === href ||
      (href === "/teacher/classes" && path.startsWith("/teacher/classes/")) ||
      (href === "/courses" &&
        (path.startsWith("/assignments/") || path.startsWith("/courses/")))
    );
  }
  return (
    <div
      className={`reference-demo live-portal ${teacher ? (path === "/teacher/information" ? "reference-inner reference-supporting teacher-demo live-teacher" : "reference-home teacher-demo live-teacher") : path === "/" ? "reference-home" : "reference-inner reference-supporting blue-refinement"} ${expanded ? "sidebar-expanded" : "sidebar-collapsed"}`}
    >
      <div className="app-shell">
        <aside className="sidebar">
          <Link href={teacher ? "/teacher" : "/"} className="brand">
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
                className={`demo-nav ${active(href) ? "active" : ""}`}
                aria-current={active(href) ? "page" : undefined}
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
          {banner ? (
            <HomeBanner name={name} teacher={teacher} />
          ) : (
            <CompactHeader
              name={name}
              profileHref={teacher ? "/teacher/information" : "/information"}
            />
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
              className={active(href) ? "selected" : ""}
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
