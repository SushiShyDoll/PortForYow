import { Navigate, useLocation } from "react-router-dom";

export function LegacyHtmlRedirect({ to }: { to: string }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}
