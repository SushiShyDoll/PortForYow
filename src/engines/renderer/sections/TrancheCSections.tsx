/* eslint-disable @typescript-eslint/no-explicit-any */
import { Fragment, memo, type CSSProperties } from "react";
import { sanitizeCssValue, sanitizeDomId } from "@/domain/security/sanitizers";
import { ceProps, rawText, resolveSafeImageUrl, SafeImg, textVal } from "../renderHelpers";
import type { SectionRenderProps } from "../types";

export const BrutalHeroSection = memo(function BrutalHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const stickers: any[] = Array.isArray(d.stickers) ? d.stickers : [];
  const cards: any[] = Array.isArray(d.cards) ? d.cards : [];

  return (
    <section className="pf-brutal-section" id={safeSecId}>
      <div className="brutal-ticker">
        {stickers.map((st, i) => (
          <span key={i} className="brutal-sticker" {...ce} data-list="stickers" data-idx={String(i)}>
            {rawText(st)}
          </span>
        ))}
      </div>
      <div className="brutal-top-grid">
        <div className="brutal-poster-head">
          <span className="brutal-badge-row">
            <strong {...ce} data-bind="name">
              {rawText(d.name)}
            </strong>
            <span {...ce} data-bind="role">
              {rawText(d.role)}
            </span>
          </span>
          <h1 className="brutal-headline" {...ce} data-bind="headline">
            {rawText(d.headline)}
          </h1>
          <p className="brutal-intro" {...ce} data-bind="intro">
            {rawText(d.intro)}
          </p>
          <a href="#pf-contact" className="brutal-cta-btn" {...ce} data-bind="ctaText">
            {textVal(d.ctaText, "START A PROJECT →")}
          </a>
        </div>
        <div className="brutal-portrait-card">
          <div className="brutal-photo-wrap">
            <SafeImg
              src={d.portrait}
              alt={d.name}
              isExport={isExport}
              fallback={<span className="brutal-photo-init">{(d.name || "M").charAt(0)}</span>}
            />
            <button type="button" className="pf-upload-overlay" data-upload="brutal-portrait">
              📷 Photo
            </button>
          </div>
          <div className="brutal-photo-foot">
            <span {...ce} data-bind="location">
              {rawText(d.location)}
            </span>
            <span {...ce} data-bind="issueLabel">
              {textVal(d.issueLabel, "ISSUE 2026")}
            </span>
          </div>
        </div>
      </div>
      <div className="brutal-cards-row">
        {cards.map((c, i) => (
          <article key={i} className={`brutal-zine-card bz-${i}`}>
            <div className="bz-top">
              <span className="bz-num" {...ce} data-nested="cards" data-idx={String(i)} data-field="num">
                {rawText(c.num)}
              </span>
              <span className="bz-tag" {...ce} data-nested="cards" data-idx={String(i)} data-field="tag">
                {rawText(c.tag)}
              </span>
            </div>
            <h3 {...ce} data-nested="cards" data-idx={String(i)} data-field="title">
              {rawText(c.title)}
            </h3>
            <p {...ce} data-nested="cards" data-idx={String(i)} data-field="desc">
              {rawText(c.desc)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
});

export const PolaroidBoardSection = memo(function PolaroidBoardSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const polaroids: any[] = Array.isArray(d.polaroids) ? d.polaroids : [];

  return (
    <section className="pf-polaroid-section" id={safeSecId}>
      <div className="pol-desk-header">
        <div className="pol-desk-note">
          <span className="pol-kicker" {...ce} data-bind="kicker">
            {rawText(d.kicker)}
          </span>
          <h1 className="pol-headline" {...ce} data-bind="headline">
            {rawText(d.headline)}
          </h1>
          <p className="pol-note-copy" {...ce} data-bind="note">
            {rawText(d.note)}
          </p>
        </div>
        <div className="pol-author-card">
          <div className="pol-tape" />
          <div className="pol-author-photo">
            <SafeImg
              src={d.portrait}
              alt={d.name}
              isExport={isExport}
              fallback={<span className="pol-init">{(d.name || "C").charAt(0)}</span>}
            />
            <button type="button" className="pf-upload-overlay" data-upload="polaroid-portrait">
              📷 Photo
            </button>
          </div>
          <span className="pol-handwriting" {...ce} data-bind="name">
            {rawText(d.name)}
          </span>
        </div>
      </div>
      <div className="pol-prints-grid">
        {polaroids.map((p, i) => (
          <figure
            key={i}
            className="pol-print-card"
            style={{ "--pol-tilt": sanitizeCssValue(p.tilt, "0deg") } as CSSProperties}
          >
            <span className="pol-tape" />
            <div className="pol-print-img">
              <SafeImg
                src={p.image}
                alt={p.caption}
                isExport={isExport}
                fallback={<span className="pol-placeholder">{textVal(p.tag, "FILM")}</span>}
              />
              <button
                type="button"
                className="pf-upload-overlay"
                data-upload="polaroid-shot"
                data-idx={String(i)}
              >
                📷 Photo
              </button>
            </div>
            <figcaption className="pol-print-cap">
              <span
                className="pol-handwriting"
                {...ce}
                data-nested="polaroids"
                data-idx={String(i)}
                data-field="caption"
              >
                {rawText(p.caption)}
              </span>
              <small {...ce} data-nested="polaroids" data-idx={String(i)} data-field="tag">
                {rawText(p.tag)}
              </small>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
});

export const CyberHeroSection = memo(function CyberHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const metrics: any[] = Array.isArray(d.metrics) ? d.metrics : [];

  return (
    <section className="pf-cyber-section" id={safeSecId}>
      <div className="cyber-hud-bar">
        <span {...ce} data-bind="coords">
          {rawText(d.coords)}
        </span>
        <span className="cyber-live-badge">
          <i className="pf-avail-dot" />
          <span {...ce} data-bind="status">
            {rawText(d.status)}
          </span>
        </span>
        <span {...ce} data-bind="build">
          {rawText(d.build)}
        </span>
      </div>
      <div className="cyber-main-grid">
        <div className="cyber-copy-col">
          <span className="cyber-role-tag" {...ce} data-bind="role">
            {rawText(d.role)}
          </span>
          <h1 className="cyber-headline" {...ce} data-bind="headline">
            {rawText(d.headline)}
          </h1>
          <p className="cyber-intro" {...ce} data-bind="intro">
            {rawText(d.intro)}
          </p>
          <div className="cyber-metrics-grid">
            {metrics.map((m, i) => (
              <div key={i} className="cyber-metric-card">
                <span
                  className="cm-code"
                  {...ce}
                  data-nested="metrics"
                  data-idx={String(i)}
                  data-field="code"
                >
                  {rawText(m.code)}
                </span>
                <strong
                  className="cm-val"
                  {...ce}
                  data-nested="metrics"
                  data-idx={String(i)}
                  data-field="val"
                >
                  {rawText(m.val)}
                </strong>
                <small
                  className="cm-label"
                  {...ce}
                  data-nested="metrics"
                  data-idx={String(i)}
                  data-field="label"
                >
                  {rawText(m.label)}
                </small>
              </div>
            ))}
          </div>
        </div>
        <aside className="cyber-dossier-card">
          <div className="cyber-dossier-top">
            <span {...ce} data-bind="dossierLabel">
              {textVal(d.dossierLabel, "OPERATOR // PROFILE")}
            </span>
            <span {...ce} data-bind="dossierId">
              {textVal(d.dossierId, "ID:042")}
            </span>
          </div>
          <div className="cyber-portrait-box">
            <SafeImg
              src={d.portrait}
              alt={d.name}
              isExport={isExport}
              fallback={<span className="cyber-init">{(d.name || "T").charAt(0)}</span>}
            />
            <button type="button" className="pf-upload-overlay" data-upload="cyber-portrait">
              📷 Photo
            </button>
          </div>
          <div className="cyber-dossier-foot">
            <strong {...ce} data-bind="name">
              {rawText(d.name)}
            </strong>
            <a href="#pf-contact" className="cyber-uplink-btn" {...ce} data-bind="ctaText">
              {textVal(d.ctaText, "OPEN UPLINK ↗")}
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
});

export const OsDesktopSection = memo(function OsDesktopSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const hasPortrait = Boolean(resolveSafeImageUrl(d.portrait, isExport));
  const folders: any[] = Array.isArray(d.folders) ? d.folders : [];
  const toolkit: any[] = Array.isArray(d.toolkit) ? d.toolkit : [];

  return (
    <section className="pf-os-section" id={safeSecId}>
      <div className="os-menubar">
        <div className="os-menu-items">
          <span>❖</span>
          <span {...ce} data-bind="osName">
            {rawText(d.osName)}
          </span>
          <span {...ce} data-bind="menu1">
            {textVal(d.menu1, "File")}
          </span>
          <span {...ce} data-bind="menu2">
            {textVal(d.menu2, "Work")}
          </span>
          <span {...ce} data-bind="menu3">
            {textVal(d.menu3, "Contact")}
          </span>
        </div>
        <span {...ce} data-bind="clock">
          {rawText(d.clock)}
        </span>
      </div>
      <div className="os-desktop-grid">
        <article className="os-window">
          <div className="os-win-bar">
            <span className="os-dots">
              <i />
              <i />
              <i />
            </span>
            <span {...ce} data-bind="win1Title">
              {textVal(d.win1Title, "README.txt")}
            </span>
            <span>—</span>
          </div>
          <div className="os-win-body">
            <div className="os-readme-head">
              {hasPortrait ? (
                <div className="os-avatar-chip">
                  <SafeImg src={d.portrait} alt={d.readmeTitle} isExport={isExport} />
                  <button type="button" className="pf-upload-overlay" data-upload="os-portrait">
                    📷
                  </button>
                </div>
              ) : null}
              <h2 {...ce} data-bind="readmeTitle">
                {rawText(d.readmeTitle)}
              </h2>
            </div>
            <p {...ce} data-bind="readmeBody">
              {rawText(d.readmeBody)}
            </p>
            <span className="pf-tech-chip" {...ce} data-bind="readmeTag">
              {rawText(d.readmeTag)}
            </span>
          </div>
        </article>

        <article className="os-window">
          <div className="os-win-bar">
            <span className="os-dots">
              <i />
              <i />
              <i />
            </span>
            <span {...ce} data-bind="win2Title">
              {textVal(d.win2Title, "SELECTED_WORK/")}
            </span>
            <span>{folders.length} items</span>
          </div>
          <div className="os-win-body">
            <div className="os-folder-list">
              {folders.map((f, i) => (
                <div key={i} className="os-file-item">
                  <strong {...ce} data-nested="folders" data-idx={String(i)} data-field="name">
                    {rawText(f.name)}
                  </strong>
                  <small {...ce} data-nested="folders" data-idx={String(i)} data-field="meta">
                    {rawText(f.meta)}
                  </small>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="os-window">
          <div className="os-win-bar">
            <span className="os-dots">
              <i />
              <i />
              <i />
            </span>
            <span {...ce} data-bind="win3Title">
              {textVal(d.win3Title, "TOOLKIT.cfg")}
            </span>
            <span {...ce} data-bind="win3Status">
              {textVal(d.win3Status, "OK")}
            </span>
          </div>
          <div className="os-win-body">
            <div className="pf-tech-chips">
              {toolkit.map((t, i) => (
                <span key={i} className="pf-tech-chip" {...ce} data-list="toolkit" data-idx={String(i)}>
                  {rawText(t)}
                </span>
              ))}
            </div>
          </div>
        </article>

        <article className="os-window">
          <div className="os-win-bar">
            <span className="os-dots">
              <i />
              <i />
              <i />
            </span>
            <span {...ce} data-bind="win4Title">
              {textVal(d.win4Title, "CONTACT.app")}
            </span>
            <span>↗</span>
          </div>
          <div className="os-win-body">
            <p style={{ marginBottom: 10 }} {...ce} data-bind="contactLabel">
              {textVal(d.contactLabel, "Direct dispatch:")}
            </p>
            <strong style={{ fontFamily: "var(--font-mono)", fontSize: "0.9rem" }} {...ce} data-bind="contactEmail">
              {rawText(d.contactEmail)}
            </strong>
          </div>
        </article>
      </div>
    </section>
  );
});

export const ExperienceSection = memo(function ExperienceSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const safeSecId = sanitizeDomId(sec.id);
  const variant = d.variant || "timeline";
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  const headingEl = (
    <h2 className="pf-sec-title">
      <span className="tone-muted" {...ce} data-bind="headingFirst">
        {rawText(d.headingFirst)}
      </span>{" "}
      <span className="tone-accent" {...ce} data-bind="headingSecond">
        {rawText(d.headingSecond)}
      </span>
    </h2>
  );

  if (variant === "git-log") {
    const hashes = ["a8f9b2c", "e41d70f", "9c3a51e", "7b2e04a", "4d8f19c"];
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-git-log">
          <div className="git-cmd-bar">
            <span>$ git log --graph --decorate --stat career/main</span>
            <span>BRANCH: main</span>
          </div>
          {items.map((item, i) => (
            <article key={i} className="git-commit-row">
              <div className="git-rail" aria-hidden="true">
                <span className="git-dot" />
                <span className="git-line" />
              </div>
              <div className="git-commit-card">
                <div className="git-meta-line">
                  <span className="git-hash">commit {hashes[i % hashes.length]}</span>
                  {i === 0 ? <span className="git-branch-pill">HEAD -&gt; main</span> : null}
                  <span className="git-date" {...ce} data-nested="items" data-idx={String(i)} data-field="period">
                    {rawText(item.period)}
                  </span>
                </div>
                <h3 className="git-msg">
                  <span className="git-feat">feat(role):</span>{" "}
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                    {rawText(item.role)}
                  </span>{" "}
                  <em className="git-at">@</em>{" "}
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="org">
                    {rawText(item.org)}
                  </span>
                </h3>
                <p className="git-body" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                  {rawText(item.desc)}
                </p>
                <div className="git-tags">
                  {(item.tags || []).map((t: any, ti: number) => (
                    <span
                      key={ti}
                      className="git-tag"
                      {...ce}
                      data-nested-list="items"
                      data-idx={String(i)}
                      data-field="tags"
                      data-sub-idx={String(ti)}
                    >
                      {rawText(t)}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "roadmap") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-roadmap-track">
          {items.map((item, i) => (
            <article key={i} className="roadmap-node pf-card-surface">
              <div className="rm-pin-row">
                <span className="rm-dot">0{i + 1}</span>
                <span className="rm-period" {...ce} data-nested="items" data-idx={String(i)} data-field="period">
                  {rawText(item.period)}
                </span>
              </div>
              <h3 className="rm-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                {rawText(item.role)}
              </h3>
              <p className="rm-org" {...ce} data-nested="items" data-idx={String(i)} data-field="org">
                {rawText(item.org)}
              </p>
              <p className="rm-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                {rawText(item.desc)}
              </p>
              <div className="pf-tech-chips">
                {(item.tags || []).map((t: any, ti: number) => (
                  <span
                    key={ti}
                    className="pf-tech-chip"
                    {...ce}
                    data-nested-list="items"
                    data-idx={String(i)}
                    data-field="tags"
                    data-sub-idx={String(ti)}
                  >
                    {rawText(t)}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "ledger") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-exp-ledger">
          {items.map((item, i) => {
            const tags: any[] = Array.isArray(item.tags) ? item.tags : [];
            return (
              <article key={i} className="ledger-entry">
                <div className="ledger-date" {...ce} data-nested="items" data-idx={String(i)} data-field="period">
                  {rawText(item.period)}
                </div>
                <div className="ledger-title-col">
                  <h3 {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                    {rawText(item.role)}
                  </h3>
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="org">
                    {rawText(item.org)}
                  </span>
                </div>
                <div className="ledger-desc-col">
                  <p {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                    {rawText(item.desc)}
                  </p>
                  <small>
                    {tags.map((t, ti) => (
                      <Fragment key={ti}>
                        {ti > 0 ? " · " : null}
                        <span
                          {...ce}
                          data-nested-list="items"
                          data-idx={String(i)}
                          data-field="tags"
                          data-sub-idx={String(ti)}
                        >
                          {rawText(t)}
                        </span>
                      </Fragment>
                    ))}
                  </small>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (variant === "stickers") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-exp-stickers">
          {items.map((item, i) => (
            <article key={i} className={`exp-sticker-card sc-${i % 3}`}>
              <span className="exp-sticker-pin" {...ce} data-nested="items" data-idx={String(i)} data-field="period">
                {rawText(item.period)}
              </span>
              <h3 {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                {rawText(item.role)}
              </h3>
              <strong className="exp-sticker-org" {...ce} data-nested="items" data-idx={String(i)} data-field="org">
                {rawText(item.org)}
              </strong>
              <p {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                {rawText(item.desc)}
              </p>
              <div className="pf-tech-chips">
                {(item.tags || []).map((t: any, ti: number) => (
                  <span
                    key={ti}
                    className="pf-tech-chip"
                    {...ce}
                    data-nested-list="items"
                    data-idx={String(i)}
                    data-field="tags"
                    data-sub-idx={String(ti)}
                  >
                    {rawText(t)}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="pf-container" id={safeSecId}>
      {headingEl}
      <div className="pf-timeline">
        {items.map((item, i) => (
          <article key={i} className="pf-timeline-item pf-card-surface">
            <div className="tl-period" {...ce} data-nested="items" data-idx={String(i)} data-field="period">
              {rawText(item.period)}
            </div>
            <div>
              <h3 className="tl-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                {rawText(item.role)}
              </h3>
              <p className="tl-org" {...ce} data-nested="items" data-idx={String(i)} data-field="org">
                {rawText(item.org)}
              </p>
              <p className="tl-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                {rawText(item.desc)}
              </p>
              <div className="pf-tech-chips">
                {(item.tags || []).map((t: any, ti: number) => (
                  <span
                    key={ti}
                    className="pf-tech-chip"
                    {...ce}
                    data-nested-list="items"
                    data-idx={String(i)}
                    data-field="tags"
                    data-sub-idx={String(ti)}
                  >
                    {rawText(t)}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});

export const ProjectsSection = memo(function ProjectsSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const variant = d.variant || "cards";
  const items: any[] = Array.isArray(d.items) ? d.items : [];

  const headingEl = (
    <h2 className="pf-sec-title">
      <span className="tone-muted" {...ce} data-bind="headingFirst">
        {rawText(d.headingFirst)}
      </span>{" "}
      <span className="tone-accent" {...ce} data-bind="headingSecond">
        {rawText(d.headingSecond)}
      </span>
    </h2>
  );

  if (variant === "spotlight") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-proj-spotlights">
          {items.map((proj, i) => (
            <article key={i} className={`proj-spotlight-row${i % 2 === 1 ? " is-flipped" : ""}`}>
              <div className="proj-spot-media">
                <SafeImg
                  src={proj.image}
                  alt={proj.title}
                  isExport={isExport}
                  fallback={
                    <div className="proj-spot-fallback">
                      <span>0{i + 1}</span>
                      <strong>{rawText(proj.title)}</strong>
                    </div>
                  }
                />
                <button
                  type="button"
                  className="pf-upload-overlay"
                  data-upload="project-cover"
                  data-idx={String(i)}
                >
                  📷 Upload Cover
                </button>
              </div>
              <div className="proj-spot-copy">
                <div className="proj-spot-kicker">
                  <span className="proj-spot-num">0{i + 1}</span>
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                    {rawText(proj.role)}
                  </span>
                </div>
                <h3 className="proj-spot-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                  {rawText(proj.title)}
                </h3>
                <p className="proj-spot-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                  {rawText(proj.desc)}
                </p>
                <div className="pf-tech-chips">
                  {(proj.tags || []).map((t: any, ti: number) => (
                    <span
                      key={ti}
                      className="pf-tech-chip"
                      {...ce}
                      data-nested-list="items"
                      data-idx={String(i)}
                      data-field="tags"
                      data-sub-idx={String(ti)}
                    >
                      {rawText(t)}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "bento-projects") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-proj-bento">
          {items.map((proj, i) => (
            <article key={i} className={`proj-bento-tile pf-card-surface${i === 0 ? " is-featured" : ""}`}>
              <div className="proj-bento-media">
                <SafeImg
                  src={proj.image}
                  alt={proj.title}
                  isExport={isExport}
                  fallback={<span className="pf-proj-placeholder-tag">{rawText(proj.title)}</span>}
                />
                <span className="proj-bento-idx">0{i + 1}</span>
                <button
                  type="button"
                  className="pf-upload-overlay"
                  data-upload="project-cover"
                  data-idx={String(i)}
                >
                  📷 Cover
                </button>
              </div>
              <div className="proj-bento-body">
                <span className="pf-proj-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                  {rawText(proj.role)}
                </span>
                <h3 className="pf-proj-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                  {rawText(proj.title)}
                </h3>
                <p className="pf-proj-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                  {rawText(proj.desc)}
                </p>
                <div className="pf-tech-chips">
                  {(proj.tags || []).map((t: any, ti: number) => (
                    <span
                      key={ti}
                      className="pf-tech-chip"
                      {...ce}
                      data-nested-list="items"
                      data-idx={String(i)}
                      data-field="tags"
                      data-sub-idx={String(ti)}
                    >
                      {rawText(t)}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "accordion") {
    const openIdx = typeof d.openIdx === "number" ? d.openIdx : 0;
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-proj-accordion">
          {items.map((proj, i) => {
            const isOpen = openIdx === i;
            return (
              <article key={i} className={`proj-acc-row${isOpen ? " is-open" : ""}`}>
                <button
                  type="button"
                  className="proj-acc-head"
                  data-action="toggle-proj-acc"
                  data-idx={String(i)}
                >
                  <span className="proj-acc-num">0{i + 1}</span>
                  <strong className="proj-acc-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                    {rawText(proj.title)}
                  </strong>
                  <span className="proj-acc-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                    {rawText(proj.role)}
                  </span>
                  <span className="proj-acc-toggle">{isOpen ? "−" : "+"}</span>
                </button>
                {isOpen || isExport ? (
                  <div className="proj-acc-panel" hidden={!isOpen}>
                    <div className="proj-acc-copy">
                      <p {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                        {rawText(proj.desc)}
                      </p>
                      <div className="pf-tech-chips">
                        {(proj.tags || []).map((t: any, ti: number) => (
                          <span
                            key={ti}
                            className="pf-tech-chip"
                            {...ce}
                            data-nested-list="items"
                            data-idx={String(i)}
                            data-field="tags"
                            data-sub-idx={String(ti)}
                          >
                            {rawText(t)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="proj-acc-thumb">
                      <SafeImg
                        src={proj.image}
                        alt={proj.title}
                        isExport={isExport}
                        fallback={<span>{rawText(proj.title)}</span>}
                      />
                      <button
                        type="button"
                        className="pf-upload-overlay"
                        data-upload="project-cover"
                        data-idx={String(i)}
                      >
                        📷 Photo
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (variant === "brutal-posters") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-proj-brutal">
          {items.map((proj, i) => (
            <article key={i} className={`proj-brutal-card pb-${i % 3}`}>
              <div className="pb-head">
                <span className="pb-num">NO. 0{i + 1}</span>
                <span
                  className="pb-badge"
                  {...ce}
                  data-nested="items"
                  data-idx={String(i)}
                  data-field="statusLabel"
                >
                  {textVal(proj.statusLabel, proj.status === "dev" ? "IN BUILD" : "SHIPPED ★")}
                </span>
              </div>
              <h3 className="pb-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                {rawText(proj.title)}
              </h3>
              <span className="pb-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                {rawText(proj.role)}
              </span>
              <p className="pb-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                {rawText(proj.desc)}
              </p>
              <div className="pb-tags">
                {(proj.tags || []).map((t: any, ti: number) => (
                  <span
                    key={ti}
                    {...ce}
                    data-nested-list="items"
                    data-idx={String(i)}
                    data-field="tags"
                    data-sub-idx={String(ti)}
                  >
                    {rawText(t)}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (variant === "hud-modules") {
    return (
      <section className="pf-container" id={safeSecId}>
        {headingEl}
        <div className="pf-proj-hud">
          {items.map((proj, i) => {
            const hasImage = Boolean(resolveSafeImageUrl(proj.image, isExport));
            return (
              <article key={i} className="proj-hud-card">
                <div className="phud-bar">
                  <span>
                    MOD.0{i + 1} // {String(proj.tags?.[0] || "SYS").toUpperCase()}
                  </span>
                  <span
                    className="phud-status"
                    {...ce}
                    data-nested="items"
                    data-idx={String(i)}
                    data-field="statusLabel"
                  >
                    {textVal(proj.statusLabel, proj.status === "dev" ? "● BETA" : "● ONLINE")}
                  </span>
                </div>
                {hasImage ? (
                  <div className="phud-media">
                    <SafeImg src={proj.image} alt={proj.title} isExport={isExport} />
                    <button
                      type="button"
                      className="pf-upload-overlay"
                      data-upload="project-cover"
                      data-idx={String(i)}
                    >
                      📷
                    </button>
                  </div>
                ) : null}
                <h3 className="phud-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                  {rawText(proj.title)}
                </h3>
                <span className="phud-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                  {rawText(proj.role)}
                </span>
                <p className="phud-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                  {rawText(proj.desc)}
                </p>
                <div className="phud-tags">
                  {(proj.tags || []).map((t: any, ti: number) => (
                    <span
                      key={ti}
                      {...ce}
                      data-nested-list="items"
                      data-idx={String(i)}
                      data-field="tags"
                      data-sub-idx={String(ti)}
                    >
                      {rawText(t)}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="pf-container" id={safeSecId}>
      {headingEl}
      <div className={`pf-projects-grid${d.columns === 2 ? " cols-2" : ""}`}>
        {items.map((proj, i) => (
          <article key={i} className="pf-project-card pf-card-surface">
            <div className="pf-proj-media">
              <SafeImg
                src={proj.image}
                alt={proj.title}
                isExport={isExport}
                fallback={<span className="pf-proj-placeholder-tag">{rawText(proj.title)}</span>}
              />
              {proj.status === "dev" ? (
                <span className="pf-status-badge">
                  <i className="pf-status-dot" />
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="statusLabel">
                    {textVal(proj.statusLabel, "IN DEVELOPMENT")}
                  </span>
                </span>
              ) : proj.status === "live" ? (
                <span className="pf-status-badge">
                  <i className="pf-status-dot live" />
                  <span {...ce} data-nested="items" data-idx={String(i)} data-field="statusLabel">
                    {textVal(proj.statusLabel, "LIVE")}
                  </span>
                </span>
              ) : null}
              <button
                type="button"
                className="pf-upload-overlay"
                data-upload="project-cover"
                data-idx={String(i)}
              >
                📷 Upload Cover
              </button>
            </div>
            <div className="pf-proj-body">
              <h3 className="pf-proj-title" {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                {rawText(proj.title)}
              </h3>
              <p className="pf-proj-role" {...ce} data-nested="items" data-idx={String(i)} data-field="role">
                {rawText(proj.role)}
              </p>
              <p className="pf-proj-desc" {...ce} data-nested="items" data-idx={String(i)} data-field="desc">
                {rawText(proj.desc)}
              </p>
              <div className="pf-tech-chips">
                {(proj.tags || []).map((t: any, ti: number) => (
                  <span
                    key={ti}
                    className="pf-tech-chip"
                    {...ce}
                    data-nested-list="items"
                    data-idx={String(i)}
                    data-field="tags"
                    data-sub-idx={String(ti)}
                  >
                    {rawText(t)}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});

export const ContactSection = memo(function ContactSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const variant = d.variant || "split-form";

  if (variant === "terminal-prompt") {
    return (
      <section className="pf-container" id="pf-contact">
        <div className="ct-terminal-box">
          <div className="ct-term-head">
            <span className="term-dots">
              <i />
              <i />
              <i />
            </span>
            <span>ssh-dispatch :: {rawText(d.email)}</span>
            <span>TLS 1.3</span>
          </div>
          <div className="ct-term-body">
            <div className="ct-term-prompt">
              <span>$</span> contact --to{" "}
              <strong {...ce} data-bind="email">
                {rawText(d.email)}
              </strong>{" "}
              --loc &quot;
              <span {...ce} data-bind="location">
                {rawText(d.location)}
              </span>
              &quot;
            </div>
            <p className="ct-term-note" {...ce} data-bind="intro">
              # {rawText(d.intro)}
            </p>
            <form className="ct-term-form" data-action="demo-terminal-contact">
              <div className="ct-term-field">
                <label>&gt; from_email:</label>
                <input type="email" placeholder="you@domain.com" required />
              </div>
              <div className="ct-term-field">
                <label>&gt; payload:</label>
                <input type="text" placeholder="Tell me about the system or project..." required />
              </div>
              <div className="ct-term-actions">
                <button type="submit" className="ct-term-run" {...ce} data-bind="submitLabel">
                  {textVal(d.submitLabel, "RUN DISPATCH ↵")}
                </button>
                <button
                  type="button"
                  className="pf-copy-btn"
                  data-action="copy-email"
                  data-copy-email={rawText(d.email)}
                  {...ce}
                  data-bind="copyLabel"
                >
                  {textVal(d.copyLabel, "Copy Email")}
                </button>
                <span className="ct-term-status" data-term-status="" {...ce} data-bind="statusNote">
                  {textVal(d.statusNote, `[READY] ${rawText(d.availability)}`)}
                </span>
              </div>
            </form>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "big-email") {
    return (
      <section className="pf-container" id="pf-contact">
        <div className="ct-big-email">
          <div className="ct-big-top">
            <span className="ct-big-kicker">
              <i className="pf-avail-dot" />
              <span {...ce} data-bind="availability">
                {rawText(d.availability)}
              </span>
            </span>
            <span className="ct-big-loc" {...ce} data-bind="location">
              {rawText(d.location)}
            </span>
          </div>
          <p className="ct-big-lead" {...ce} data-bind="intro">
            {rawText(d.intro)}
          </p>
          <div className="ct-big-mail-row">
            <span className="ct-big-address" {...ce} data-bind="email">
              {rawText(d.email)}
            </span>
            <button
              type="button"
              className="ct-big-copy"
              data-action="copy-email"
              data-copy-email={rawText(d.email)}
              {...ce}
              data-bind="copyLabel"
            >
              {textVal(d.copyLabel, "Copy Email ↗")}
            </button>
          </div>
          <div className="ct-big-foot">
            <span {...ce} data-bind="phone">
              {rawText(d.phone)}
            </span>
            <span {...ce} data-bind="footNote">
              {textVal(d.footNote, "Direct correspondence preferred · Replies within 24h")}
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "classifieds") {
    return (
      <section className="pf-container" id="pf-contact">
        <div className="ct-classifieds">
          <div className="ct-class-head">
            <span {...ce} data-bind="classHead">
              {textVal(d.classHead, "CLASSIFIEDS & COMMISSIONS")}
            </span>
            <span>
              NO. 26 —{" "}
              <span {...ce} data-bind="location">
                {rawText(d.location)}
              </span>
            </span>
          </div>
          <div className="ct-class-grid">
            <div className="ct-class-ad">
              <span className="ct-class-stamp" {...ce} data-bind="classStamp">
                {textVal(d.classStamp, "OPEN DESK")}
              </span>
              <h3 {...ce} data-bind="classTitle">
                {textVal(
                  d.classTitle,
                  "WANTED: Thoughtful collaborations, editorial direction & enduring digital work."
                )}
              </h3>
              <p {...ce} data-bind="intro">
                {rawText(d.intro)}
              </p>
              <div className="ct-class-leaders">
                <div>
                  <span {...ce} data-bind="mailLabel">
                    {textVal(d.mailLabel, "ELECTRONIC MAIL")}
                  </span>
                  <i />
                  <strong {...ce} data-bind="email">
                    {rawText(d.email)}
                  </strong>
                </div>
                <div>
                  <span {...ce} data-bind="phoneLabel">
                    {textVal(d.phoneLabel, "TELEPHONE")}
                  </span>
                  <i />
                  <strong {...ce} data-bind="phone">
                    {rawText(d.phone)}
                  </strong>
                </div>
                <div>
                  <span {...ce} data-bind="availLabel">
                    {textVal(d.availLabel, "AVAILABILITY")}
                  </span>
                  <i />
                  <strong {...ce} data-bind="availability">
                    {rawText(d.availability)}
                  </strong>
                </div>
              </div>
            </div>
            <div className="ct-class-slip">
              <span className="ct-slip-kicker" {...ce} data-bind="slipKicker">
                {textVal(d.slipKicker, "DIRECT DISPATCH SLIP")}
              </span>
              <button
                type="button"
                className="pf-copy-btn"
                data-action="copy-email"
                data-copy-email={rawText(d.email)}
                style={{ width: "100%", padding: 12 }}
                {...ce}
                data-bind="copyLabel"
              >
                {textVal(d.copyLabel, "Copy Editorial Address")}
              </button>
              <small {...ce} data-bind="slipNote">
                {textVal(
                  d.slipNote,
                  "Clip or write directly to request a private monograph & fee schedule."
                )}
              </small>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "bento-cta") {
    return (
      <section className="pf-container" id="pf-contact">
        <h2 className="pf-sec-title">
          <span className="tone-muted" {...ce} data-bind="headingFirst">
            {rawText(d.headingFirst)}
          </span>{" "}
          <span className="tone-accent" {...ce} data-bind="headingSecond">
            {rawText(d.headingSecond)}
          </span>
        </h2>
        <div className="ct-bento-grid">
          <div className="ct-bento-card ct-bento-main pf-card-surface">
            <span className="bento-kicker">
              <i className="pf-avail-dot" />
              <span {...ce} data-bind="availability">
                {rawText(d.availability)}
              </span>
            </span>
            <h3 {...ce} data-bind="intro">
              {rawText(d.intro)}
            </h3>
            <div className="ct-bento-actions">
              <button
                type="button"
                className="pf-cta-pill"
                data-action="copy-email"
                data-copy-email={rawText(d.email)}
                {...ce}
                data-bind="copyLabel"
              >
                {textVal(d.copyLabel, `Copy ${rawText(d.email)}`)}
              </button>
            </div>
          </div>
          <div className="ct-bento-card pf-card-surface">
            <span className="bento-kicker" {...ce} data-bind="directLabel">
              {textVal(d.directLabel, "Direct Line")}
            </span>
            <strong className="ct-bento-val" {...ce} data-bind="email">
              {rawText(d.email)}
            </strong>
            <small {...ce} data-bind="phone">
              {rawText(d.phone)}
            </small>
          </div>
          <div className="ct-bento-card pf-card-surface">
            <span className="bento-kicker" {...ce} data-bind="basedLabel">
              {textVal(d.basedLabel, "Based In")}
            </span>
            <strong className="ct-bento-val" {...ce} data-bind="location">
              {rawText(d.location)}
            </strong>
            <small {...ce} data-bind="asyncNote">
              {textVal(d.asyncNote, "Async-friendly worldwide")}
            </small>
          </div>
        </div>
      </section>
    );
  }

  if (variant === "postcard") {
    return (
      <section className="pf-container" id="pf-contact">
        <div className="ct-postcard">
          <form className="ct-post-left" data-action="demo-contact-form">
            <span className="ct-post-kicker" {...ce} data-bind="postKicker">
              {textVal(d.postKicker, "AIR MAIL · WRITE A NOTE")}
            </span>
            <h3 className="ct-post-title" {...ce} data-bind="intro">
              {rawText(d.intro)}
            </h3>
            <input type="text" className="ct-post-input" placeholder="Your name or studio..." />
            <textarea
              className="ct-post-input"
              rows={3}
              placeholder="Write your message on this side..."
            />
            <button type="submit" className="pf-send-btn" {...ce} data-bind="submitLabel">
              {textVal(d.submitLabel, "SEND POSTCARD ✈")}
            </button>
          </form>
          <div className="ct-post-right">
            <div className="ct-stamp-box">
              <span {...ce} data-bind="stampLabel">
                {textVal(d.stampLabel, "POSTAGE")}
              </span>
              <strong {...ce} data-bind="stampYear">
                {textVal(d.stampYear, "2026")}
              </strong>
            </div>
            <div className="ct-address-lines">
              <span className="ct-addr-line">
                <small>TO:</small>{" "}
                <strong {...ce} data-bind="email">
                  {rawText(d.email)}
                </strong>
              </span>
              <span className="ct-addr-line">
                <small>LOC:</small>{" "}
                <span {...ce} data-bind="location">
                  {rawText(d.location)}
                </span>
              </span>
              <span className="ct-addr-line">
                <small>TEL:</small>{" "}
                <span {...ce} data-bind="phone">
                  {rawText(d.phone)}
                </span>
              </span>
              <span className="ct-addr-line">
                <small>STS:</small>{" "}
                <span {...ce} data-bind="availability">
                  {rawText(d.availability)}
                </span>
              </span>
            </div>
            <button
              type="button"
              className="pf-copy-btn"
              data-action="copy-email"
              data-copy-email={rawText(d.email)}
              style={{ alignSelf: "flex-start", marginTop: 12 }}
              {...ce}
              data-bind="copyLabel"
            >
              {textVal(d.copyLabel, "Copy Address")}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pf-container" id="pf-contact">
      <h2 className="pf-sec-title">
        <span className="tone-muted" {...ce} data-bind="headingFirst">
          {rawText(d.headingFirst)}
        </span>{" "}
        <span className="tone-accent" {...ce} data-bind="headingSecond">
          {rawText(d.headingSecond)}
        </span>
      </h2>
      <div className="pf-contact-grid">
        <div>
          <p className="pf-contact-intro" {...ce} data-bind="intro">
            {rawText(d.intro)}
          </p>
          <div className="pf-contact-rows">
            <div className="pf-contact-row">
              <div className="pf-contact-left">
                <span className="pf-contact-icon">✉</span>
                <div>
                  <span className="pf-contact-label" {...ce} data-bind="emailLabel">
                    {textVal(d.emailLabel, "Email")}
                  </span>
                  <span className="pf-contact-val" {...ce} data-bind="email">
                    {rawText(d.email)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="pf-copy-btn"
                data-action="copy-email"
                data-copy-email={rawText(d.email)}
                {...ce}
                data-bind="copyLabel"
              >
                {textVal(d.copyLabel, "Copy")}
              </button>
            </div>
            <div className="pf-contact-row">
              <div className="pf-contact-left">
                <span className="pf-contact-icon">☎</span>
                <div>
                  <span className="pf-contact-label" {...ce} data-bind="phoneLabel">
                    {textVal(d.phoneLabel, "Phone")}
                  </span>
                  <span className="pf-contact-val" {...ce} data-bind="phone">
                    {rawText(d.phone)}
                  </span>
                </div>
              </div>
            </div>
            <div className="pf-contact-row">
              <div className="pf-contact-left">
                <span className="pf-contact-icon">⌖</span>
                <div>
                  <span className="pf-contact-label" {...ce} data-bind="locLabel">
                    {textVal(d.locLabel, "Location")}
                  </span>
                  <span className="pf-contact-val" {...ce} data-bind="location">
                    {rawText(d.location)}
                  </span>
                </div>
              </div>
            </div>
            <div className="pf-contact-row">
              <div className="pf-contact-left">
                <span className="pf-contact-icon">●</span>
                <div>
                  <span className="pf-contact-label" {...ce} data-bind="availLabel">
                    {textVal(d.availLabel, "Availability")}
                  </span>
                  <span className="pf-contact-val">
                    <i className="pf-avail-dot" />
                    <span {...ce} data-bind="availability">
                      {rawText(d.availability)}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        {d.showForm ? (
          <form className="pf-form-card pf-card-surface" data-action="demo-contact-form">
            <h3 {...ce} data-bind="formHeading">
              {textVal(d.formHeading, "SEND A MESSAGE")}
            </h3>
            <div className="pf-form-row2">
              <input type="text" className="pf-form-input" placeholder="Your Name" />
              <input type="email" className="pf-form-input" placeholder="Your Email" />
            </div>
            <textarea
              className="pf-form-input"
              rows={4}
              placeholder="Tell me about your project or opportunity..."
            />
            <button type="submit" className="pf-send-btn" {...ce} data-bind="submitLabel">
              {textVal(d.submitLabel, "SEND MESSAGE")}
            </button>
          </form>
        ) : null}
      </div>
    </section>
  );
});
