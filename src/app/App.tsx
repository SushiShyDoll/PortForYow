import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/features/auth/AuthContext";
import { FoundationRouteShell, LegacyHtmlRedirect } from "@/app/routes/RouteStubs";

const MarketingPage = lazy(() =>
  import("@/features/marketing/MarketingPage").then((m) => ({ default: m.MarketingPage }))
);
const LoginPage = lazy(() =>
  import("@/features/auth/LoginPage").then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import("@/features/auth/SignupPage").then((m) => ({ default: m.SignupPage }))
);

function RouteLoadingFallback() {
  return (
    <main className="pf-foundation-shell">
      <p className="pf-foundation-kicker">Loading PortForYow…</p>
    </main>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<MarketingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route
              path="/portfolios"
              element={
                <FoundationRouteShell
                  title="Your PortForYows Dashboard"
                  milestone="Scheduled for Milestone 4"
                  description="Auth-guarded portfolio CRUD, filtering, and 15-template creation flow will be migrated in Milestone 4."
                />
              }
            />
            <Route
              path="/studio"
              element={
                <FoundationRouteShell
                  title="PortForYow Web Studio"
                  milestone="Scheduled for Milestones 5–7"
                  description="Zustand editor store, canvas direct-manipulation engine, Meyu command bus, and standalone HTML export will be migrated in Milestones 5–8."
                />
              }
            />

            {/* Legacy *.html compatibility redirects */}
            <Route path="/index.html" element={<LegacyHtmlRedirect to="/" />} />
            <Route path="/login.html" element={<LegacyHtmlRedirect to="/login" />} />
            <Route path="/signup.html" element={<LegacyHtmlRedirect to="/signup" />} />
            <Route path="/portfolios.html" element={<LegacyHtmlRedirect to="/portfolios" />} />
            <Route path="/studio.html" element={<LegacyHtmlRedirect to="/studio" />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
