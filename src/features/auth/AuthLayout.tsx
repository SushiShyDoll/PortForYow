import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/common/BrandMark";
import {
  MeyuMascot,
  preloadMeyuPoses,
  type MeyuAnimation,
  type MeyuPose,
} from "@/components/common/MeyuMascot";
import "@/styles/auth.css";

export interface AuthShowcasePoint {
  badge: string;
  content: ReactNode;
}

interface AuthLayoutProps {
  mode: "login" | "signup";
  nextQuery: string;
  eyebrow: string;
  heading: ReactNode;
  subcopy: string;
  meyuPose: MeyuPose;
  meyuAnimation: MeyuAnimation;
  meyuSpeech: string;
  points: AuthShowcasePoint[];
  headingId: string;
  children: ReactNode;
}

export function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function ArrowRightIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

export function AuthLayout({
  mode,
  nextQuery,
  eyebrow,
  heading,
  subcopy,
  meyuPose,
  meyuAnimation,
  meyuSpeech,
  points,
  headingId,
  children,
}: AuthLayoutProps) {
  useEffect(() => {
    preloadMeyuPoses(["welcome", "thinking", "celebrating", "confused", "presenting", "encouraging"]);
    document.title = mode === "login" ? "Log In — PortForYow" : "Create Account — PortForYow";
  }, [mode]);

  const loginLink = `/login${nextQuery}`;
  const signupLink = `/signup${nextQuery}`;

  return (
    <div className="pf-auth-root" data-auth-page={mode}>
      <header className="auth-topbar">
        <div className="auth-topbar-inner">
          <BrandMark to="/" size={20} />
          <nav className="auth-top-links" aria-label="Authentication navigation">
            <Link to="/" className="hide-sm">
              Home
            </Link>
            <Link to="/studio" className="hide-sm">
              Web Studio
            </Link>
            <Link to={mode === "login" ? signupLink : loginLink} className="auth-top-pill">
              {mode === "login" ? "Create Account" : "Log In"}
            </Link>
          </nav>
        </div>
      </header>

      <main className="auth-main">
        <section className="auth-shell" aria-labelledby={headingId}>
          <aside className="auth-showcase">
            <span className="reg-mark tl" aria-hidden="true" />
            <span className="reg-mark tr" aria-hidden="true" />
            <span className="reg-mark bl" aria-hidden="true" />
            <span className="reg-mark br" aria-hidden="true" />

            <div className="showcase-copy">
              <div className="showcase-eyebrow">
                <span className="dot" aria-hidden="true" />
                <span>{eyebrow}</span>
              </div>
              <h1>{heading}</h1>
              <p>{subcopy}</p>
            </div>

            <div className="showcase-stage">
              <div className="showcase-halo" aria-hidden="true" />
              <MeyuMascot
                id="authMeyu"
                pose={meyuPose}
                width="168px"
                height="168px"
                animation={meyuAnimation}
                shadow="soft"
                alt="Meyu studio mascot"
              />
              <p className="showcase-speech" id="authMeyuSpeech" aria-live="polite">
                {meyuSpeech}
              </p>
            </div>

            <ul className="showcase-points">
              {points.map((pt) => (
                <li key={pt.badge}>
                  <span className="pt-badge">{pt.badge}</span>
                  <span>{pt.content}</span>
                </li>
              ))}
            </ul>
          </aside>

          <div className="auth-panel">
            <div
              className="auth-mode-switch"
              role="navigation"
              aria-label="Switch between Log In and Sign Up"
            >
              <Link
                to={loginLink}
                className={mode === "login" ? "is-active" : undefined}
                aria-current={mode === "login" ? "page" : undefined}
              >
                Log In
              </Link>
              <Link
                to={signupLink}
                className={mode === "signup" ? "is-active" : undefined}
                aria-current={mode === "signup" ? "page" : undefined}
              >
                Sign Up
              </Link>
            </div>

            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
