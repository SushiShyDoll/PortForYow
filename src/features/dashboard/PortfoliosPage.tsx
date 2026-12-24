import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandMark } from "@/components/common/BrandMark";
import {
  MeyuMascot,
  preloadMeyuPoses,
  type MeyuPose,
} from "@/components/common/MeyuMascot";
import { useAuth } from "@/features/auth/AuthContext";
import {
  CreatePortfolioModal,
  DeletePortfolioModal,
  EditPortfolioModal,
} from "@/features/dashboard/PortfolioModals";
import { getTemplateById } from "@/features/portfolios/templateRegistry";
import {
  formatRelativeTime,
  getUserAvatar,
  getUserDisplayName,
  getUserInitials,
} from "@/services/supabase/auth";
import { portfoliosService } from "@/services/supabase/portfolios";
import type { PortfolioRecord } from "@/types/supabase";
import "@/styles/portfolios.css";

type StatusFilter = "all" | "published" | "draft";
type SortMode = "updated" | "newest" | "name";

interface ToastState {
  pose: MeyuPose;
  title: string;
  message: string;
  error?: boolean;
}

function getModeLabel(p: PortfolioRecord): string {
  if (p.template_id && p.template_id !== "blank") {
    const found = getTemplateById(p.template_id);
    if (found) return found.name;
  }
  if (p.mode === "surprise") return "Surprise Me";
  if (p.mode === "ai") return "Meyu AI Design";
  if (p.mode === "template") return "Template";
  return "Blank Canvas";
}

