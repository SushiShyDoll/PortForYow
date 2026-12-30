/* eslint-disable @typescript-eslint/no-explicit-any */
import { memo } from "react";
import { sanitizeDomId, sanitizeHref } from "@/domain/security/sanitizers";
import { resolveNavOptions } from "@/engines/canvas/sectionRenderer";
import { isHexDark } from "@/features/editor/themeUtils";
import { ceProps, rawText, resolveSafeImageUrl, SafeImg, textVal } from "../renderHelpers";
import type { SectionRenderProps } from "../types";

export const NavbarSection = memo(function NavbarSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const navLinks = resolveNavOptions(sec, ctx, 4);
  const isDark = isHexDark(ctx.theme.bg);

  return (
    <header className="pf-navbar">
      <div className="pf-nav-inner">
        <div className="pf-monogram" {...ce} data-bind="monogram">
          {textVal(d.monogram, "A")}
        </div>
        <nav className="pf-nav-links">
          {navLinks.map((l, idx) => (
            <a key={idx} href={sanitizeHref(l.href, "#top")} data-nav-idx={String(idx)}>
              {rawText(l.label)}
            </a>
          ))}
        </nav>
        <div className="pf-nav-actions">
          {d.showThemeToggle ? (
            <button
              type="button"
              className="pf-theme-toggle"
              data-action="toggle-pf-theme"
              title="Toggle Dark / Light Mode"
            >
              {isDark ? "☀" : "☾"}
            </button>
          ) : null}
          <a className="pf-cta-pill" href="#pf-contact" {...ce} data-bind="ctaText">
            {textVal(d.ctaText, "CONTACT")}
          </a>
        </div>
      </div>
    </header>
  );
});

export const PillNavSection = memo(function PillNavSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const navLinks = resolveNavOptions(sec, ctx, 4);

  return (
    <div className="pf-pill-nav-wrap">
      <header className="pf-pill-nav">
        <div className="pf-pill-brand">
          <span className="pf-pill-avatar">
            <SafeImg
              src={d.avatar}
              alt="Avatar"
              isExport={isExport}
              fallback={textVal(d.initial, "R")}
            />
          </span>
          <span {...ce} data-bind="brand">
            {textVal(d.brand, "studio")}
          </span>
        </div>
        <nav className="pf-nav-links">
          {navLinks.map((l, idx) => (
            <a key={idx} href={sanitizeHref(l.href, "#top")} data-nav-idx={String(idx)}>
              {rawText(l.label)}
            </a>
          ))}
        </nav>
        <a className="pf-pill-contact" href="#pf-contact" {...ce} data-bind="ctaText">
          {textVal(d.ctaText, "Contact")}
        </a>
      </header>
    </div>
  );
});

