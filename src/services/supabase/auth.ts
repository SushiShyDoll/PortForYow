import type { AuthChangeEvent, Session, User } from "@supabase/supabase-js";
import { supabase } from "./client";

const ALLOWED_SPA_ROUTES = /^\/?(login|signup|portfolios|studio)?(\?[^#]*)?(#.*)?$/i;
const LEGACY_HTML_MAP: Record<string, string> = {
  "index.html": "/",
  "login.html": "/login",
  "signup.html": "/signup",
  "portfolios.html": "/portfolios",
  "studio.html": "/studio",
};

/**
 * Normalizes and validates redirect paths to prevent open redirects while
 * preserving compatibility with legacy `*.html` links.
 */
export function sanitizeNextPath(raw: string | null | undefined, fallback = "/portfolios"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return fallback;
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, "");
  const legacyMatch = withoutLeadingSlash.match(
    /^(index|login|signup|portfolios|studio)\.html(\?[^#]*)?(#.*)?$/i
  );
  if (legacyMatch) {
    const base = LEGACY_HTML_MAP[`${legacyMatch[1].toLowerCase()}.html`] ?? fallback;
    return `${base}${legacyMatch[2] ?? ""}${legacyMatch[3] ?? ""}`;
  }

  if (ALLOWED_SPA_ROUTES.test(trimmed)) {
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  }

  return fallback;
}

export function resolveAppUrl(relativePath = "/portfolios"): string {
  const clean = sanitizeNextPath(relativePath, "/portfolios");
  return new URL(clean, window.location.origin).href;
}

export function slugifyHandle(input: string | null | undefined, fallback = "my-portfolio"): string {
  const clean = String(input ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || fallback;
}

export function getUserDisplayName(user: User | null | undefined): string {
  if (!user) return "Creator";
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name = meta.full_name || meta.name || meta.user_name;
  if (typeof name === "string" && name.trim()) return name.trim();
  if (user.email) return user.email.split("@")[0];
  return "Creator";
}

export function getUserInitials(user: User | null | undefined): string {
  const name = getUserDisplayName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || "PF";
}

export function getUserAvatar(user: User | null | undefined): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const url = meta.avatar_url || meta.picture || "";
  return typeof url === "string" && /^https?:\/\//i.test(url) ? url : "";
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 45) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)}d ago`;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

export function friendlyAuthError(error: unknown): string {
  const raw =
    typeof error === "object" && error !== null && "message" in error
      ? String((error as { message?: unknown }).message ?? "")
      : String(error ?? "Something went wrong. Please try again.");
  const lower = raw.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Double-check your credentials or sign in with Google.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address first—check your inbox for the verification link from PortForYow.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("provider is not enabled") || lower.includes("unsupported provider")) {
    return "Google sign-in isn't enabled yet in your Supabase project. Enable the Google provider in Supabase Dashboard -> Authentication -> Providers.";
  }
  if (lower.includes("password should be at least")) {
    return "Your password must be at least 6 characters long.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts right now. Please wait a moment and try again.";
  }
  return raw || "Something went wrong. Please try again.";
}

export const authService = {
  async getSession(): Promise<Session | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session ?? null;
  },

  async getUser(): Promise<User | null> {
    const session = await this.getSession();
    if (!session) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error) return session.user ?? null;
    return data.user ?? null;
  },

  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange(callback);
  },

  async signUpWithEmail(params: { email: string; password: string; fullName: string }) {
    const { data, error } = await supabase.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        data: { full_name: params.fullName.trim() },
        emailRedirectTo: resolveAppUrl("/portfolios"),
      },
    });
    if (error) throw error;
    return data;
  },

  async signInWithEmail(params: { email: string; password: string }) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: params.email.trim(),
      password: params.password,
    });
    if (error) throw error;
    return data;
  },

  async signInWithGoogle(nextPath = "/portfolios") {
    const redirectTo = resolveAppUrl(nextPath);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) throw error;
    return data;
  },

  async resetPassword(email: string) {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: resolveAppUrl("/login?reset=1"),
    });
    if (error) throw error;
    return data;
  },

  async updatePassword(newPassword: string) {
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  },

  async resendSignupEmail(email: string) {
    const { data, error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: resolveAppUrl("/portfolios") },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
};
