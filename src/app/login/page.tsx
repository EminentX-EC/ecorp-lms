import "@/features/demo/home-layout.css";
import "@/features/portal/portal.css";
import { ActionForm } from "@/components/action-form";
import { login } from "../actions";
import { LoginStars } from "./login-stars";
export default function LoginPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  return (
    <main className="login-layout portal-login">
      <LoginStars />
      <section className="login-story">
        <div className="brand">
          <img
            src="/images/ecorp-logo.png"
            alt="ECORP"
            width="200"
            height="78"
          />
        </div>
        <div>
          <span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span>
          <h1>
            Học tập hôm nay.
            <br />
            Mở lối ngày mai.
          </h1>
          <p>
            Mỗi bài học là một bước tiến. Tiếp tục hành trình chinh phục tiếng
            Anh cùng ECORP.
          </p>
          <div className="story-lines">
            <span>01 / HỌC TẬP</span>
            <span>02 / LUYỆN TẬP</span>
            <span>03 / TIẾN BỘ</span>
          </div>
        </div>
        <p>Better English, Greater Opportunities</p>
      </section>
      <section className="login-form">
        <span className="pill">KHÔNG GIAN HỌC TẬP</span>
        <h2>Chào mừng trở lại</h2>
        <p>Đăng nhập bằng tài khoản ECORP của bạn.</p>
        {!configured ? (
          <p className="notice">
            Website đang chờ cấu hình kết nối Supabase. Quản trị viên cần thiết
            lập NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            trên Netlify, rồi triển khai lại.
          </p>
        ) : (
          <ActionForm action={login} label="Đăng nhập →">
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                placeholder="ban@example.com"
                required
              />
            </label>
            <label>
              Mật khẩu
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
          </ActionForm>
        )}
        <a href="/demo" className="live-link">
          Xem giao diện mẫu · dữ liệu minh họa
        </a>
        <p className="muted">
          Chưa có tài khoản hoặc cần đặt lại mật khẩu? Liên hệ giáo viên hoặc
          trung tâm ECORP để được hỗ trợ.
        </p>
      </section>
    </main>
  );
}
