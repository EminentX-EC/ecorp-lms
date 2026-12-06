"use client";
import { PortalLink } from "@/features/portal/portal-link";

import { useState, useEffect, useRef, memo, type ReactNode } from "react";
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
import "./grid-surfaces.css";
import "./portal-standards.css";
import "@/features/teaching/care.css";
import { AccountProvider } from "@/features/account/account-context";
import "@/features/account/account.css";
import "./track-colors.css";
import "@/features/attendance/attendance.css";
import "@/features/teaching/assignment-preview.css";
import "@/features/teaching/class-density.css";
import "./table-system.css";
import "./sidebar-layout.css";
const StableHomeBanner = memo(HomeBanner);
const StableCompactHeader = memo(CompactHeader);

export function PortalShell({
  name,
  initialAvatarUrl,
  teacher = false,
  admin = false,
  training = false,
  care = false,
  children,
}: {
  name: string;
  initialAvatarUrl: string | null;
  teacher?: boolean;
  admin?: boolean;
  training?: boolean;
  care?: boolean;
  children: ReactNode;
}) {
  const path = usePathname();
  const [sidebarMotion, setSidebarMotion] = useState(false);
  const motionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (motionTimer.current) clearTimeout(motionTimer.current);
    },
    [],
  );
  const isExercise =
    path.startsWith("/assignments/") ||
    /^\/teacher\/assignments\/[^/]+\/preview$/.test(path);
  const isLessonContent = /^\/courses\/[^/]+\/lessons\/[^/]+$/.test(path);
  const inLesson = isExercise || isLessonContent;
  const wasInLesson = useRef(inLesson);
  const [expanded, setExpanded] = useState(!isExercise);
  useEffect(() => {
    // Keep the rail width steady as learners switch between the two Lesson views.
    if (!wasInLesson.current || !inLesson) setExpanded(!isExercise);
    wasInLesson.current = inLesson;
  }, [path, inLesson, isExercise]);
  function toggle() {
    setSidebarMotion(true);
    if (motionTimer.current) clearTimeout(motionTimer.current);
    motionTimer.current = setTimeout(() => setSidebarMotion(false), 650);
    setExpanded((value) => !value);
  }
  const items: {
    href: string;
    label: string;
    icon: typeof House;
    disabled?: boolean;
  }[] = admin
    ? [
        { href: "/admin", label: "Dashboard", icon: House },
        { href: "/teacher", label: "Lớp học", icon: GraduationCap },
        {
          href: "/admin/information",
          label: "Hồ sơ",
          icon: UserRound,
        },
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
            { href: "/teacher", label: "Dashboard", icon: House },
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
  const isTeacherClass = teacher && path.startsWith("/teacher/classes/");
  const banner =
    !isExercise &&
    !isTeacherClass &&
    (path === "/" ||
      path === "/admin" ||
      (teacher &&
        path.startsWith("/teacher") &&
        path !== "/teacher/information"));
  function active(href: string) {
    return (
      path === href ||
      (href === "/teacher" &&
        (path.startsWith("/teacher/classes") ||
          path.startsWith("/teacher/assignments/"))) ||
      (href === "/teacher/classes" && path.startsWith("/teacher/classes/")) ||
      (href === "/courses" &&
        (path.startsWith("/assignments/") || path.startsWith("/courses/")))
    );
  }
  return (
    <AccountProvider initialUrl={initialAvatarUrl}>
      <div
        className={`reference-demo live-portal ${admin ? `${banner ? "reference-home" : "reference-inner reference-supporting"} teacher-demo live-teacher live-admin` : teacher ? (path === "/teacher/information" || isExercise || isTeacherClass ? "reference-inner reference-supporting teacher-demo live-teacher" : "reference-home teacher-demo live-teacher") : path === "/" ? "reference-home" : "reference-inner reference-supporting blue-refinement"} ${expanded ? "sidebar-expanded" : "sidebar-collapsed"} ${sidebarMotion ? "sidebar-motion" : ""} ${isTeacherClass ? "teacher-class-workspace" : ""}`}
      >
        <div className="app-shell">
          <PortalSidebar
            items={items}
            expanded={expanded}
            toggle={toggle}
            active={active}
            home={admin ? "/admin" : teacher ? "/teacher" : "/"}
            path={path}
          />
          <div className="main-shell">
            {banner ? (
              <StableHomeBanner name={name} teacher={teacher} />
            ) : (
              <StableCompactHeader
                name={name}
                profileHref={
                  admin
                    ? "/admin/information"
                    : teacher
                      ? "/teacher/information"
                      : "/information"
                }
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
            <main id="portal-content">{children}</main>
            <footer>ECORP English · With ECORP, be your better version.</footer>
          </div>
          <nav className="mobile-bottom-nav" aria-label="Menu điện thoại">
            {items
              .filter((item) => !item.disabled)
              .map(({ href, label, icon: Icon }) => (
                <PortalLink
                  key={href}
                  href={href}
                  className={active(href) ? "selected" : ""}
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
