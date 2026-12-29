"use client";
import { PortalLink } from "@/features/portal/portal-link";

import { useEffect, useState, memo, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  Bell,
  FolderOpen,
  Headphones,
  House,
  BookOpen,
  UserRound,
  LogOut,
  Settings,
  GraduationCap,
} from "lucide-react";
import { PortalSidebar } from "./portal-sidebar";
import { logout } from "@v2/session";
import "@/features/demo/reference-dashboard.css";
import "@/features/demo/home-layout.css";
import "@/features/demo/navigation-refresh.css";
import "@/features/demo/compact-lesson-header.css";
import "@/features/demo/student-pages.css";
import { PortalHeader } from "./portal-header";
import "@/features/demo/course-pages.css";
import "@/features/demo/blue-refinement.css";
import "@/features/demo/teacher-dashboard.css";
import "@/features/demo/teacher-class-page.css";
import "@/features/demo/staff-theme.css";
import "./portal.css";
import "@/features/teaching/teaching.css";
import "./grid-surfaces.css";
import "./portal-standards.css";
import "@/features/teaching/care.css";
import { AccountProvider } from "@/features/account/account-context";
import "@/features/account/account.css";
import "./track-colors.css";
import "./table-system.css";
import "./sidebar-layout.css";
import "./portal-motion.css";

const StablePortalHeader = memo(PortalHeader);

