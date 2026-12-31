import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BrandMark } from "@/components/common/BrandMark";
import {
  MeyuMascot,
  preloadMeyuPoses,
  type MeyuPose,
} from "@/components/common/MeyuMascot";
import { useAuth } from "@/features/auth/AuthContext";
import { ArrowRightIcon } from "@/features/auth/AuthLayout";
import { InspectModal } from "@/features/marketing/InspectModal";
import { ShowcaseCardFrame } from "@/features/marketing/ShowcaseCardFrame";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import type { PortfolioTemplate } from "@/types/template";
import "@/styles/marketing.css";

type SpecimenKey = "code" | "profile" | "gallery" | "briefcase";

const SPECIMEN_COPY: Record<SpecimenKey, { lead: string; text: string; pose: MeyuPose }> = {
  code: {
    lead: "Projects & Code:",
    text: "Showcase live case studies, repositories, and shipped builds cleanly.",
    pose: "working",
  },
  profile: {
    lead: "Personal Identity:",
    text: "Introduce your craft, bio, and availability with balanced editorial type.",
    pose: "welcome",
  },
  gallery: {
    lead: "Visual Work:",
    text: "Frame photography, UI screens, and design artifacts without clutter.",
    pose: "presenting",
  },
  briefcase: {
    lead: "Experience & Roles:",
    text: "Present career milestones, skills, and credentials at a glance.",
    pose: "encouraging",
  },
};

const DISCIPLINE_FILTERS = [
  { id: "all", label: "All Works" },
  { id: "editorial", label: "Editorial" },
  { id: "engineering", label: "Engineering" },
  { id: "creative", label: "Creative" },
  { id: "experimental", label: "Experimental" },
];

