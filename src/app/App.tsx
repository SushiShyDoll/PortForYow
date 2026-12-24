import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/features/auth/AuthContext";
import { FoundationRouteShell, LegacyHtmlRedirect } from "@/app/routes/RouteStubs";

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <FoundationRouteShell
                title="Marketing & Showcase"
                milestone="Scheduled for Milestone 3"
                description="React + Vite + TypeScript foundation is live. Marketing showcase & template inspector will be migrated in Milestone 3."
              />
            }
          />
          <Route
            path="/login"
            element={
              <FoundationRouteShell
                title="Log In"
                milestone="Scheduled for Milestone 3"
                description="Supabase email/password, Google OAuth, and password recovery will be wired into this route in Milestone 3."
              />
            }
          />
          <Route
            path="/signup"
            element={
              <FoundationRouteShell
                title="Sign Up"
                milestone="Scheduled for Milestone 3"
                description="Account registration, password strength meter, and email verification will be wired into this route in Milestone 3."
              />
            }
          />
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

          {/* Legacy *.html compatibility redirects (preserves Supabase OAuth & bookmarked URLs) */}
          <Route path="/index.html" element={<LegacyHtmlRedirect to="/" />} />
          <Route path="/login.html" element={<LegacyHtmlRedirect to="/login" />} />
          <Route path="/signup.html" element={<LegacyHtmlRedirect to="/signup" />} />
          <Route path="/portfolios.html" element={<LegacyHtmlRedirect to="/portfolios" />} />
          <Route path="/studio.html" element={<LegacyHtmlRedirect to="/studio" />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
