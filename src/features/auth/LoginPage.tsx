import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import type { MeyuAnimation, MeyuPose } from "@/components/common/MeyuMascot";
import { useAuth } from "@/features/auth/AuthContext";
import { ArrowRightIcon, AuthLayout, GoogleIcon } from "@/features/auth/AuthLayout";
import {
  authService,
  friendlyAuthError,
  sanitizeNextPath,
} from "@/services/supabase/auth";

type LoginPanel = "primary" | "forgot" | "reset";
type AlertState = { type: "error" | "success" | "info"; message: string } | null;

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const rawNext = searchParams.get("next");
  const nextPath = sanitizeNextPath(rawNext, "/portfolios");
  const nextQuery = rawNext ? `?next=${encodeURIComponent(nextPath)}` : "";
  const isResetFlow = searchParams.get("reset") === "1";

  const [panel, setPanel] = useState<LoginPanel>("primary");
  const [alert, setAlert] = useState<AlertState>(null);
  const [meyuPose, setMeyuPose] = useState<MeyuPose>("welcome");
  const [meyuAnim, setMeyuAnim] = useState<MeyuAnimation>("float");
  const [meyuSpeech, setMeyuSpeech] = useState(
    "Welcome back! Sign in with Google or your PortForYow account."
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Surface OAuth errors passed in query or hash
  useEffect(() => {
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
    const urlError =
      searchParams.get("error_description") ||
      searchParams.get("error") ||
      hashParams.get("error_description");
    if (urlError) {
      setAlert({ type: "error", message: friendlyAuthError(urlError) });
      setMeyuPose("confused");
      setMeyuSpeech("Something interrupted sign-in. Let's try again.");
    }
  }, [searchParams, location.hash]);

  // Listen for Supabase PASSWORD_RECOVERY event
  useEffect(() => {
    const { data } = authService.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setPanel("reset");
        setAlert({ type: "info", message: "Choose a new password for your PortForYow account." });
        setMeyuPose("encouraging");
        setMeyuSpeech("Set a fresh password and you'll be right back in!");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Redirect already signed-in users unless completing password reset
  useEffect(() => {
    if (!authLoading && user && !isResetFlow && panel !== "reset") {
      navigate(nextPath, { replace: true });
    }
  }, [authLoading, user, isResetFlow, panel, navigate, nextPath]);

  const handleGoogleSignIn = async () => {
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

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setAlert({ type: "error", message: "Please enter both your email and password." });
      setMeyuPose("confused");
      setMeyuSpeech("Both email and password are needed to sign in.");
      return;
    }

    setSubmitting(true);
    setMeyuPose("thinking");
    setMeyuSpeech("Checking your credentials...");
    try {
      await authService.signInWithEmail({ email: cleanEmail, password });
      setAlert({ type: "success", message: "Signed in! Opening Your PortForYows..." });
      setMeyuPose("celebrating");
      setMeyuAnim("celebrate");
      setMeyuSpeech("Welcome back! Let's open Your PortForYows.");
      window.setTimeout(() => navigate(nextPath, { replace: true }), 550);
    } catch (err) {
      setSubmitting(false);
      setAlert({ type: "error", message: friendlyAuthError(err) });
      setMeyuPose("confused");
      setMeyuSpeech("Those credentials didn't match. Want to try again?");
    }
  };

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    const cleanEmail = forgotEmail.trim();
    if (!cleanEmail) {
      setAlert({
        type: "error",
        message: "Please enter the email address associated with your account.",
      });
      return;
    }

    setSubmitting(true);
    setMeyuPose("thinking");
    setMeyuSpeech("Sending your password reset email...");
    try {
      await authService.resetPassword(cleanEmail);
      setAlert({
        type: "success",
        message: `Password reset link sent to ${cleanEmail}. Check your inbox and spam folder.`,
      });
      setMeyuPose("presenting");
      setMeyuSpeech("Check your inbox for the reset link!");
    } catch (err) {
      setAlert({ type: "error", message: friendlyAuthError(err) });
      setMeyuPose("confused");
      setMeyuSpeech("Couldn't send that reset link.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAlert(null);
    if (newPassword.length < 6) {
      setAlert({ type: "error", message: "New password must be at least 6 characters." });
      return;
    }

    setSubmitting(true);
    try {
      await authService.updatePassword(newPassword);
      setAlert({ type: "success", message: "Password updated! Taking you to Your PortForYows..." });
      setMeyuPose("celebrating");
      setMeyuAnim("celebrate");
      setMeyuSpeech("All set! Redirecting you now...");
      window.setTimeout(() => navigate(nextPath, { replace: true }), 900);
    } catch (err) {
      setSubmitting(false);
      setAlert({ type: "error", message: friendlyAuthError(err) });
      setMeyuPose("confused");
      setMeyuSpeech("Couldn't update your password.");
    }
  };

  return (
    <AuthLayout
      mode="login"
      nextQuery={nextQuery}
      eyebrow="Studio Access · Cloud Sync"
      heading={
        <>
          Return to <em>Your PortForYows.</em>
        </>
      }
      subcopy="Pick up right where you left off—edit multiple portfolios, switch worlds, and publish whenever you're ready."
      meyuPose={meyuPose}
      meyuAnimation={meyuAnim}
      meyuSpeech={meyuSpeech}
      headingId="login-heading"
      points={[
        {
          badge: "01",
          content: (
            <>
              Manage unlimited portfolios in <strong>Your PortForYows</strong>
            </>
          ),
        },
        { badge: "02", content: "Save desktop & mobile studio layouts to the cloud" },
        { badge: "03", content: "Duplicate, rename, or publish any portfolio in one click" },
      ]}
    >
      {alert && (
        <div className={`auth-alert is-${alert.type}`} role="alert">
          {alert.message}
        </div>
      )}

      {panel === "primary" && (
        <div>
          <h2 className="auth-heading" id="login-heading">
            Sign in to your account
          </h2>
          <p className="auth-subheading">
            Continue with Google or sign in using your email and password.
          </p>

          <button
            type="button"
            className="btn-google"
            onClick={handleGoogleSignIn}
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
            <span>or sign in with email</span>
          </div>

          <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
            <div className="field">
              <label htmlFor="loginEmail">Email address</label>
              <input
                type="email"
                id="loginEmail"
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
              <div className="field-head">
                <label htmlFor="loginPassword">Password</label>
                <button
                  type="button"
                  className="field-link-btn"
                  onClick={() => {
                    setAlert(null);
                    setForgotEmail(email);
                    setPanel("forgot");
                    setMeyuPose("encouraging");
                    setMeyuSpeech("No worries — we'll email you a quick recovery link.");
                  }}
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  id="loginPassword"
                  name="password"
                  className="auth-input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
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
            </div>

            <button
              type="submit"
              className="btn-submit"
              disabled={submitting || googleLoading}
            >
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </form>

          <p className="auth-footer-note">
            New to PortForYow? <Link to={`/signup${nextQuery}`}>Create an account</Link>
          </p>
        </div>
      )}

      {panel === "forgot" && (
        <div>
          <h2 className="auth-heading">Reset your password</h2>
          <p className="auth-subheading">
            Enter your account email and we&apos;ll send you a reset link.
          </p>

          <form className="auth-form" onSubmit={handleForgotSubmit} noValidate>
            <div className="field">
              <label htmlFor="forgotEmail">Email address</label>
              <input
                type="email"
                id="forgotEmail"
                className="auth-input"
                placeholder="you@example.com"
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Sending link...</span>
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>
            <button
              type="button"
              className="btn-secondary-inline"
              onClick={() => {
                setAlert(null);
                setPanel("primary");
                setMeyuPose("welcome");
                setMeyuSpeech("Welcome back! Ready to work on Your PortForYows.");
              }}
            >
              ← Back to Sign In
            </button>
          </form>
        </div>
      )}

      {panel === "reset" && (
        <div>
          <h2 className="auth-heading">Choose a new password</h2>
          <p className="auth-subheading">
            Enter a new password to regain access to Your PortForYows.
          </p>

          <form className="auth-form" onSubmit={handleResetPasswordSubmit} noValidate>
            <div className="field">
              <label htmlFor="newPassword">New password</label>
              <div className="input-wrap">
                <input
                  type={showNewPassword ? "text" : "password"}
                  id="newPassword"
                  className="auth-input"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-pw-btn"
                  aria-pressed={showNewPassword}
                  onClick={() => setShowNewPassword((v) => !v)}
                >
                  {showNewPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Updating password...</span>
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        </div>
      )}
    </AuthLayout>
  );
}