export function PortalShell({
  name,
  initialAvatarUrl,
  teacher = false,
  teachingStaff = false,
  admin = false,
  training = false,
  care = false,
  children,
}: {
  name: string;
  initialAvatarUrl: string | null;
  teacher?: boolean;
  teachingStaff?: boolean;
  admin?: boolean;
  training?: boolean;
  care?: boolean;
  children: ReactNode;
}) {
  const path = usePathname();
  const isExercise =
    path.startsWith("/assignments/") ||
    /^\/teacher\/assignments\/[^/]+\/preview$/.test(path);
  const isAssignmentEditor = path.startsWith("/admin/training/assignments/");
  const [manualExpanded, setManualExpanded] = useState(
    () => typeof window === "undefined" || window.matchMedia("(min-width: 1081px)").matches,
  );
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1081px)");
    const resize = () => setManualExpanded(desktop.matches);
    desktop.addEventListener("change", resize);
    return () => desktop.removeEventListener("change", resize);
  }, []);
  const [exerciseExpanded, setExerciseExpanded] = useState(false);
  const [wasExercise, setWasExercise] = useState(isExercise);
  if (isExercise !== wasExercise) {
    setWasExercise(isExercise);
    setExerciseExpanded(false);
  }
  const expanded = isExercise ? exerciseExpanded : manualExpanded;
  const toggle = () =>
    isExercise
      ? setExerciseExpanded((value) => !value)
      : setManualExpanded((value) => !value);
  const home = admin
    ? "/admin"
    : care
      ? "/care"
      : teacher
        ? teachingStaff
          ? "/teacher"
          : "/teacher/classes"
        : "/";
  const profileHref =
    teacher && !admin
      ? "/teacher/information"
      : home === "/"
        ? "/information"
        : `${home}/information`;
  const items: {
    href: string;
    label: string;
    icon: typeof House;
    disabled?: boolean;
  }[] = admin
    ? [
        { href: "/admin", label: "Dashboard", icon: House },
        { href: "/teacher/classes", label: "Lớp học", icon: GraduationCap },
        {
          href: "/admin/training/assignments",
          label: "Đào tạo",
          icon: BookOpen,
        },
        { href: "/teacher/notifications", label: "Thông báo", icon: Bell },
        {
          href: "/admin/settings",
          label: "Quản trị",
          icon: Settings,
        },
      ]
    : care
      ? [
          { href: "/care", label: "Danh sách & CSHV", icon: GraduationCap },
          { href: "/care/information", label: "Thông tin", icon: UserRound },
        ]
      : teacher
        ? [
            ...(teachingStaff
              ? [{ href: "/teacher", label: "Dashboard", icon: House }]
              : []),
            {
              href: "/teacher/classes",
              label: teachingStaff ? "Lớp học" : "Dashboard",
              icon: teachingStaff ? GraduationCap : House,
            },
            ...(training
              ? [
                  {
                    href: "/admin/training/assignments",
                    label: "Đào tạo",
                    icon: BookOpen,
                  },
                ]
              : []),
            { href: "/teacher/notifications", label: "Thông báo", icon: Bell },
            {
              href: "/teacher/information",
              label: "Thông tin",
              icon: UserRound,
            },
          ]
        : [
            { href: "/", label: "Dashboard", icon: House },
            { href: "/courses", label: "Bài học", icon: BookOpen },
            { href: "/notifications", label: "Thông báo", icon: Bell },
            { href: "/resources", label: "Tài liệu", icon: FolderOpen },
            { href: "/information", label: "Thông tin", icon: UserRound },
            { href: "/support", label: "Hỗ trợ", icon: Headphones },
          ];
  const isTeacherClass = path.startsWith("/teacher/classes/");
  const banner = path === home;
  const shellClassName = [
    "reference-demo live-portal",
    banner ? "reference-home" : "reference-inner reference-supporting",
    teacher ? "teacher-demo live-teacher" : "blue-refinement",
    admin && "live-admin",
    expanded ? "sidebar-expanded" : "sidebar-collapsed",
    isTeacherClass && "teacher-class-workspace",
  ]
    .filter(Boolean)
    .join(" ");
  function active(href: string) {
    if (path === href) return true;
    switch (href) {
      case "/teacher/classes":
        return isTeacherClass || path.startsWith("/teacher/assignments/");
      case "/courses":
        return path.startsWith("/courses/") || path.startsWith("/assignments/");
      case "/care":
        return path.startsWith("/care/classes/");
      case "/admin/training/assignments":
        return path.startsWith("/admin/training/");
      default:
        return false;
    }
  }
  return (
    <AccountProvider initialUrl={initialAvatarUrl}>
      <div className={shellClassName}>
        <a
          href="#portal-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[110] focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-[#0c4fb3]"
        >
          Đến nội dung chính
        </a>
        <div className="app-shell">
          <PortalSidebar
            items={items}
            expanded={expanded}
            toggle={toggle}
            active={active}
            home={home}
            path={path}
          />
          <div className="main-shell">
            <StablePortalHeader
              name={name}
              profileHref={profileHref}
              role={admin ? "Admin" : care ? "CSHV" : teachingStaff ? "Giáo viên" : teacher ? "QLCL" : "Học viên"}
              banner={banner}
              menu={
                banner && (
                  <form action={logout} className="dashboard-logout">
                    <button aria-label="Đăng xuất" title="Đăng xuất">
                      <LogOut size={18} />
                    </button>
                  </form>
                )
              }
            />
            {!banner && (
              <div className="live-mobile-account">
                <span>{name}</span>
                <form action={logout}>
                  <button>
                    <LogOut size={17} />
                    Đăng xuất
                  </button>
                </form>
              </div>
            )}
            <main
              id="portal-content"
              tabIndex={-1}
              data-grid-style={
                isExercise || isAssignmentEditor ? "flat" : "clay"
              }
            >
              {children}
            </main>
          </div>
          <nav className="mobile-bottom-nav" aria-label="Menu điện thoại">
            {items
              .filter((item) => !item.disabled)
              .map(({ href, label, icon: Icon }) => (
                <PortalLink
                  key={href}
                  href={href}
                  className={active(href) ? "selected" : ""}
                  aria-current={active(href) ? "page" : undefined}
                >
                  <Icon size={21} />
                  <span>{label}</span>
                </PortalLink>
              ))}
          </nav>
        </div>
      </div>
    </AccountProvider>
  );
}