export const HeroSection = memo(function HeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const init = (d.firstName || "A").charAt(0).toUpperCase();
  const identities: string[] = Array.isArray(d.identities) ? d.identities : ["Creator"];
  const socials: string[] = Array.isArray(d.socials) ? d.socials : ["FB", "IN", "IG", "GH"];

  const portraitEl = (
    <div className="pf-portrait-box">
      <SafeImg
        src={d.portrait}
        alt={`${String(d.firstName ?? "")} portrait`}
        isExport={isExport}
        fallback={
          <div className="pf-photo-placeholder">
            <span className="big-init">{init}</span>
            <span>Upload portrait</span>
          </div>
        }
      />
      <button type="button" className="pf-upload-overlay" data-upload="hero-portrait">
        📷 Upload Photo
      </button>
    </div>
  );

  const typewriterEl = (
    <div className="pf-typewriter-pill">
      <span className="tw-prefix" {...ce} data-bind="twPrefix">
        {textVal(d.twPrefix, "A")}
      </span>{" "}
      <span className="tw-word" data-tw-words={identities.join("|")}>
        {identities[0] || "Creator"}
      </span>
      <span className="tw-cursor" />
    </div>
  );

  const socialsEl = d.showSocials ? (
    <>
      <div className="pf-find-divider" {...ce} data-bind="socialsLabel">
        {textVal(d.socialsLabel, "FIND ME ON")}
      </div>
      <div className="pf-socials-row">
        {socials.map((s, i) => (
          <span key={i} className="pf-social-circle" {...ce} data-list="socials" data-idx={String(i)}>
            {rawText(s)}
          </span>
        ))}
      </div>
    </>
  ) : null;

  if (d.layout === "split") {
    return (
      <section className="pf-container pf-hero">
        <div className="pf-hero-split">
          <div>
            <p className="pf-hero-eyebrow">
              <span {...ce} data-bind="eyebrowPrefix">
                {rawText(d.eyebrowPrefix)}
              </span>{" "}
              <strong {...ce} data-bind="eyebrowBold">
                {rawText(d.eyebrowBold)}
              </strong>
            </p>
            <h1 className="pf-hero-name">
              <span className="first-name" {...ce} data-bind="firstName">
                {rawText(d.firstName)}
              </span>{" "}
              <span className="last-name" {...ce} data-bind="lastName">
                {rawText(d.lastName)}
              </span>
            </h1>
            <p className="pf-hero-role" {...ce} data-bind="subtitle">
              {rawText(d.subtitle)}
            </p>
            {typewriterEl}
            {d.showQuote ? (
              <p className="pf-hero-quote" style={{ marginInline: 0 }} {...ce} data-bind="quote">
                {rawText(d.quote)}
              </p>
            ) : null}
            {socialsEl}
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}>{portraitEl}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="pf-container pf-hero">
      <p className="pf-hero-eyebrow">
        <span {...ce} data-bind="eyebrowPrefix">
          {rawText(d.eyebrowPrefix)}
        </span>{" "}
        <strong {...ce} data-bind="eyebrowBold">
          {rawText(d.eyebrowBold)}
        </strong>
      </p>
      <h1 className="pf-hero-name">
        <span className="first-name" {...ce} data-bind="firstName">
          {rawText(d.firstName)}
        </span>{" "}
        <span className="last-name" {...ce} data-bind="lastName">
          {rawText(d.lastName)}
        </span>
      </h1>
      <p className="pf-hero-role" {...ce} data-bind="subtitle">
        {rawText(d.subtitle)}
      </p>
      <div className="pf-hero-centered-body">
        {portraitEl}
        {typewriterEl}
        {d.showQuote ? (
          <p className="pf-hero-quote" {...ce} data-bind="quote">
            {rawText(d.quote)}
          </p>
        ) : null}
        {socialsEl}
      </div>
    </section>
  );
});

