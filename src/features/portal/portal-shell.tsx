"use client";
import { useState, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  BookOpen,
  UserRound,
  GraduationCap,
  PanelLeftClose,
  Menu,
  LogOut,
  FlaskConical,
} from "lucide-react";
import { logout } from "@/app/actions";
import { HomeBanner } from "@/features/demo/reference-dashboard";
import "@/features/demo/reference-dashboard.css";
import "@/features/demo/home-layout.css";
import "@/features/demo/navigation-refresh.css";
import "@/features/demo/student-pages.css";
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
  const [expanded, setExpanded] = useState(true);
  const path = usePathname();
  useEffect(() => {
    try {
      setExpanded(localStorage.getItem("ecorp-live-sidebar") !== "false");
    } catch {}
  }, []);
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
    { href: "/#courses", label: "Bài học", icon: BookOpen },
    { href: "/information", label: "Thông tin", icon: UserRound },
    ...(teacher
      ? [{ href: "/teacher", label: "Quản lý lớp", icon: GraduationCap }]
      : []),
    { href: "/demo", label: "Giao diện mẫu", icon: FlaskConical },
  ];
  return (
    <div
      className={`reference-demo live-portal ${path === "/" ? "reference-home" : "reference-inner reference-supporting"} ${expanded ? "sidebar-expanded" : "sidebar-collapsed"}`}
    >
      <div className="app-shell">
        <aside className="sidebar">
          <button
            className="sidebar-toggle"
            onClick={toggle}
            aria-label={expanded ? "Thu menu" : "Mở menu"}
            aria-expanded={expanded}
          >
            {expanded ? <PanelLeftClose size={19} /> : <Menu size={19} />}
          </button>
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
                className={`demo-nav ${path === href ? "active" : ""}`}
                aria-current={path === href ? "page" : undefined}
                title={label}
              >
                <Icon size={22} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <form action={logout} className="live-sidebar-logout">
            <button className="demo-nav" title="Đăng xuất">
              <LogOut size={21} />
              <span>Đăng xuất</span>
            </button>
          </form>
        </aside>
        <div className="main-shell">
          {path === "/" ? (
            <HomeBanner name={name} />
          ) : (
            <header className="live-compact-header">
              <Link href="/">ECORP LMS</Link>
              <strong>{name}</strong>
            </header>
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
              className={path === href ? "selected" : ""}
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
