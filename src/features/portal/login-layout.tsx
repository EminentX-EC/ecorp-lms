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
    <main className="ecorp-login" lang="en">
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
              Find your voice.
              <br />
              <span>Make it heard.</span>
            </h1>
            <p>
              The more you use English to express your ideas, the more naturally
              the words will come.
            </p>
          </div>
          <div
            className="ecorp-login-journey"
            aria-label="Your learning journey"
          >
            <span>
              <BookOpen size={28} aria-hidden="true" />
              <span>
                Learn with
                <br />
                purpose
              </span>
            </span>
            <span>
              <ChartNoAxesCombined size={28} aria-hidden="true" />
              <span>
                Practise
                <br />
                daily
              </span>
            </span>
            <span>
              <Rocket size={28} aria-hidden="true" />
              <span>
                Speak with
                <br />
                confidence
              </span>
            </span>
          </div>
        </section>
        <section className="ecorp-login-panel" aria-labelledby="signin-title">
          <div className="ecorp-login-panel-inner">
            <span className="ecorp-login-emblem">
              <GraduationCap size={28} aria-hidden="true" />
            </span>
            <h2 id="signin-title">Welcome back!</h2>
            <p className="ecorp-signin-description">
              Sign in to your ECORP account.
            </p>
            {children}
            <div className="ecorp-signin-help">
              <Headphones size={19} aria-hidden="true" />
              <p>
                Need help signing in?
                <br />
                <span>Contact your teacher or your ECORP centre.</span>
              </p>
            </div>
          </div>
          <div className="ecorp-signin-footer">
            <ShieldCheck size={15} aria-hidden="true" />
            Accounts are provided by ECORP.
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
