import {
  BookOpen,
  ChartNoAxesCombined,
  Rocket,
  GraduationCap,
  Headphones,
  ShieldCheck,
} from "lucide-react";
import type { ReactNode } from "react";
export function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <main className="ecorp-login">
      <div className="ecorp-login-card">
        <section className="ecorp-login-story" aria-label="ECORP Learning">
          <img
            className="ecorp-login-logo"
            src="/images/ecorp-logo.png"
            alt="ECORP — Be a better version"
            width={200}
            height={78}
          />
          <div className="ecorp-login-message">
            <span className="ecorp-login-eyebrow">
              <span />
              YOUR NEXT CHAPTER
            </span>
            <h1>
              Mỗi ngày học tập.
              <br />
              <span>Một bước tiến xa.</span>
            </h1>
            <p>
              Tiếp tục hành trình chinh phục tiếng Anh và trở thành phiên bản
              tốt hơn cùng ECORP.
            </p>
          </div>
          <div className="ecorp-login-journey" aria-label="Hành trình học tập">
            <span>
              <BookOpen size={28} aria-hidden="true" />
              <span>
                Học tập
                <br />
                hiệu quả
              </span>
            </span>
            <span>
              <ChartNoAxesCombined size={28} aria-hidden="true" />
              <span>
                Luyện tập
                <br />
                cá nhân hóa
              </span>
            </span>
            <span>
              <Rocket size={28} aria-hidden="true" />
              <span>
                Tiến bộ
                <br />
                bền vững
              </span>
            </span>
          </div>
        </section>
        <section className="ecorp-login-panel" aria-labelledby="signin-title">
          <div className="ecorp-login-panel-inner">
            <span className="ecorp-login-emblem">
              <GraduationCap size={28} aria-hidden="true" />
            </span>
            <h2 id="signin-title">Chào mừng trở lại!</h2>
            <p className="ecorp-signin-description">
              Đăng nhập để tiếp tục hành trình của bạn.
            </p>
            {children}
            <div className="ecorp-signin-help">
              <Headphones size={19} aria-hidden="true" />
              <p>
                Cần hỗ trợ đăng nhập?
                <br />
                <span>Liên hệ giáo viên hoặc trung tâm ECORP.</span>
              </p>
            </div>
          </div>
          <div className="ecorp-signin-footer">
            <ShieldCheck size={15} aria-hidden="true" />
            Tài khoản được cung cấp bởi ECORP
          </div>
        </section>
      </div>
      <footer className="ecorp-login-footer">
        ECORP English<span aria-hidden="true">·</span>Better English, Greater
        Opportunities
      </footer>
    </main>
  );
}
