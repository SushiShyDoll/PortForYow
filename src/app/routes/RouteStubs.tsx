import { Link, Navigate, useLocation } from "react-router-dom";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import { useAuth } from "@/features/auth/AuthContext";
import { getUserDisplayName } from "@/services/supabase/auth";

export function LegacyHtmlRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}

interface FoundationShellProps {
  title: string;
  milestone: string;
  description: string;
}

export function FoundationRouteShell({ title, milestone, description }: FoundationShellProps) {
  const { user, loading } = useAuth();

  return (
    <main className="pf-foundation-shell">
      <div className="pf-foundation-card">
        <MeyuMascot pose="working" width={88} animation="breathe" />
        <p className="pf-foundation-kicker">PortForYow React Foundation · {milestone}</p>
        <h1>{title}</h1>
        <p className="pf-foundation-desc">{description}</p>
        <p className="pf-foundation-status">
          Supabase Auth:{" "}
          <strong>
            {loading
              ? "Checking session..."
              : user
                ? `Signed in as ${getUserDisplayName(user)}`
                : "Connected (signed out)"}
          </strong>
        </p>
        <nav className="pf-foundation-nav" aria-label="Migration routes">
          <Link to="/">Home</Link>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign Up</Link>
          <Link to="/portfolios">Portfolios</Link>
          <Link to="/studio">Studio</Link>
        </nav>
      </div>
    </main>
  );
}
