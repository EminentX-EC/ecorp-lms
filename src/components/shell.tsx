import Link from "next/link";
import {
  BookOpen,
  GraduationCap,
  House,
  LogOut,
  ArrowUpRight,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { logout } from "@/app/actions";
export function Shell({
  children,
  name,
  teacher = false,
}: {
  children: React.ReactNode;
  name: string;
  teacher?: boolean;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/">
          <span className="brand-mark">E</span>
          <span>
            ECORP<small>English</small>
          </span>
        </Link>
        <div className="sidebar-label">KHÔNG GIAN HỌC TẬP</div>
        <nav>
          <Link href="/information">
            <UserRound size={20} /> Thông tin
          </Link>
          <Link href="/">
            <House size={20} /> Trang học viên
          </Link>
          {teacher && (
            <Link href="/teacher">
              <GraduationCap size={20} /> Lớp giảng dạy
            </Link>
          )}
          <a href="/#assignments">
            <BookOpen size={20} /> Bài tập của tôi
          </a>
        </nav>
        <div className="sidebar-bottom">
          <ShieldCheck size={22} />
          <p>
            Học mỗi ngày.
            <br />
            <strong>Tiến xa hơn mỗi ngày.</strong>
          </p>
          <form action={logout}>
            <button className="signout">
              <LogOut size={18} /> Đăng xuất
            </button>
          </form>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>
            ECORP LMS{" "}
            <span className="crumb">
              / {teacher ? "Không gian giảng dạy" : "Không gian học viên"}
            </span>
          </span>
          <div className="flex items-center gap-4">
            <span className="avatar">{name.charAt(0)}</span>
            <form action={logout}>
              <button
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="text-blue-700 p-2"
              >
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                BETTER ENGLISH, GREATER OPPORTUNITIES
              </span>
              <h1>{teacher ? "Lớp học của bạn" : `Xin chào, ${name}!`}</h1>
              <p>
                {teacher
                  ? "Chấm bài, theo dõi và công bố kết quả học tập."
                  : "Một chút luyện tập hôm nay, một bước tiến cho ngày mai."}
              </p>
            </div>
            <span className="pill">
              <ArrowUpRight size={16} />{" "}
              {teacher ? "Giảng dạy" : "Sẵn sàng học tập"}
            </span>
          </div>
          {children}
        </main>
        <footer>ECORP English · Đồng hành cùng hành trình của bạn</footer>
      </div>
    </div>
  );
}
