/* ==========================================================================
   PortForYow — Shared Supabase Client, Auth Helpers & Portfolios CRUD API
   ========================================================================== */
(() => {
  const SUPABASE_URL = "https://andshonhztmlimdgpmmh.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_wOVW-J2OPHVRWcdF1BtHKQ_oAhrNXSx";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("[PortForYow] @supabase/supabase-js failed to load before supabase-client.js.");
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  function resolveAppUrl(relativePath = "portfolios.html") {
    const clean = sanitizeNextPath(relativePath, "portfolios.html");
    if (window.location.protocol === "file:") {
      const base = window.location.href.replace(/[^/]*$/, "");
      return `${base}${clean}`;
    }
    return new URL(clean, window.location.href).href;
  }

  function sanitizeNextPath(raw, fallback = "portfolios.html") {
    if (!raw || typeof raw !== "string") return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    // Disallow protocol-relative or external URLs
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) || trimmed.startsWith("//")) {
      return fallback;
    }
    const normalized = trimmed.replace(/^\/+/, "");
    // Only allow known app pages with optional query string / hash
    if (!/^(index|login|signup|portfolios|studio)\.html(\?[^#]*)?(#.*)?$/i.test(normalized)) {
      return fallback;
    }
    return normalized;
  }

  function slugifyHandle(input, fallback = "my-portfolio") {
    const clean = String(input || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/-{2,}/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    return clean || fallback;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getUserDisplayName(user) {
    if (!user) return "Creator";
    const meta = user.user_metadata || {};
    const name = meta.full_name || meta.name || meta.user_name;
    if (name && String(name).trim()) return String(name).trim();
    if (user.email) return user.email.split("@")[0];
    return "Creator";
  }

  function getUserInitials(user) {
    const name = getUserDisplayName(user);
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || "PF";
  }

  function getUserAvatar(user) {
    const meta = user?.user_metadata || {};
    const url = meta.avatar_url || meta.picture || "";
    return typeof url === "string" && /^https?:\/\//i.test(url) ? url : "";
  }

  function formatRelativeTime(iso) {
    if (!iso) return "Just now";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Just now";
    const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSec < 45) return "Just now";
    if (diffSec < 3600) {
      const mins = Math.floor(diffSec / 60);
      return `${mins}m ago`;
    }
    if (diffSec < 86400) {
      const hrs = Math.floor(diffSec / 3600);
      return `${hrs}h ago`;
    }
    if (diffSec < 86400 * 7) {
      const days = Math.floor(diffSec / 86400);
      return `${days}d ago`;
    }
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
    });
  }

  function friendlyAuthError(error) {
    const raw = error?.message || String(error || "Something went wrong. Please try again.");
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
      return "Google sign-in isn't enabled yet in your Supabase project. Enable the Google provider in Supabase Dashboard → Authentication → Providers.";
    }
    if (lower.includes("password should be at least")) {
      return "Your password must be at least 6 characters long.";
    }
    if (lower.includes("rate limit")) {
      return "Too many attempts right now. Please wait a moment and try again.";
    }
    return raw;
  }

  // Starter Template metadata mirrored from studio.js for rich creation cards in "Your PortForYows"
  const STARTER_TEMPLATES = [
    {
      id: "blank",
      name: "Blank Canvas",
      tagline: "Start from an empty artboard and compose freely",
      mode: "blank",
      bg: "#F7F7F5",
      accent: "#4E7276",
      text: "#1E2226",
    },
    {
      id: "kinetic-gallery",
      name: "Kinetic Gallery",
      tagline: "Floating pill navbar & tilted 3-card hero deck",
      mode: "template",
      bg: "#FFFFFF",
      accent: "#EA580C",
      text: "#0F172A",
    },
    {
      id: "retro-os",
      name: "Retro Desktop OS",
      tagline: "Playable classic OS menu bar & windowed folders",
      mode: "template",
      bg: "#F3EDE2",
      accent: "#2563EB",
      text: "#141413",
    },
    {
      id: "editorial-broadsheet",
      name: "Editorial Broadsheet",
      tagline: "Newsprint parchment & ruled serif columns",
      mode: "template",
      bg: "#F5EFE6",
      accent: "#1B1B18",
      text: "#1B1B18",
    },
    {
      id: "liquid-aurora",
      name: "Liquid Glass Aurora",
      tagline: "Translucent glass panels over ambient glow",
      mode: "template",
      bg: "#090B1A",
      accent: "#818CF8",
      text: "#F1F5F9",
    },
    {
      id: "bento-hub",
      name: "Bento Grid Hub",
      tagline: "Asymmetric modular dashboard & live status",
      mode: "template",
      bg: "#F6F7F9",
      accent: "#4F46E5",
      text: "#111827",
    },
    {
      id: "sidebar-dev",
      name: "Sticky Sidebar Dev",
      tagline: "Fixed bio sidebar paired with scrolling timeline",
      mode: "template",
      bg: "#0B1120",
      accent: "#38BDF8",
      text: "#E2E8F0",
    },
    {
      id: "swiss-archive",
      name: "Swiss Archive Index",
      tagline: "Crisp typographic directory & filterable archive",
      mode: "template",
      bg: "#F8F7F4",
      accent: "#E11D48",
      text: "#111111",
    },
    {
      id: "masonry-wall",
      name: "Masonry Visual Wall",
      tagline: "Staggered gallery built for visual storytellers",
      mode: "template",
      bg: "#121110",
      accent: "#F59E0B",
      text: "#F5F2EB",
    },
    {
      id: "dual-identity",
      name: "50/50 Dual Identity",
      tagline: "High-contrast split hero for two disciplines",
      mode: "template",
      bg: "#FAF9F6",
      accent: "#4E7276",
      text: "#1E2226",
    },
    {
      id: "noir-monochrome",
      name: "Noir Monochrome",
      tagline: "Dark editorial stack with typewriter identity pill",
      mode: "template",
      bg: "#111111",
      accent: "#E5E2DF",
      text: "#E8E8E8",
    },
  ];

  const PFAuth = {
    client,
    SUPABASE_URL,
    STARTER_TEMPLATES,
    resolveAppUrl,
    sanitizeNextPath,
    slugifyHandle,
    escapeHtml,
    getUserDisplayName,
    getUserInitials,
    getUserAvatar,
    formatRelativeTime,
    friendlyAuthError,

    async getSession() {
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      return data?.session || null;
    },

    async getUser() {
      const session = await this.getSession();
      if (!session) return null;
      const { data, error } = await client.auth.getUser();
      if (error) return session.user || null;
      return data?.user || null;
    },

    onAuthStateChange(callback) {
      return client.auth.onAuthStateChange(callback);
    },

    async signUpWithEmail({ email, password, fullName }) {
      const cleanEmail = String(email || "").trim();
      const cleanName = String(fullName || "").trim();
      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: resolveAppUrl("portfolios.html"),
        },
      });
      if (error) throw error;
      return data;
    },

    async signInWithEmail({ email, password }) {
      const cleanEmail = String(email || "").trim();
      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;
      return data;
    },

    async signInWithGoogle(nextPath = "portfolios.html") {
      if (window.location.protocol === "file:") {
        throw new Error(
          "Google sign-in requires serving PortForYow over http://localhost or https:// so Google can redirect back after login."
        );
      }
      const redirectTo = resolveAppUrl(nextPath);
      const { data, error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) throw error;
      return data;
    },

    async resetPassword(email) {
      const cleanEmail = String(email || "").trim();
      const { data, error } = await client.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: resolveAppUrl("login.html?reset=1"),
      });
      if (error) throw error;
      return data;
    },

    async updatePassword(newPassword) {
      const { data, error } = await client.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      return data;
    },

    async resendSignupEmail(email) {
      const cleanEmail = String(email || "").trim();
      const { data, error } = await client.auth.resend({
        type: "signup",
        email: cleanEmail,
        options: {
          emailRedirectTo: resolveAppUrl("portfolios.html"),
        },
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },

    async requireAuth(nextPath = "portfolios.html") {
      const session = await this.getSession();
      if (!session?.user) {
        const safeNext = sanitizeNextPath(nextPath, "portfolios.html");
        window.location.replace(`login.html?next=${encodeURIComponent(safeNext)}`);
        return null;
      }
      return session;
    },
  };

  const PFPortfolios = {
    async list() {
      const { data, error } = await client
        .from("portfolios")
        .select(
          "id, user_id, name, handle, description, template_id, mode, status, theme_bg, theme_accent, theme_text, section_count, data, created_at, updated_at"
        )
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },

    async get(id) {
      const { data, error } = await client
        .from("portfolios")
        .select(
          "id, user_id, name, handle, description, template_id, mode, status, theme_bg, theme_accent, theme_text, section_count, data, created_at, updated_at"
        )
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },

    async create(payload = {}) {
      const user = await PFAuth.getUser();
      if (!user) throw new Error("You must be signed in to create a PortForYow.");

      const name = String(payload.name || "Untitled PortForYow").trim().slice(0, 120) || "Untitled PortForYow";
      const handle = slugifyHandle(payload.handle || name);
      const description = String(payload.description || "").trim().slice(0, 500);

      const row = {
        user_id: user.id,
        name,
        handle,
        description,
        template_id: payload.template_id ?? null,
        mode: payload.mode || "blank",
        status: payload.status === "published" ? "published" : "draft",
        theme_bg: payload.theme_bg || "#111111",
        theme_accent: payload.theme_accent || "#4E7276",
        theme_text: payload.theme_text || "#E8E8E8",
        section_count: Number.isFinite(payload.section_count) ? Math.max(0, payload.section_count) : 0,
        data: payload.data && typeof payload.data === "object" ? payload.data : {},
      };

      const { data, error } = await client
        .from("portfolios")
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    async update(id, patch = {}) {
      const updates = {};
      if (patch.name !== undefined) {
        const cleanName = String(patch.name).trim().slice(0, 120);
        if (!cleanName) throw new Error("Portfolio name cannot be empty.");
        updates.name = cleanName;
      }
      if (patch.handle !== undefined) {
        updates.handle = slugifyHandle(patch.handle);
      }
      if (patch.description !== undefined) {
        updates.description = String(patch.description).trim().slice(0, 500);
      }
      if (patch.template_id !== undefined) updates.template_id = patch.template_id;
      if (patch.mode !== undefined) updates.mode = patch.mode;
      if (patch.status !== undefined) {
        updates.status = patch.status === "published" ? "published" : "draft";
      }
      if (patch.theme_bg !== undefined) updates.theme_bg = patch.theme_bg;
      if (patch.theme_accent !== undefined) updates.theme_accent = patch.theme_accent;
      if (patch.theme_text !== undefined) updates.theme_text = patch.theme_text;
      if (patch.section_count !== undefined) {
        updates.section_count = Math.max(0, Number(patch.section_count) || 0);
      }
      if (patch.data !== undefined && typeof patch.data === "object") {
        updates.data = patch.data;
      }

      const { data, error } = await client
        .from("portfolios")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },

    async duplicate(portfolio) {
      if (!portfolio) throw new Error("No portfolio selected to duplicate.");
      const copyName = `${portfolio.name || "Untitled PortForYow"} (Copy)`.slice(0, 120);
      const copyHandle = slugifyHandle(`${portfolio.handle || "portfolio"}-copy`);
      const clonedData = portfolio.data ? JSON.parse(JSON.stringify(portfolio.data)) : {};
      if (clonedData && typeof clonedData === "object") {
        clonedData.title = copyName;
        clonedData.handle = copyHandle;
      }
      return this.create({
        name: copyName,
        handle: copyHandle,
        description: portfolio.description || "",
        template_id: portfolio.template_id,
        mode: portfolio.mode || "blank",
        status: "draft",
        theme_bg: portfolio.theme_bg,
        theme_accent: portfolio.theme_accent,
        theme_text: portfolio.theme_text,
        section_count: portfolio.section_count || 0,
        data: clonedData,
      });
    },

    async remove(id) {
      const { error } = await client.from("portfolios").delete().eq("id", id);
      if (error) throw error;
      return true;
    },
  };

  window.pfSupabase = client;
  window.PFAuth = PFAuth;
  window.PFPortfolios = PFPortfolios;
})();
