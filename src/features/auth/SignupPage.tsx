import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { MeyuAnimation, MeyuPose } from "@/components/common/MeyuMascot";
import { useAuth } from "@/features/auth/AuthContext";
import { ArrowRightIcon, AuthLayout, GoogleIcon } from "@/features/auth/AuthLayout";
import {
  authService,
  friendlyAuthError,
  sanitizeNextPath,
} from "@/services/supabase/auth";

type AlertState = { type: "error" | "success" | "info"; message: string } | null;

function scorePassword(pw: string): { level: number; text: string } {
  if (!pw) return { level: 0, text: "Use at least 8 characters with letters & numbers" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  const level = Math.max(1, Math.min(4, score));
  const labels = [
    "Use at least 8 characters with letters & numbers",
    "Weak — add more characters or numbers",
    "Fair — a capital letter or symbol makes it stronger",
    "Good password",
    "Strong password",
  ];
  return { level, text: labels[level] };
}

export function SignupPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const rawNext = searchParams.get("next");
  const nextPath = sanitizeNextPath(rawNext, "/portfolios");
  const nextQuery = rawNext ? `?next=${encodeURIComponent(nextPath)}` : "";

  const [alert, setAlert] = useState<AlertState>(null);
  const [meyuPose, setMeyuPose] = useState<MeyuPose>("encouraging");
  const [meyuAnim, setMeyuAnim] = useState<MeyuAnimation>("float");
  const [meyuSpeech, setMeyuSpeech] = useState(
    "Choose Google for 1-click sign up, or create an account with your email!"
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const strength = scorePassword(password);

  useEffect(() => {
    if (!authLoading && user) {
      navigate(nextPath, { replace: true });
    }
  }, [authLoading, user, navigate, nextPath]);

  const handleGoogleSignUp = async () => {
    setAlert(null);
    setGoogleLoading(true);
    setMeyuPose("thinking");
    setMeyuSpeech("Opening Google so you can pick your account...");
    try {
      await authService.signInWithGoogle(nextPath);
    } catch (err) {
      setGoogleLoading(false);
      setAlert({ type: "error", message: friendlyAuthError(err) });
      setMeyuPose("confused");
      setMeyuSpeech("Couldn't launch Google sign-in right now.");
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    if (!cleanName) {
      setAlert({
        type: "error",
        message: "Please enter your name so Meyu knows what to call you.",
      });
      return;
    }
    if (!cleanEmail) {
      setAlert({ type: "error", message: "Please enter a valid email address." });
      return;
    }
    if (password.length < 6) {
      setAlert({ type: "error", message: "Password must be at least 6 characters long." });
      return;
    }
    if (password !== confirm) {
      setAlert({
        type: "error",
        message: "Passwords do not match. Please double-check both fields.",
      });
      setMeyuPose("confused");
      setMeyuSpeech("Oops! Your two password fields don't match.");
      return;
    }

    setSubmitting(true);
    setMeyuPose("thinking");
    setMeyuSpeech("Setting up your PortForYow studio account...");

    try {
      const data = await authService.signUpWithEmail({
        email: cleanEmail,
        password,
        fullName: cleanName,
      });

      if (data.session) {
        setAlert({ type: "success", message: "Account created! Taking you to Your PortForYows..." });
        setMeyuPose("celebrating");
        setMeyuAnim("celebrate");
        setMeyuSpeech(`Welcome aboard, ${cleanName}! Let's build your first PortForYow.`);
        window.setTimeout(() => navigate(nextPath, { replace: true }), 650);
      } else {
        setPendingEmail(cleanEmail);
        setSubmitting(false);
        setMeyuPose("presenting");
        setMeyuSpeech("Almost there! Confirm your email to unlock Your PortForYows.");
      }
    } catch (err) {
      setSubmitting(false);
      setAlert({ type: "error", message: friendlyAuthError(err) });
      setMeyuPose("confused");
      setMeyuSpeech("Couldn't create that account yet.");
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    setAlert(null);
    setResending(true);
    try {
      await authService.resendSignupEmail(pendingEmail);
      setAlert({ type: "success", message: `Verification link re-sent to ${pendingEmail}.` });
    } catch (err) {
      setAlert({ type: "error", message: friendlyAuthError(err) });
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      mode="signup"
      nextQuery={nextQuery}
      eyebrow="New Creator Account"
      heading={
        <>
          Craft &amp; keep all <em>Your PortForYows.</em>
        </>
      }
      subcopy="Build one portfolio for design roles, another for engineering, or a visual archive—all saved under your account."
      meyuPose={meyuPose}
      meyuAnimation={meyuAnim}
      meyuSpeech={meyuSpeech}
      headingId="signup-heading"
      points={[
        { badge: "01", content: "Create, edit, duplicate & delete multiple portfolios" },
        { badge: "02", content: "Start blank, pick from 15 worlds, or roll Surprise Me" },
        { badge: "03", content: "Export clean standalone HTML anytime" },
      ]}
    >
      {alert && (
        <div className={`auth-alert is-${alert.type}`} role="alert">
          {alert.message}
        </div>
      )}

      {!pendingEmail ? (
        <div>
          <h2 className="auth-heading" id="signup-heading">
            Create your account
          </h2>
          <p className="auth-subheading">
            Sign up with Google or create an account with your email.
          </p>

          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleSignUp}
            disabled={googleLoading || submitting}
          >
            {googleLoading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="auth-divider">
            <span>or create with email</span>
          </div>

          <form className="auth-form" onSubmit={handleSignupSubmit} noValidate>
            <div className="field">
              <label htmlFor="signupName">Full name</label>
              <input
                type="text"
                id="signupName"
                name="fullName"
                className="auth-input"
                placeholder="Alex Rivera"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="signupEmail">Email address</label>
              <input
                type="email"
                id="signupEmail"
                name="email"
                className="auth-input"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="signupPassword">Password</label>
              <div className="input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  id="signupPassword"
                  name="password"
                  className="auth-input"
                  placeholder="Create a password (min. 6 chars)"
                  autoComplete="new-password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-pw-btn"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <div className="pw-strength" data-level={strength.level} aria-live="polite">
                <div className="pw-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <span className="pw-hint">{strength.text}</span>
              </div>
            </div>

            <div className="field">
              <label htmlFor="signupConfirm">Confirm password</label>
              <div className="input-wrap">
                <input
                  type={showConfirm ? "text" : "password"}
                  id="signupConfirm"
                  name="confirmPassword"
                  className="auth-input"
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-pw-btn"
                  aria-pressed={showConfirm}
                  onClick={() => setShowConfirm((v) => !v)}
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={submitting || googleLoading}
            >
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </form>

          <p className="auth-footer-note">
            Already have an account? <Link to={`/login${nextQuery}`}>Sign in</Link>
          </p>
        </div>
      ) : (
        <div className="verify-card">
          <h2>Confirm your email to continue</h2>
          <p>
            We sent a verification link to <strong>{pendingEmail}</strong>. Click the link in your
            inbox and you&apos;ll land straight inside <strong>Your PortForYows</strong>.
          </p>
          <div className="verify-actions">
            <button
              type="button"
              className="btn-secondary-inline"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? "Resending..." : "Resend verification email"}
            </button>
            <Link to={`/login${nextQuery}`} className="btn-secondary-inline">
              Go to Log In →
            </Link>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