export const ZenHeroSection = memo(function ZenHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const studies: any[] = Array.isArray(d.studies) ? d.studies : [];

  return (
    <section className="pf-zen-section" id={safeSecId}>
      <div className="zen-layout">
        <div className="zen-marginalia" aria-hidden="true">
          <span className="zen-vertical-text" {...ce} data-bind="vertical">
            {rawText(d.vertical)}
          </span>
          <span className="zen-hanko" {...ce} data-bind="stamp">
            {rawText(d.stamp)}
          </span>
        </div>
        <div className="zen-main">
          <div className="zen-top-split">
            <div className="zen-hero-lead">
              <span className="zen-kicker" {...ce} data-bind="kicker">
                {rawText(d.kicker)}
              </span>
              <h1 className="zen-headline" {...ce} data-bind="headline">
                {rawText(d.headline)}
              </h1>
              <p className="zen-intro" {...ce} data-bind="intro">
                {rawText(d.intro)}
              </p>
              <div className="zen-author-line">
                <strong {...ce} data-bind="name">
                  {rawText(d.name)}
                </strong>
                <a href="#pf-contact" className="zen-link" {...ce} data-bind="ctaText">
                  {textVal(d.ctaText, "Correspondence →")}
                </a>
              </div>
            </div>
            <div className="zen-portrait-frame">
              <SafeImg
                src={d.portrait}
                alt={d.name}
                isExport={isExport}
                fallback={
                  <div className="pf-photo-placeholder">
                    <span className="big-init">{(d.name || "H").charAt(0)}</span>
                    <span>Portrait</span>
                  </div>
                }
              />
              <button type="button" className="pf-upload-overlay" data-upload="zen-portrait">
                📷 Photo
              </button>
            </div>
          </div>
          <div className="zen-studies-grid">
            {studies.map((st, i) => (
              <article key={i} className="zen-study-card">
                <div className="zen-study-img">
                  <SafeImg
                    src={st.image}
                    alt={st.title}
                    isExport={isExport}
                    fallback={<span className="zen-study-num">{rawText(st.num)}</span>}
                  />
                  <button
                    type="button"
                    className="pf-upload-overlay"
                    data-upload="zen-study"
                    data-idx={String(i)}
                  >
                    📷 Photo
                  </button>
                </div>
                <div className="zen-study-meta">
                  <span
                    className="zen-roman"
                    {...ce}
                    data-nested="studies"
                    data-idx={String(i)}
                    data-field="num"
                  >
                    {rawText(st.num)}
                  </span>
                  <div>
                    <strong {...ce} data-nested="studies" data-idx={String(i)} data-field="title">
                      {rawText(st.title)}
                    </strong>
                    <small {...ce} data-nested="studies" data-idx={String(i)} data-field="meta">
                      {rawText(st.meta)}
                    </small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

export const TerminalHeroSection = memo(function TerminalHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const cmds: any[] = Array.isArray(d.commands) ? d.commands : [];
  const activeIdx = Math.max(0, Math.min(Number(d.activeCmd) || 0, Math.max(0, cmds.length - 1)));
  const activeCmd = cmds[activeIdx] || { cmd: "whoami", label: "$ whoami", output: [] };

  return (
    <section className="pf-terminal-section" id={safeSecId}>
      <div className="term-grid">
        <div className="term-shell-win">
          <div className="term-topbar">
            <span className="term-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="term-host" {...ce} data-bind="host">
              {rawText(d.host)}
            </span>
            <span className="term-uptime" {...ce} data-bind="uptime">
              {rawText(d.uptime)}
            </span>
          </div>
          <div className="term-tabs" role="tablist">
            {cmds.map((c, i) => (
              <button
                key={i}
                type="button"
                className={`term-tab${i === activeIdx ? " active" : ""}`}
                data-action="switch-terminal-cmd"
                {...ce}
                data-nested="commands"
                data-idx={String(i)}
                data-field="label"
              >
                {rawText(c.label || `$ ${c.cmd}`)}
              </button>
            ))}
          </div>
          {isExport ? (
            cmds.map((c, ci) => (
              <div
                key={ci}
                className="term-body"
                data-term-panel={String(ci)}
                hidden={ci !== activeIdx}
              >
                <div className="term-prompt-line">
                  <span className="term-prompt-host">{rawText(d.host)}:~$</span>
                  <span className="term-prompt-cmd">{rawText(c.cmd)}</span>
                  <span className="term-cursor" />
                </div>
                <div className="term-output">
                  {(c.output || []).map((line: any, li: number) => (
                    <div key={li} className="term-line">
                      {rawText(line)}
                    </div>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div className="term-body">
              <div className="term-prompt-line">
                <span className="term-prompt-host">{rawText(d.host)}:~$</span>{" "}
                <span
                  className="term-prompt-cmd"
                  {...ce}
                  data-nested="commands"
                  data-idx={String(activeIdx)}
                  data-field="cmd"
                >
                  {rawText(activeCmd.cmd)}
                </span>
                <span className="term-cursor" />
              </div>
              <div className="term-output">
                {(activeCmd.output || []).map((line: any, li: number) => (
                  <div
                    key={li}
                    className="term-line"
                    {...ce}
                    data-nested-list="commands"
                    data-idx={String(activeIdx)}
                    data-field="output"
                    data-sub-idx={String(li)}
                  >
                    {rawText(line)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <aside className="term-portrait-card">
          <div className="term-avatar-frame">
            <SafeImg
              src={d.portrait}
              alt={d.name}
              isExport={isExport}
              fallback={<span className="term-avatar-init">{(d.name || "D").charAt(0)}</span>}
            />
            <button type="button" className="pf-upload-overlay" data-upload="terminal-portrait">
              📷 Photo
            </button>
          </div>
          <span className="term-id-tag" {...ce} data-bind="uidTag">
            {textVal(d.uidTag, "UID // 1000")}
          </span>
          <h1 className="term-name" {...ce} data-bind="name">
            {rawText(d.name)}
          </h1>
          <p className="term-role" {...ce} data-bind="role">
            {rawText(d.role)}
          </p>
          <div className="term-meta-rows">
            <div>
              <span {...ce} data-bind="locLabel">
                {textVal(d.locLabel, "LOC")}
              </span>
              <strong {...ce} data-bind="location">
                {rawText(d.location)}
              </strong>
            </div>
            <div>
              <span {...ce} data-bind="stsLabel">
                {textVal(d.stsLabel, "STS")}
              </span>
              <strong {...ce} data-bind="availability">
                {rawText(d.availability)}
              </strong>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
});

export const BroadsheetHeroSection = memo(function BroadsheetHeroSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const hasPortrait = Boolean(resolveSafeImageUrl(d.portrait, isExport));

  return (
    <section className="pf-broadsheet" id={safeSecId}>
      <div className="bs-top-meta">
        <span {...ce} data-bind="vol">
          {rawText(d.vol)}
        </span>
        <span {...ce} data-bind="edition">
          {rawText(d.edition)}
        </span>
        <span {...ce} data-bind="location">
          {rawText(d.location)}
        </span>
      </div>
      <div className="bs-masthead">
        <h1 {...ce} data-bind="masthead">
          {rawText(d.masthead)}
        </h1>
        <p {...ce} data-bind="tagline">
          {rawText(d.tagline)}
        </p>
      </div>
      <div className="bs-columns">
        <article className="bs-col">
          {hasPortrait ? (
            <figure className="bs-portrait-plate">
              <SafeImg src={d.portrait} alt={d.masthead} isExport={isExport} />
              <button type="button" className="pf-upload-overlay" data-upload="broadsheet-portrait">
                📷 Photo
              </button>
            </figure>
          ) : null}
          <h3 {...ce} data-bind="leadHead">
            {rawText(d.leadHead)}
          </h3>
          <p {...ce} data-bind="leadBody">
            {rawText(d.leadBody)}
          </p>
        </article>
        <article className="bs-col">
          <h3 {...ce} data-bind="col2Head">
            {rawText(d.col2Head)}
          </h3>
          <p {...ce} data-bind="col2Body">
            {rawText(d.col2Body)}
          </p>
        </article>
        <article className="bs-col">
          <h3 {...ce} data-bind="col3Head">
            {rawText(d.col3Head)}
          </h3>
          <p {...ce} data-bind="col3Body">
            {rawText(d.col3Body)}
          </p>
        </article>
      </div>
    </section>
  );
});

export const IndexTableSection = memo(function IndexTableSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const items: any[] = Array.isArray(d.items) ? d.items : [];
  const cats = ["All", ...new Set(items.map((r) => r.category))];
  const activeCat = cats.includes(d.activeCategory) ? d.activeCategory : "All";
  const allRows = items.map((item, origIdx) => ({ ...item, origIdx }));
  const rows = isExport ? allRows : allRows.filter((r) => activeCat === "All" || r.category === activeCat);

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>{" "}
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className="pf-cert-tabs">
        {cats.map((cat) => (
          <button
            key={String(cat)}
            type="button"
            className={`pf-cert-tab${cat === activeCat ? " active" : ""}`}
            data-action="filter-index"
            data-cat={rawText(cat)}
          >
            {rawText(cat)}
          </button>
        ))}
      </div>
      <div className="pf-index-head">
        <span {...ce} data-bind="colYear">
          {textVal(d.colYear, "Year")}
        </span>
        <span {...ce} data-bind="colProject">
          {textVal(d.colProject, "Project")}
        </span>
        <span className="idx-cat" {...ce} data-bind="colCat">
          {textVal(d.colCat, "Category")}
        </span>
        <span className="idx-stack" {...ce} data-bind="colStack">
          {textVal(d.colStack, "Stack")}
        </span>
        <span style={{ textAlign: "right" }} {...ce} data-bind="colLink">
          {textVal(d.colLink, "Link")}
        </span>
      </div>
      <div>
        {rows.map((r) => {
          const isRowHidden = isExport && activeCat !== "All" && r.category !== activeCat;
          return (
            <div
              key={r.origIdx}
              className="pf-index-row"
              data-cat={rawText(r.category)}
              hidden={isRowHidden}
            >
              <span
                className="idx-year"
                {...ce}
                data-nested="items"
                data-idx={String(r.origIdx)}
                data-field="year"
              >
                {rawText(r.year)}
              </span>
              <span
                className="idx-name"
                {...ce}
                data-nested="items"
                data-idx={String(r.origIdx)}
                data-field="name"
              >
                {rawText(r.name)}
              </span>
              <span
                className="idx-cat"
                {...ce}
                data-nested="items"
                data-idx={String(r.origIdx)}
                data-field="category"
              >
                {rawText(r.category)}
              </span>
              <span
                className="idx-stack"
                {...ce}
                data-nested="items"
                data-idx={String(r.origIdx)}
                data-field="stack"
              >
                {rawText(r.stack)}
              </span>
              <span
                className="idx-link"
                {...ce}
                data-nested="items"
                data-idx={String(r.origIdx)}
                data-field="link"
              >
                {rawText(r.link)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
});

export const StatementFooterSection = memo(function StatementFooterSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const socials: string[] = Array.isArray(d.socials) ? d.socials : ["IG", "YT", "X", "IN"];

  return (
    <footer className="pf-statement-footer" id="pf-contact">
      <div className="sf-inner">
        <h2 className="sf-headline">
          <span {...ce} data-bind="leadText">
            {rawText(d.leadText)}
          </span>{" "}
          <em style={{ fontStyle: "normal", color: "#FFFFFF" }} {...ce} data-bind="highlightText">
            {rawText(d.highlightText)}
          </em>{" "}
          <span {...ce} data-bind="endText">
            {rawText(d.endText)}
          </span>
        </h2>
        <div className="sf-meta-bar">
          <div>
            <span
              style={{
                display: "block",
                fontSize: "0.7rem",
                color: "#888",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: 4,
              }}
              {...ce}
              data-bind="emailLabel"
            >
              {textVal(d.emailLabel, "Email")}
            </span>
            <span className="sf-email" {...ce} data-bind="email">
              {rawText(d.email)}
            </span>
          </div>
          <div style={{ fontSize: "0.82rem", color: "#999" }} {...ce} data-bind="location">
            {rawText(d.location)}
          </div>
          <div className="pf-socials-row">
            {socials.map((s, i) => (
              <span
                key={i}
                className="pf-social-circle"
                style={{ background: "#181818", color: "#fff", borderColor: "rgba(255,255,255,.2)" }}
                {...ce}
                data-list="socials"
                data-idx={String(i)}
              >
                {rawText(s)}
              </span>
            ))}
          </div>
        </div>
        <div className="sf-wordmark" {...ce} data-bind="wordmark">
          {rawText(d.wordmark)}
        </div>
      </div>
    </footer>
  );
});

export const AboutSection = memo(function AboutSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const stories: any[] = Array.isArray(d.stories) ? d.stories : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>{" "}
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className="pf-about-grid">
        <div className="pf-about-photo">
          <SafeImg
            src={d.photo}
            alt="About photo"
            isExport={isExport}
            fallback={
              <div className="pf-photo-placeholder">
                <span style={{ fontSize: "2rem", opacity: 0.5 }}>✦</span>
                <span>About Photo</span>
              </div>
            }
          />
          <button type="button" className="pf-upload-overlay" data-upload="about-photo">
            📷 Upload Photo
          </button>
        </div>
        <div>
          <blockquote className="pf-serif-quote" {...ce} data-bind="pullQuote">
            {rawText(d.pullQuote)}
          </blockquote>
          <p className="pf-bio-para" {...ce} data-bind="bio1">
            {rawText(d.bio1)}
          </p>
          <p className="pf-bio-para" {...ce} data-bind="bio2">
            {rawText(d.bio2)}
          </p>
        </div>
      </div>
      {d.showLearnMore ? (
        <>
          <div className="pf-learn-more-wrap">
            <button
              type="button"
              className="pf-learn-btn"
              data-action="toggle-learn-more"
              data-learn-more={textVal(d.learnMoreText, "LEARN MORE ▼")}
              data-show-less={textVal(d.showLessText, "SHOW LESS ▲")}
              {...ce}
              data-bind={d.expanded ? "showLessText" : "learnMoreText"}
            >
              {d.expanded
                ? textVal(d.showLessText, "SHOW LESS ▲")
                : textVal(d.learnMoreText, "LEARN MORE ▼")}
            </button>
          </div>
          {d.expanded || isExport ? (
            <div className="pf-stories-list" hidden={!d.expanded}>
              {stories.map((st, i) => (
                <div key={i} className="pf-story-row pf-card-surface">
                  <div className="pf-story-visual">
                    <strong {...ce} data-nested="stories" data-idx={String(i)} data-field="title">
                      {rawText(st.title)}
                    </strong>
                    <small {...ce} data-nested="stories" data-idx={String(i)} data-field="sub">
                      {rawText(st.sub)}
                    </small>
                  </div>
                  <div className="pf-story-copy">
                    <p {...ce} data-nested="stories" data-idx={String(i)} data-field="copy">
                      {rawText(st.copy)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
});

export const SkillsSection = memo(function SkillsSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const safeSecId = sanitizeDomId(sec.id);
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>{" "}
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className={`pf-skills-grid${d.columns === 2 ? " cols-2" : ""}`}>
        {items.map((skill, i) => (
          <div key={i} className="pf-skill-row">
            <span className="pf-skill-plus">+</span>
            <span {...ce} data-list="items" data-idx={String(i)}>
              {rawText(skill)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
});

export const TechnologiesSection = memo(function TechnologiesSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const safeSecId = sanitizeDomId(sec.id);
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className={`pf-tech-grid${d.columns === 4 ? " cols-4" : ""}`}>
        {items.map((tech, i) => (
          <div key={i} className="pf-tech-card">
            <span
              className="pf-tech-glyph"
              {...ce}
              data-nested="items"
              data-idx={String(i)}
              data-field="glyph"
            >
              {rawText(tech.glyph)}
            </span>
            <span
              className="pf-tech-name"
              {...ce}
              data-nested="items"
              data-idx={String(i)}
              data-field="name"
            >
              {rawText(tech.name)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
});

export const CertificationsSection = memo(function CertificationsSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const items: any[] = Array.isArray(d.items) ? d.items : [];
  const categories = ["All", ...new Set(items.map((c) => c.category))];
  const activeCat = categories.includes(d.activeCategory) ? d.activeCategory : "All";
  const allCerts = items.map((item, origIdx) => ({ ...item, origIdx }));
  const visibleItems = isExport
    ? allCerts
    : allCerts.filter((item) => activeCat === "All" || item.category === activeCat);

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className="pf-cert-tabs">
        {categories.map((cat) => (
          <button
            key={String(cat)}
            type="button"
            className={`pf-cert-tab${cat === activeCat ? " active" : ""}`}
            data-action="filter-cert"
            data-cat={rawText(cat)}
          >
            {rawText(cat)}
            {cat === "All" ? ` (${items.length})` : ""}
          </button>
        ))}
      </div>
      <div className="pf-certs-grid">
        {visibleItems.map((cert) => {
          const isCertHidden = isExport && activeCat !== "All" && cert.category !== activeCat;
          return (
            <article
              key={cert.origIdx}
              className="pf-cert-card pf-card-surface"
              data-cat={rawText(cert.category)}
              hidden={isCertHidden}
            >
              <div>
                <span
                  className="pf-cert-cat"
                  {...ce}
                  data-nested="items"
                  data-idx={String(cert.origIdx)}
                  data-field="category"
                >
                  {rawText(cert.category)}
                </span>
                <h3
                  className="pf-cert-name"
                  {...ce}
                  data-nested="items"
                  data-idx={String(cert.origIdx)}
                  data-field="title"
                >
                  {rawText(cert.title)}
                </h3>
              </div>
              <div className="pf-cert-foot">
                <span {...ce} data-nested="items" data-idx={String(cert.origIdx)} data-field="issuer">
                  {rawText(cert.issuer)}
                </span>
                <span
                  className="pf-cert-link"
                  {...ce}
                  data-nested="items"
                  data-idx={String(cert.origIdx)}
                  data-field="linkLabel"
                >
                  {textVal(cert.linkLabel, "View ↗")}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});

export const FaqSplitSection = memo(function FaqSplitSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingDim">
          {rawText(d.headingDim)}
        </span>{" "}
        <span className="tone-accent" {...ce} data-bind="headingBold">
          {rawText(d.headingBold)}
        </span>
      </h2>
      <div className="pf-faq-grid">
        <div className="faq-list">
          {items.map((it, i) => {
            const isOpen = d.openIdx === i;
            return (
              <article key={i} className="faq-item pf-card-surface">
                <button
                  type="button"
                  className="faq-q-btn"
                  data-action="toggle-faq"
                  data-idx={String(i)}
                >
                  <span>
                    <span className="faq-num">0{i + 1}</span>
                    <span {...ce} data-nested="items" data-idx={String(i)} data-field="q">
                      {rawText(it.q)}
                    </span>
                  </span>
                  <span data-faq-icon="">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen || isExport ? (
                  <p
                    className="faq-answer"
                    hidden={!isOpen}
                    {...ce}
                    data-nested="items"
                    data-idx={String(i)}
                    data-field="a"
                  >
                    {rawText(it.a)}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
        <aside className="faq-cta-card pf-card-surface">
          <span className="pf-pill-avatar" style={{ width: 44, height: 44, fontSize: "1rem" }}>
            {textVal(d.ctaInitial, "R")}
          </span>
          <h3 {...ce} data-bind="ctaTitle">
            {rawText(d.ctaTitle)}
          </h3>
          <p {...ce} data-bind="ctaBody">
            {rawText(d.ctaBody)}
          </p>
          <a href="#pf-contact" className="pf-cta-pill" {...ce} data-bind="ctaBtn">
            {rawText(d.ctaBtn)}
          </a>
        </aside>
      </div>
    </section>
  );
});

export const ServicesSection = memo(function ServicesSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const safeSecId = sanitizeDomId(sec.id);
  const tools: any[] = Array.isArray(d.tools) ? d.tools : [];
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <div className="pf-services-grid">
        <div>
          <h2 className="pf-sec-title" style={{ marginBottom: 14 }}>
            <span className="tone-muted" {...ce} data-bind="headingDim">
              {rawText(d.headingDim)}
            </span>
            <br />
            <span className="tone-accent" {...ce} data-bind="headingBold">
              {rawText(d.headingBold)}
            </span>
          </h2>
          <div className="srv-toolbox">
            <span className="srv-toolbox-label" {...ce} data-bind="toolboxLabel">
              {rawText(d.toolboxLabel)}
            </span>
            <div className="srv-tools-row">
              {tools.map((t, i) => (
                <span
                  key={i}
                  className="srv-tool-tile"
                  {...ce}
                  data-list="tools"
                  data-idx={String(i)}
                >
                  {rawText(t)}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="srv-list">
          {items.map((it, i) => (
            <div key={i} className="srv-row">
              <span className="srv-badge">{textVal(it.icon, "✦")}</span>
              <div>
                <strong {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                  {rawText(it.title)}
                </strong>
                <small {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                  {rawText(it.desc)}
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
