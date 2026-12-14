import {
  BookOpen,
  ChartNoAxesCombined,
  Rocket,
  GraduationCap,
  Headphones,
  ShieldCheck,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

// Stagger fixed positions so mounting the form never reshuffles the sky.
function RisingStars({ outside = false }: { outside?: boolean }) {
  // Three stars share each transform. Mobile keeps only the 13 inner groups.
  const count = outside ? 12 : 13;
  return (
    <div
      className={outside ? "login-stars login-stars-outer" : "login-stars"}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => {
        const duration = 10 + ((i * 7) % 8);
        const x = (((i * 11) % count) + 0.5) / count;
        return (
          <i
            key={i}
            style={
              {
                "--x": x,
                "--position": ((i * 0.618 + 0.12) % 1) * 90 + 5 + "%",
                "--rise-time": duration + "s",
                "--phase": -duration * ((i * 0.618 + 0.12) % 1) + "s",
                "--drift": (i % 2 ? 1 : -1) * (6 + (i % 12)) + "px",
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
export function LoginLayout({ children }: { children: ReactNode }) {
  return (
    <main className="ecorp-login" lang="en">
      <RisingStars outside />
      <div className="ecorp-login-card">
        <section className="ecorp-login-story" aria-label="ECORP Learning">
          <RisingStars />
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
                <span>Please contact your teacher or ECORP!</span>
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