export function MarketingPage() {
  const { user, signOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [specimen, setSpecimen] = useState<SpecimenKey>("code");
  const [stepStyle, setStepStyle] = useState<"paper" | "graphite" | "mist">("paper");
  const [demoHandle, setDemoHandle] = useState("your-name");
  const [benchVp, setBenchVp] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [activeFilter, setActiveFilter] = useState("all");
  const [inspectedItem, setInspectedItem] = useState<PortfolioTemplate | null>(null);
  const handleCloseInspect = useCallback(() => setInspectedItem(null), []);

  useEffect(() => {
    document.title = "PortForYow — Your Work. Your Way. Your PortForYow.";
    preloadMeyuPoses(["welcome", "working", "presenting", "encouraging"]);
  }, []);

  // Sticky masthead scroll state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close mobile menu on Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  // Subtle staggered scroll reveal
  useEffect(() => {
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeFilter]);

  const cleanDemoHandle = demoHandle.toLowerCase().replace(/[^a-z0-9-_]/g, "");
  const activeSpecimen = SPECIMEN_COPY[specimen];

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="pf-marketing-root">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      {/* Editorial Masthead Navigation */}
      <header className={`masthead ${scrolled ? "is-scrolled" : ""}`} id="masthead">
        <div className="container masthead-inner">
          <BrandMark to="/" size={24} wordmarkClassName="brand-wordmark" />

          <nav className="primary-nav" aria-label="Primary navigation">
            <a href="#how-it-works">How It Works</a>
            <a href="#features">Capabilities</a>
            <a href="#showcase">Showcase</a>
            <Link to="/studio">Web Studio</Link>
          </nav>

          <div className="masthead-actions">
            {!user ? (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Log In
                </Link>
                <Link to="/signup" className="btn btn-primary btn-sm">
                  <span>Sign Up</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </>
            ) : (
              <>
                <Link to="/portfolios" className="btn btn-primary btn-sm">
                  <span>Your PortForYows</span>
                  <ArrowRightIcon size={14} />
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleSignOut}
                  disabled={signingOut}
                >
                  {signingOut ? "Signing out..." : "Sign Out"}
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            className="menu-toggle"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobileMenu"
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>

        <div className="mobile-menu" id="mobileMenu" hidden={!mobileMenuOpen}>
          <nav className="mobile-menu-nav" aria-label="Mobile navigation">
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
              How It Works
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)}>
              Capabilities
            </a>
            <a href="#showcase" onClick={() => setMobileMenuOpen(false)}>
              Showcase
            </a>
            <Link to="/studio" onClick={() => setMobileMenuOpen(false)}>
              Web Studio
            </Link>
            {user ? (
              <Link to="/portfolios" onClick={() => setMobileMenuOpen(false)}>
                Your PortForYows
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="btn btn-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main id="main">
        {/* A. HERO SECTION */}
        <section className="hero" aria-labelledby="hero-heading">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="editorial-eyebrow reveal">
                <span className="spark-glyph" aria-hidden="true">
                  ✦
                </span>
                <span>Portfolio Atelier</span>
                <span className="eyebrow-rule" aria-hidden="true" />
                <span className="eyebrow-mono">Create · Customize · Deploy</span>
              </div>

              <h1 className="hero-headline reveal" id="hero-heading">
                <span className="headline-line">Your Work.</span>
                <span className="headline-line">Your Way.</span>
                <span className="headline-line headline-signature">
                  Your <em>PortForYow.</em>
                </span>
              </h1>

              <p className="hero-description reveal">
                Create a portfolio that reflects who you are. Design, customize, and publish your
                professional portfolio in one place, without the hassle of building everything from
                scratch.
              </p>

              <div className="hero-actions reveal">
                <Link to="/studio" className="btn btn-primary btn-lg">
                  <span>Start Building</span>
                  <ArrowRightIcon size={16} />
                </Link>
                <a href="#showcase" className="btn btn-outline btn-lg">
                  <span>Explore Portfolios</span>
                </a>
              </div>

              <div className="hero-colophon reveal" aria-label="Platform highlights">
                <div className="colophon-item">
                  <span className="colophon-label">Workflow</span>
                  <span className="colophon-value">Visual studio, zero boilerplate</span>
                </div>
                <div className="colophon-item">
                  <span className="colophon-label">Adaptation</span>
                  <span className="colophon-value">Responsive across every screen</span>
                </div>
                <div className="colophon-item">
                  <span className="colophon-label">Publishing</span>
                  <span className="colophon-value">Live URL or standalone HTML</span>
                </div>
              </div>
            </div>

            <div className="hero-stage reveal">
              <div className="mascot-plate">
                <span className="reg-mark tl" aria-hidden="true" />
                <span className="reg-mark tr" aria-hidden="true" />
                <span className="reg-mark bl" aria-hidden="true" />
                <span className="reg-mark br" aria-hidden="true" />

                <div className="plate-meta" aria-hidden="true">
                  <span>MEYU · YOUR STUDIO COMPANION</span>
                  <span>NO. 01</span>
                </div>

                <div className="mascot-canvas">
                  <div className="mascot-halo" aria-hidden="true" />
                  <figure className="mascot-figure">
                    <MeyuMascot
                      id="heroMeyu"
                      pose={activeSpecimen.pose}
                      width="100%"
                      animation="float"
                      shadow="soft"
                      alt="Meyu, the official PortForYow mascot, warmly welcoming visitors"
                    />
                  </figure>
                  <div className="mascot-plinth" aria-hidden="true" />
                </div>

                <div className="tray-bar">
                  <div
                    className="tray-tabs"
                    role="tablist"
                    aria-label="Portfolio elements served on the tray"
                  >
                    {(
                      [
                        { key: "code", label: "Projects", prefix: "</>" },
                        { key: "profile", label: "Identity" },
                        { key: "gallery", label: "Visuals" },
                        { key: "briefcase", label: "Experience" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        className={`tray-tab ${specimen === tab.key ? "is-active" : ""}`}
                        role="tab"
                        aria-selected={specimen === tab.key}
                        onClick={() => setSpecimen(tab.key)}
                      >
                        {"prefix" in tab && (
                          <span className="tray-code" aria-hidden="true">
                            {tab.prefix}
                          </span>
                        )}
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="tray-caption" aria-live="polite">
                    <strong>{activeSpecimen.lead}</strong> {activeSpecimen.text}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Architectural Divider Strip */}
        <div className="atelier-strip" aria-hidden="true">
          <div className="container atelier-strip-inner">
            <span>DESIGNERS</span>
            <span className="strip-dot">✦</span>
            <span>ENGINEERS</span>
            <span className="strip-dot">✦</span>
            <span>WRITERS &amp; STRATEGISTS</span>
            <span className="strip-dot">✦</span>
            <span>PHOTOGRAPHERS</span>
            <span className="strip-dot">✦</span>
            <span>INDEPENDENT CREATORS</span>
          </div>
        </div>

        {/* B. HOW IT WORKS */}
        <section className="section process-section" id="how-it-works" aria-labelledby="process-heading">
          <div className="container">
            <div className="section-top reveal">
              <div className="section-index">
                <span className="index-num">01</span>
                <span className="index-label">How It Works</span>
              </div>
              <div className="section-intro">
                <h2 id="process-heading">
                  Three deliberate steps from first draft to <em>published portfolio.</em>
                </h2>
                <p>
                  Everything you need to shape your work into a coherent personal site, without
                  wrestling with infrastructure or rigid templates.
                </p>
              </div>
            </div>

            <ol className="process-ledger">
              <li className="process-step reveal">
                <div className="step-head">
                  <span className="step-num">01</span>
                  <span className="step-kicker">Foundation</span>
                </div>
                <h3>Create</h3>
                <p>
                  Start your portfolio using an accessible creation process. Open a blank artboard,
                  choose a structured starter, or let the studio compose your initial sections.
                </p>

                <div className="step-artifact artifact-create" aria-hidden="true">
                  <div className="mini-sheet">
                    <div className="mini-sheet-bar">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="create-blocks">
                      <div className="cb cb-hero">
                        <span>Hero</span>
                      </div>
                      <div className="cb-row">
                        <div className="cb cb-work">
                          <span>Work</span>
                        </div>
                        <div className="cb cb-about">
                          <span>About</span>
                        </div>
                      </div>
                      <div className="cb cb-contact">
                        <span>Contact</span>
                      </div>
                    </div>
                  </div>
                  <span className="artifact-note">Blank · Templates · Guided Start</span>
                </div>
              </li>

              <li className="process-step reveal">
                <div className="step-head">
                  <span className="step-num">02</span>
                  <span className="step-kicker">Identity</span>
                </div>
                <h3>Customize</h3>
                <p>
                  Personalize the layout, content, and visual identity. Edit copy directly on the
                  page, reorder sections, and tune typography and palettes until it feels
                  unmistakably yours.
                </p>

                <div className="step-artifact artifact-customize">
                  <div className="style-preview-sheet" data-style={stepStyle}>
                    <div className="sps-head">
                      <span className="sps-mono">PORTFOLIO / 26</span>
                      <span className="sps-dot" />
                    </div>
                    <div className="sps-title">Quiet craft &amp; systems.</div>
                    <div className="sps-bars">
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="style-switcher" role="group" aria-label="Try a portfolio tone">
                    {(
                      [
                        { id: "paper", label: "Paper" },
                        { id: "graphite", label: "Graphite" },
                        { id: "mist", label: "Icy Mist" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`style-dot-btn ${stepStyle === opt.id ? "is-active" : ""}`}
                        aria-pressed={stepStyle === opt.id}
                        onClick={() => setStepStyle(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </li>

              <li className="process-step reveal">
                <div className="step-head">
                  <span className="step-num">03</span>
                  <span className="step-kicker">Delivery</span>
                </div>
                <h3>Deploy</h3>
                <p>
                  Publish your portfolio and share it with the world. Claim your own shareable
                  address or export clean standalone HTML in one click whenever you&apos;re ready.
                </p>

                <div className="step-artifact artifact-deploy">
                  <div className="deploy-address-box">
                    <label className="sr-only" htmlFor="demoHandleInput">
                      Preview your PortForYow address
                    </label>
                    <span className="addr-prefix">portforyow.com/</span>
                    <input
                      type="text"
                      id="demoHandleInput"
                      className="addr-input"
                      value={demoHandle}
                      maxLength={20}
                      spellCheck={false}
                      onChange={(e) => setDemoHandle(e.target.value)}
                    />
                  </div>
                  <div className="deploy-status-row">
                    <span className="deploy-live-indicator">
                      <span className="live-pulse" aria-hidden="true" />
                      <span>
                        {cleanDemoHandle ? `Ready at /${cleanDemoHandle}` : "Type a handle to preview"}
                      </span>
                    </span>
                    <Link to="/studio" className="deploy-go-link">
                      Claim in Studio ↗
                    </Link>
                  </div>
                </div>
              </li>
            </ol>

            <aside className="companion-note reveal" aria-label="Meyu companion guidance">
              <div className="companion-portrait">
                <MeyuMascot
                  pose="encouraging"
                  width="60px"
                  height="60px"
                  alt="Meyu cheering you on to build your portfolio"
                />
              </div>
              <div className="companion-body">
                <span className="companion-tag">Meyu&apos;s Note</span>
                <p>
                  Prefer not to start from an empty page? Open the studio with a curated layout or
                  let the guided builder assemble a first draft you can reshape in minutes.
                </p>
              </div>
              <div className="companion-links">
                <Link to="/studio?mode=templates" className="text-link">
                  Browse Starters →
                </Link>
                <Link to="/studio?mode=surprise" className="text-link">
                  Guided First Draft →
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* C. CAPABILITIES & RESPONSIVE BENCH */}
        <section className="section features-section" id="features" aria-labelledby="features-heading">
          <div className="container features-layout">
            <div className="features-sticky">
              <div className="section-index reveal">
                <span className="index-num">02</span>
                <span className="index-label">Capabilities</span>
              </div>

              <h2 className="features-heading reveal" id="features-heading">
                Built for creative freedom, engineered to <em>hold together.</em>
              </h2>

              <p className="features-lead reveal">
                A portfolio tool should feel like a calm, capable desk — giving you direct control
                over structure, branding, and presentation while keeping every breakpoint refined.
              </p>

              <div className="viewport-bench reveal">
                <div className="bench-header">
                  <span className="bench-title">Live Breakpoint Preview</span>
                  <div className="bench-controls" role="group" aria-label="Preview device viewport">
                    {(["desktop", "tablet", "mobile"] as const).map((vp) => (
                      <button
                        key={vp}
                        type="button"
                        className={`bench-btn ${benchVp === vp ? "is-active" : ""}`}
                        aria-pressed={benchVp === vp}
                        onClick={() => setBenchVp(vp)}
                      >
                        {vp.charAt(0).toUpperCase() + vp.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bench-stage">
                  <div className="bench-frame" data-vp={benchVp}>
                    <div className="bf-chrome">
                      <span className="bf-dots" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="bf-url">portforyow.com/elena</span>
                    </div>
                    <div className="bf-body">
                      <div className="bf-hero">
                        <span className="bf-kicker">ELENA K. — EDITORIAL DESIGN</span>
                        <strong className="bf-name">Shaping tactile digital publications.</strong>
                      </div>
                      <div className="bf-grid">
                        <div className="bf-card bf-card-main">
                          <span className="bf-tag">01 / CASE STUDY</span>
                          <div className="bf-thumb" />
                          <span className="bf-caption">Monograph Archive</span>
                        </div>
                        <div className="bf-card bf-card-side">
                          <span className="bf-tag">02 / IDENTITY</span>
                          <div className="bf-lines">
                            <span />
                            <span />
                            <span />
                          </div>
                          <span className="bf-caption">Atelier Koto</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="features-ledger">
              {[
                {
                  num: "01",
                  title: "Portfolio creation without friction",
                  desc: "Assemble your entire site from modular portfolio sections — hero statements, narrative bios, skills, and contact blocks — editing text and imagery directly in place.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="4" width="18" height="16" rx="2" />
                      <path d="M3 10h18M9 10v10" />
                    </svg>
                  ),
                },
                {
                  num: "02",
                  title: "Customizable designs and layouts",
                  desc: "Switch between split-screen introductions, centered editorial spreads, and structured project grids. Reorder sections freely and tune surface styles to match your cadence.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M4 6h16M4 12h10M4 18h14" />
                      <circle cx="18" cy="12" r="2.5" />
                    </svg>
                  ),
                },
                {
                  num: "03",
                  title: "Personal branding that feels authentic",
                  desc: "Pair editorial serifs with clean geometric sans or crisp monospace accents. Apply cohesive palettes and dark-or-light themes so your site carries your signature aesthetic.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 3a9 9 0 0 0 0 18V3Z" fill="currentColor" fillOpacity="0.14" />
                    </svg>
                  ),
                },
                {
                  num: "04",
                  title: "Project and experience showcases",
                  desc: "Frame case studies, live applications, photography, certifications, and role history with clean typographic hierarchy so reviewers grasp your impact immediately.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M8 14l2.5-2.5L13 14l3-3 3 3" />
                    </svg>
                  ),
                },
                {
                  num: "05",
                  title: "Responsive portfolio previews",
                  desc: "Toggle between edit, desktop, and mobile views inside the studio at any moment. Your layout adapts gracefully so visitors get a considered experience on any device.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <rect x="2.5" y="4" width="14" height="11" rx="1.5" />
                      <rect x="14.5" y="9" width="7" height="11" rx="1.5" fill="var(--paper)" />
                    </svg>
                  ),
                },
                {
                  num: "06",
                  title: "Portfolio publishing and deployment",
                  desc: "Go live with a clean shareable link or download your complete standalone portfolio HTML anytime. Updating your latest work takes seconds, not a weekend rebuild.",
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M12 16V4m0 0-4 4m4-4 4 4" />
                      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                    </svg>
                  ),
                },
              ].map((feat) => (
                <article className="feature-entry reveal" key={feat.num}>
                  <div className="fe-meta">
                    <span className="fe-num">{feat.num}</span>
                    <span className="fe-icon" aria-hidden="true">
                      {feat.icon}
                    </span>
                  </div>
                  <div className="fe-content">
                    <h3>{feat.title}</h3>
                    <p>{feat.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* D. PORTFOLIO SHOWCASE (15 Templates) */}
        <section className="section showcase-section" id="showcase" aria-labelledby="showcase-heading">
          <div className="container">
            <div className="showcase-header reveal">
              <div className="showcase-header-left">
                <div className="section-index">
                  <span className="index-num">03</span>
                  <span className="index-label">Portfolio Showcase</span>
                </div>
                <h2 id="showcase-heading">
                  Different disciplines. <em>Unmistakably individual.</em>
                </h2>
              </div>

              <div className="showcase-header-right">
                <p>
                  Explore {TEMPLATE_CATALOG.length} custom-styled portfolios inspired by standout
                  open-source designs across the web — each with its own imaginary identity,
                  portrait, typography, and layout architecture. Inspect any spread or open it in
                  the Studio to make it yours.
                </p>
                <div
                  className="gallery-filters"
                  role="tablist"
                  aria-label="Filter portfolio showcase by discipline"
                >
                  {DISCIPLINE_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`filter-link ${activeFilter === f.id ? "is-active" : ""}`}
                      role="tab"
                      aria-selected={activeFilter === f.id}
                      onClick={() => setActiveFilter(f.id)}
                    >
                      {f.label}
                      {f.id === "all" && (
                        <>
                          {" "}
                          <span className="filter-count">{TEMPLATE_CATALOG.length}</span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={`gallery-wall ${activeFilter !== "all" ? "is-filtered" : ""}`}>
              {TEMPLATE_CATALOG.map((item) => {
                const match = activeFilter === "all" || item.disciplines.includes(activeFilter);
                const fullName = `${item.persona.firstName} ${item.persona.lastName}`;
                return (
                  <article
                    key={item.id}
                    className={`gallery-piece ${item.showcaseSpan || "span-6"} reveal ${
                      match ? "is-visible" : "is-hidden"
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setInspectedItem(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setInspectedItem(item);
                        }
                      }}
                    >
                      <ShowcaseCardFrame item={item} />
                    </div>
                    <div className="piece-caption">
                      <div className="piece-meta">
                        <div className="piece-title-row">
                          <h3>{item.name}</h3>
                          <span className="piece-style-tag">{item.styleBadge}</span>
                        </div>
                        <p>
                          <strong>{fullName}</strong> · {item.persona.roleTitle} (
                          {item.persona.location})
                        </p>
                      </div>
                      <div className="piece-actions">
                        <button
                          type="button"
                          className="piece-inspect"
                          onClick={() => setInspectedItem(item)}
                        >
                          Inspect
                        </button>
                        <Link
                          to={`/studio?template=${encodeURIComponent(item.id)}`}
                          className="piece-open"
                        >
                          Use Layout ↗
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="showcase-footer reveal">
              <div className="showcase-footer-lead">
                <MeyuMascot
                  pose="presenting"
                  width="62px"
                  height="62px"
                  shadow="subtle"
                  alt="Meyu presenting curated portfolio starter templates"
                />
                <p>
                  Every portfolio layout is completely editable — swap sections, typography, and
                  colors freely inside the studio.
                </p>
              </div>
              <Link to="/studio?mode=templates" className="btn btn-outline">
                Open All Starters in Studio →
              </Link>
            </div>
          </div>
        </section>

        {/* E. FINAL CTA SECTION */}
        <section className="closing-cta" aria-labelledby="closing-heading">
          <div className="container closing-grid">
            <div className="closing-copy reveal">
              <div className="closing-eyebrow">
                <span className="spark-glyph" aria-hidden="true">
                  ✦
                </span>
                <span>Your Work. Your Way. Your PortForYow.</span>
              </div>
              <h2 id="closing-heading">
                Bring your work together in a space that feels <em>genuinely yours.</em>
              </h2>
              <p>
                Start on a blank canvas or reshape a curated starter. Design visually, preview
                across devices, and publish your portfolio in one focused workspace.
              </p>
              <div className="closing-actions">
                <Link to="/studio" className="btn btn-light btn-lg">
                  <span>Start Building</span>
                  <ArrowRightIcon size={16} />
                </Link>
                <Link to="/studio?mode=templates" className="btn btn-dark-outline btn-lg">
                  <span>Explore Templates</span>
                </Link>
              </div>
            </div>

            <div className="closing-mascot-wrap reveal">
              <div className="closing-mascot-frame">
                <MeyuMascot
                  pose="default"
                  width="100%"
                  animation="breathe"
                  shadow="dark"
                  alt="Meyu holding a sizzling platter with the caption Let Us Cook, ready to help build your portfolio"
                />
              </div>
              <span className="closing-mascot-caption">
                Meyu is ready whenever you are — open the studio anytime.
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-identity">
            <BrandMark to="/" size={20} wordmarkClassName="brand-wordmark" />
            <p className="footer-tagline">Your Work. Your Way. Your PortForYow.</p>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="#how-it-works">How It Works</a>
            <a href="#features">Capabilities</a>
            <a href="#showcase">Showcase</a>
            <Link to="/studio">Web Studio</Link>
            <Link to="/portfolios">Your PortForYows</Link>
            <Link to="/login">Log In</Link>
            <Link to="/signup">Sign Up</Link>
          </nav>

          <p className="footer-copy">© 2026 PortForYow. Crafted for independent portfolios.</p>
        </div>
      </footer>

      <InspectModal item={inspectedItem} onClose={handleCloseInspect} />
    </div>
  );
}