export function PortfoliosPage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();

  const [portfolios, setPortfolios] = useState<PortfolioRecord[]>([]);
  const [fetching, setFetching] = useState(true);
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortMode>("updated");

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<PortfolioRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PortfolioRecord | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((next: ToastState) => {
    setToast(next);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    document.title = "Your PortForYows — PortForYow";
    preloadMeyuPoses(["welcome", "celebrating", "confused", "presenting", "working"]);
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Auth guard
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login?next=%2Fportfolios", { replace: true });
    }
  }, [authLoading, user, navigate]);

  // Fetch user portfolios once signed in
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setFetching(true);
    portfoliosService
      .list()
      .then((rows) => {
        if (!cancelled) {
          setPortfolios(rows);
          setFetching(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetching(false);
          showToast({
            pose: "confused",
            title: "Couldn't load Your PortForYows",
            message: err instanceof Error ? err.message : "Check your connection and refresh.",
            error: true,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  // Close active modal on Escape + lock body scroll while any modal is open
  const anyModalOpen = createOpen || Boolean(editTarget) || Boolean(deleteTarget);
  useEffect(() => {
    if (!anyModalOpen) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCreateOpen(false);
        setEditTarget(null);
        setDeleteTarget(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [anyModalOpen]);

  const counts = useMemo(() => {
    const total = portfolios.length;
    const published = portfolios.filter((p) => p.status === "published").length;
    return { total, published, draft: total - published };
  }, [portfolios]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = portfolios.filter((p) => {
      if (activeFilter === "published" && p.status !== "published") return false;
      if (activeFilter === "draft" && p.status !== "draft") return false;
      if (!q) return true;
      return (
        (p.name || "").toLowerCase().includes(q) ||
        (p.handle || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.template_id || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "newest") {
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }
      return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
    });
  }, [portfolios, activeFilter, searchQuery, sortBy]);

  const handleDuplicate = async (item: PortfolioRecord) => {
    setDuplicatingId(item.id);
    try {
      const created = await portfoliosService.duplicate(item);
      setPortfolios((prev) => [created, ...prev]);
      showToast({
        pose: "celebrating",
        title: "PortForYow duplicated",
        message: `Created "${created.name}".`,
      });
    } catch (err) {
      showToast({
        pose: "confused",
        title: "Could not duplicate",
        message: err instanceof Error ? err.message : "Please try again.",
        error: true,
      });
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (err) {
      setSigningOut(false);
      showToast({
        pose: "confused",
        title: "Sign out failed",
        message: err instanceof Error ? err.message : "Please try again.",
        error: true,
      });
    }
  };

  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);
  const avatarUrl = getUserAvatar(user);
  const isFiltering = Boolean(searchQuery.trim()) || activeFilter !== "all";

  const statsLine = fetching
    ? "Loading your portfolio collection..."
    : counts.total === 0
      ? "No portfolios yet — create your first PortForYow to begin."
      : `${counts.total} ${counts.total === 1 ? "portfolio" : "portfolios"} · ${counts.published} published · ${counts.draft} ${counts.draft === 1 ? "draft" : "drafts"}`;

  if (authLoading || !user) {
    return (
      <main className="pf-foundation-shell">
        <p className="pf-foundation-kicker">Checking your session…</p>
      </main>
    );
  }

  return (
    <div className="pf-dash-root">
      {/* Sticky Top Masthead */}
      <header className="dash-header">
        <div className="container dash-header-inner">
          <BrandMark to="/" size={20} />

          <nav className="dash-nav" aria-label="Dashboard navigation">
            <Link to="/portfolios" className="is-active" aria-current="page">
              Your PortForYows
            </Link>
            <Link to="/studio">Web Studio</Link>
            <Link to="/">Home</Link>
          </nav>

          <div className="account-cluster">
            <div className="user-pill" title="Signed-in account">
              <span className="user-avatar">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} referrerPolicy="no-referrer" />
                ) : (
                  initials
                )}
              </span>
              <span className="user-meta">
                <span className="user-name">{displayName}</span>
                <span className="user-email">{user.email || ""}</span>
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSignOut}
              disabled={signingOut}
            >
              {signingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>
      </header>

      <main className="dash-main">
        <div className="container">
          {/* Hero Header */}
          <section className="dash-hero" aria-labelledby="portfolios-heading">
            <div>
              <span className="hero-eyebrow">✦ Portfolio Workspace · Cloud Synced</span>
              <h1 id="portfolios-heading">
                Your <em>PortForYows</em>
              </h1>
              <p className="hero-subtitle">{statsLine}</p>
            </div>

            <div className="hero-actions">
              <Link to="/studio?mode=surprise" className="btn btn-outline">
                <span>✦ Surprise Me</span>
              </Link>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCreateOpen(true)}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
                <span>New PortForYow</span>
              </button>
            </div>
          </section>

          {/* Search, Filter & Sort Toolbar */}
          <section className="dash-toolbar" aria-label="Filter and sort portfolios">
            <div className="toolbar-left">
              <div className="search-box">
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  type="search"
                  className="search-input"
                  placeholder="Search Your PortForYows..."
                  aria-label="Search Your PortForYows"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="filter-pills" role="tablist" aria-label="Filter by status">
                {(
                  [
                    { id: "all", label: "All", count: counts.total },
                    { id: "published", label: "Published", count: counts.published },
                    { id: "draft", label: "Drafts", count: counts.draft },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    className={`filter-pill ${activeFilter === pill.id ? "is-active" : ""}`}
                    role="tab"
                    aria-selected={activeFilter === pill.id}
                    onClick={() => setActiveFilter(pill.id)}
                  >
                    <span>{pill.label}</span>
                    <span className="pill-count">{pill.count}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="sort-wrap">
              <span>Sort:</span>
              <select
                className="sort-select"
                aria-label="Sort portfolios"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
              >
                <option value="updated">Last updated</option>
                <option value="newest">Newest created</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
          </section>

          {/* Loading Skeletons */}
          {fetching && (
            <section className="portfolios-grid" aria-label="Loading portfolios">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </section>
          )}

          {/* Empty State */}
          {!fetching && filtered.length === 0 && (
            <section className="empty-state">
              <MeyuMascot
                pose="welcome"
                width="136px"
                height="136px"
                animation="float"
                shadow="soft"
                alt="Meyu inviting you to create your first PortForYow"
              />
              <h2>{isFiltering ? "No matching PortForYows" : "Create your first PortForYow"}</h2>
              <p>
                {isFiltering
                  ? "Try a different search term or clear your status filter."
                  : "Build as many portfolios as you need—tailor one for engineering, another for design, or keep drafts for experiments."}
              </p>
              <div className="empty-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setCreateOpen(true)}
                >
                  + Create New PortForYow
                </button>
                {isFiltering && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveFilter("all");
                    }}
                  >
                    Clear Search &amp; Filters
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Portfolios Card Grid */}
          {!fetching && filtered.length > 0 && (
            <section className="portfolios-grid" aria-live="polite">
              {filtered.map((p) => {
                const bg = p.theme_bg || "#111111";
                const accent = p.theme_accent || "#4E7276";
                const text = p.theme_text || "#E8E8E8";
                const isPub = p.status === "published";
                const sections = Number(p.section_count) || 0;
                const secLabel =
                  sections === 0
                    ? "Empty canvas"
                    : `${sections} ${sections === 1 ? "section" : "sections"}`;
                const studioUrl = `/studio?id=${encodeURIComponent(p.id)}`;

                return (
                  <article className="pf-card" key={p.id}>
                    <Link
                      to={studioUrl}
                      className="pf-preview"
                      style={{ background: bg, color: text }}
                      aria-label={`Open ${p.name} in Web Studio`}
                    >
                      <div className="pf-preview-top">
                        <span className={`status-badge ${isPub ? "is-published" : "is-draft"}`}>
                          <span className="dot" aria-hidden="true" />
                          <span>{isPub ? "Published" : "Draft"}</span>
                        </span>
                        <span className="pf-mode-tag">{getModeLabel(p)}</span>
                      </div>

                      <div className="pf-mini-canvas" aria-hidden="true">
                        <div className="pf-mini-title">{p.name}</div>
                        <div className="pf-mini-bars">
                          <span className="pf-mini-bar is-accent" style={{ background: accent }} />
                          <span className="pf-mini-bar" />
                          <span className="pf-mini-bar" />
                        </div>
                      </div>

                      <div className="pf-preview-overlay">
                        <span className="pf-preview-cta">Open in Web Studio ↗</span>
                      </div>
                    </Link>

                    <div className="pf-body">
                      <div className="pf-title-row">
                        <h2 className="pf-name">{p.name}</h2>
                      </div>
                      <span className="pf-handle">
                        portforyow.com/{p.handle || "my-portfolio"}
                      </span>
                      <p className="pf-desc">
                        {p.description ? (
                          p.description
                        ) : (
                          <span style={{ color: "var(--ink-muted)", fontStyle: "italic" }}>
                            No description yet
                          </span>
                        )}
                      </p>
                      <div className="pf-meta-row">
                        <span>{secLabel}</span>
                        <span>Updated {formatRelativeTime(p.updated_at)}</span>
                      </div>
                    </div>

                    <div className="pf-actions">
                      <Link to={studioUrl} className="btn btn-primary btn-sm">
                        Open Studio
                      </Link>
                      <div className="pf-actions-right">
                        <button
                          type="button"
                          className="pf-action-btn"
                          title="Edit details"
                          onClick={() => setEditTarget(p)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="pf-action-btn"
                          title="Duplicate portfolio"
                          disabled={duplicatingId === p.id}
                          onClick={() => handleDuplicate(p)}
                        >
                          {duplicatingId === p.id ? "Copying..." : "Duplicate"}
                        </button>
                        <button
                          type="button"
                          className="pf-action-btn is-danger"
                          title="Delete portfolio"
                          onClick={() => setDeleteTarget(p)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}

              <button
                type="button"
                className="pf-new-card"
                onClick={() => setCreateOpen(true)}
              >
                <span className="pf-new-plus" aria-hidden="true">
                  +
                </span>
                <strong>New PortForYow</strong>
                <span>Start blank or choose from 15 distinct portfolio worlds.</span>
              </button>
            </section>
          )}
        </div>
      </main>

      <footer className="dash-footer">
        <div className="container dash-footer-inner">
          <span>© 2026 PortForYow · Your Work. Your Way. Your PortForYow.</span>
          <span>All portfolios saved securely to your account</span>
        </div>
      </footer>

      <CreatePortfolioModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created, openStudio, initTemplate) => {
          if (openStudio) {
            const tplQuery = initTemplate
              ? `&initTemplate=${encodeURIComponent(initTemplate)}`
              : "";
            navigate(`/studio?id=${encodeURIComponent(created.id)}${tplQuery}`);
            return;
          }
          setPortfolios((prev) => [created, ...prev]);
          setCreateOpen(false);
          showToast({
            pose: "celebrating",
            title: "PortForYow created",
            message: `"${created.name}" was added to Your PortForYows.`,
          });
        }}
      />

      <EditPortfolioModal
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onUpdated={(updated) => {
          setPortfolios((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
          setEditTarget(null);
          showToast({
            pose: "presenting",
            title: "Details updated",
            message: `Saved changes to "${updated.name}".`,
          });
        }}
      />

      <DeletePortfolioModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={(deleted) => {
          setPortfolios((prev) => prev.filter((p) => p.id !== deleted.id));
          setDeleteTarget(null);
          showToast({
            pose: "working",
            title: "PortForYow deleted",
            message: `Removed "${deleted.name}".`,
          });
        }}
      />

      {toast && (
        <div
          className={`dash-toast ${toast.error ? "is-error" : ""}`}
          role="status"
          aria-live="polite"
        >
          <MeyuMascot pose={toast.pose} width="46px" height="46px" shadow="subtle" decorative />
          <div className="dash-toast-body">
            <strong>{toast.title}</strong>
            <p>{toast.message}</p>
          </div>
          <button
            type="button"
            className="dash-toast-close"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
