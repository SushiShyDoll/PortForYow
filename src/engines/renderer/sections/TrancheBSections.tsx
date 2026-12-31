/* eslint-disable @typescript-eslint/no-explicit-any */
import { memo } from "react";
import { sanitizeDomId, sanitizeHref } from "@/domain/security/sanitizers";
import { ceProps, rawText, SafeImg, textVal } from "../renderHelpers";
import type { SectionRenderProps } from "../types";

export const DeckHeroSection = memo(function DeckHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const cards: any[] = Array.isArray(d.cards) ? d.cards.slice(0, 3) : [];
  const logos: any[] = Array.isArray(d.logos) ? d.logos : [];

  return (
    <section className="pf-deck-hero-outer">
      <div className="pf-deck-rails">
        <div className="pf-deck-hero">
          <div>
            <div className="deck-status-pill">
              <i className="pf-avail-dot" />
              <span {...ce} data-bind="status">
                {rawText(d.status)}
              </span>
            </div>
            <h1 className="deck-headline">
              <span className="dim" {...ce} data-bind="dimLine">
                {rawText(d.dimLine)}
              </span>{" "}
              <span className="strong" {...ce} data-bind="boldLine">
                {rawText(d.boldLine)}
              </span>
            </h1>
            <span className="deck-kicker" {...ce} data-bind="kicker">
              {rawText(d.kicker)}
            </span>
            <p className="deck-intro" {...ce} data-bind="intro">
              {rawText(d.intro)}
            </p>
            <a href="#pf-contact" className="deck-cta-btn">
              <span className="deck-cta-av">
                <SafeImg
                  src={d.portrait}
                  alt={d.initial || "R"}
                  isExport={isExport}
                  fallback={textVal(d.initial, "R")}
                />
              </span>
              <span {...ce} data-bind="ctaText">
                {rawText(d.ctaText)}
              </span>
            </a>
          </div>
          <div className="deck-stack">
            {cards.map((c, i) => (
              <article key={i} className={`deck-card dc-${i}`}>
                <SafeImg src={c.image} alt={c.title} isExport={isExport} />
                <span
                  className="deck-card-tag"
                  {...ce}
                  data-nested="cards"
                  data-idx={String(i)}
                  data-field="tag"
                >
                  {rawText(c.tag)}
                </span>
                <span
                  className="deck-card-title"
                  {...ce}
                  data-nested="cards"
                  data-idx={String(i)}
                  data-field="title"
                >
                  {rawText(c.title)}
                </span>
                <button
                  type="button"
                  className="pf-upload-overlay"
                  data-upload="deck-card"
                  data-idx={String(i)}
                >
                  📷 Photo
                </button>
              </article>
            ))}
          </div>
        </div>
        <div className="deck-trust-bar">
          <span className="deck-trust-label" {...ce} data-bind="trustLabel">
            {rawText(d.trustLabel)}
          </span>
          <div className="deck-trust-logos">
            {logos.map((lg, i) => (
              <span key={i} {...ce} data-list="logos" data-idx={String(i)}>
                {rawText(lg)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

export const DualHeroSection = memo(function DualHeroSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);

  return (
    <section className="pf-dual-hero">
      <div className="dual-half dual-left">
        <span className="dual-tag" {...ce} data-bind="leftTag">
          {rawText(d.leftTag)}
        </span>
        <h1 className="dual-title" {...ce} data-bind="leftTitle">
          {rawText(d.leftTitle)}
        </h1>
        <p className="dual-desc" {...ce} data-bind="leftDesc">
          {rawText(d.leftDesc)}
        </p>
      </div>
      <div className="dual-center-avatar">
        <SafeImg
          src={d.portrait}
          alt="Portrait"
          isExport={isExport}
          fallback={
            <span style={{ fontWeight: 900, fontSize: "2rem", color: "var(--pf-accent)" }}>
              {textVal(d.initial, "A")}
            </span>
          }
        />
      </div>
      <div className="dual-half dual-right">
        <span className="dual-tag" {...ce} data-bind="rightTag">
          {rawText(d.rightTag)}
        </span>
        <h1 className="dual-title" {...ce} data-bind="rightTitle">
          {rawText(d.rightTitle)}
        </h1>
        <p className="dual-desc" {...ce} data-bind="rightDesc">
          {rawText(d.rightDesc)}
        </p>
      </div>
    </section>
  );
});

export const BentoSection = memo(function BentoSection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const stats: any[] = Array.isArray(d.stats) ? d.stats : [];
  const socials: any[] = Array.isArray(d.socials) ? d.socials : [];

  return (
    <section className="pf-container" id={safeSecId}>
      <div className="pf-bento-grid">
        <div className="bento-tile bento-hero-tile pf-card-surface">
          <div>
            <div className="bento-avatar-row">
              <div className="bento-avatar">
                <SafeImg
                  src={d.portrait}
                  alt="Avatar"
                  isExport={isExport}
                  fallback={textVal(d.initial, "A")}
                />
                <button type="button" className="pf-upload-overlay" data-upload="bento-avatar">
                  📷
                </button>
              </div>
              <div>
                <h1 className="bento-name" {...ce} data-bind="name">
                  {rawText(d.name)}
                </h1>
                <p className="bento-role" {...ce} data-bind="role">
                  {rawText(d.role)}
                </p>
              </div>
            </div>
            <p className="bento-bio" {...ce} data-bind="bio">
              {rawText(d.bio)}
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a href="#pf-contact" className="pf-cta-pill" {...ce} data-bind="ctaText">
              {textVal(d.ctaText, "Let's Collaborate →")}
            </a>
          </div>
        </div>

        <div className="bento-tile bento-status-tile pf-card-surface">
          <span className="bento-kicker" {...ce} data-bind="locationKicker">
            {textVal(d.locationKicker, "Currently Based In")}
          </span>
          <div>
            <strong
              style={{ display: "block", fontSize: "1.1rem", marginBottom: 8 }}
              {...ce}
              data-bind="location"
            >
              {rawText(d.location)}
            </strong>
            <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>
              <i className="pf-avail-dot" />
              <span {...ce} data-bind="availability">
                {rawText(d.availability)}
              </span>
            </span>
          </div>
        </div>

        <div className="bento-tile bento-stats-tile pf-card-surface">
          <span className="bento-kicker" {...ce} data-bind="statsKicker">
            {textVal(d.statsKicker, "By The Numbers")}
          </span>
          <div className="bento-stats-row">
            {stats.map((st, i) => (
              <div key={i} className="bento-stat">
                <strong {...ce} data-nested="stats" data-idx={String(i)} data-field="val">
                  {rawText(st.val)}
                </strong>
                <small {...ce} data-nested="stats" data-idx={String(i)} data-field="label">
                  {rawText(st.label)}
                </small>
              </div>
            ))}
          </div>
        </div>

        <div className="bento-tile bento-feature-tile pf-card-surface">
          <div className="bento-feat-banner">
            <SafeImg src={d.featuredImage} alt="Featured work" isExport={isExport} />
            <span {...ce} data-bind="featuredTag">
              {rawText(d.featuredTag)}
            </span>
          </div>
          <div>
            <h3
              style={{ margin: "0 0 6px", fontSize: "1.12rem", fontWeight: 800 }}
              {...ce}
              data-bind="featuredTitle"
            >
              {rawText(d.featuredTitle)}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: "0.84rem",
                color: "var(--pf-muted)",
                lineHeight: 1.55,
              }}
              {...ce}
              data-bind="featuredDesc"
            >
              {rawText(d.featuredDesc)}
            </p>
          </div>
        </div>

        <div className="bento-tile bento-links-tile pf-card-surface">
          <div>
            <span className="bento-kicker" {...ce} data-bind="linksKicker">
              {textVal(d.linksKicker, "Find Me Elsewhere")}
            </span>
            <h3
              style={{
                margin: 0,
                fontFamily: "var(--pf-font-heading)",
                fontSize: "1.35rem",
                lineHeight: 1.15,
              }}
              {...ce}
              data-bind="linksHeading"
            >
              {textVal(d.linksHeading, "Let's build something memorable together.")}
            </h3>
          </div>
          <div className="pf-tech-chips">
            {socials.map((s, i) => (
              <span
                key={i}
                className="pf-tech-chip"
                style={{ padding: "8px 13px", fontSize: "0.78rem" }}
                {...ce}
                data-list="socials"
                data-idx={String(i)}
              >
                {rawText(s)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
});

export const MasonrySection = memo(function MasonrySection({ sec, ctx }: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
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
      <div className="pf-masonry-grid">
        {items.map((m, i) => (
          <article key={i} className="pf-masonry-card pf-card-surface">
            <div className={`masonry-media ratio-${textVal(m.ratio, "square")}`}>
              <SafeImg
                src={m.image}
                alt={m.title}
                isExport={isExport}
                fallback={
                  <span className="pf-proj-placeholder-tag" style={{ marginTop: 0 }}>
                    {rawText(m.title)}
                  </span>
                }
              />
              <button
                type="button"
                className="pf-upload-overlay"
                data-upload="masonry-shot"
                data-idx={String(i)}
              >
                📷 Upload Shot
              </button>
            </div>
            <div className="masonry-meta">
              <div>
                <strong {...ce} data-nested="items" data-idx={String(i)} data-field="title">
                  {rawText(m.title)}
                </strong>
                <small {...ce} data-nested="items" data-idx={String(i)} data-field="category">
                  {rawText(m.category)}
                </small>
              </div>
              <span>↗</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
});

export const BlankNavbarSection = memo(function BlankNavbarSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const navLinks: any[] = Array.isArray(d.navItems) ? d.navItems : [];

  return (
    <header className="pf-blank-nav">
      <div className="pf-blank-nav-inner">
        <strong className="pf-blank-brand" {...ce} data-bind="brand">
          {textVal(d.brand, "Your Brand")}
        </strong>
        <nav className="pf-nav-links">
          {navLinks.map((l, idx) => (
            <a
              key={idx}
              href={sanitizeHref(l.href, "#top")}
              {...ce}
              data-nested="navItems"
              data-idx={String(idx)}
              data-field="label"
            >
              {rawText(l.label)}
            </a>
          ))}
        </nav>
        {d.showCta ? (
          <a className="pf-blank-cta" href="#pf-contact" {...ce} data-bind="ctaText">
            {textVal(d.ctaText, "Get in Touch")}
          </a>
        ) : null}
      </div>
    </header>
  );
});

export const BlankContainerSection = memo(function BlankContainerSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const isExport = Boolean(ctx.isExport);
  const safeSecId = sanitizeDomId(sec.id);
  const heightClass = `bh-${textVal(d.minHeight, "medium")}`;
  const alignClass = `ba-${textVal(d.align, "left")}`;
  const blocks: any[] = Array.isArray(d.blocks) ? d.blocks : [];

  return (
    <section
      className={`pf-container pf-blank-sec ${heightClass} ${alignClass}${d.showBorder ? " has-frame" : ""}`}
      id={safeSecId}
    >
      <div className="pf-blank-box">
        <span className="pf-blank-kicker" {...ce} data-bind="label">
          {textVal(d.label, "BLANK SECTION")}
        </span>
        <h2 className="pf-blank-title" {...ce} data-bind="title">
          {textVal(d.title, "Section Title")}
        </h2>
        <p className="pf-blank-sub" {...ce} data-bind="subtitle">
          {rawText(d.subtitle)}
        </p>
        {blocks.length > 0 ? (
          <div className="pf-blank-blocks">
            {blocks.map((blk, i) => {
              const rmBtn = (
                <button
                  type="button"
                  className="pf-blk-rm"
                  data-action="rm-blank-block"
                  data-idx={String(i)}
                  title="Remove block"
                >
                  ✕
                </button>
              );
              if (blk.kind === "heading") {
                return (
                  <div key={i} className="pf-blk-item">
                    {rmBtn}
                    <h3
                      className="pf-blk-h"
                      {...ce}
                      data-nested="blocks"
                      data-idx={String(i)}
                      data-field="text"
                    >
                      {rawText(blk.text)}
                    </h3>
                  </div>
                );
              }
              if (blk.kind === "button") {
                return (
                  <div key={i} className="pf-blk-item">
                    {rmBtn}
                    <a
                      href="#pf-contact"
                      className="pf-cta-pill"
                      {...ce}
                      data-nested="blocks"
                      data-idx={String(i)}
                      data-field="text"
                    >
                      {rawText(blk.text)}
                    </a>
                  </div>
                );
              }
              if (blk.kind === "photo") {
                return (
                  <div key={i} className="pf-blk-item pf-blk-photo-wrap">
                    {rmBtn}
                    <div className="pf-blk-photo">
                      <SafeImg
                        src={blk.image}
                        alt={blk.caption || "Photo"}
                        isExport={isExport}
                        fallback={<span>Upload photo</span>}
                      />
                      <button
                        type="button"
                        className="pf-upload-overlay"
                        data-upload="blank-block-photo"
                        data-idx={String(i)}
                      >
                        📷 Photo
                      </button>
                    </div>
                  </div>
                );
              }
              if (blk.kind === "card") {
                return (
                  <div key={i} className="pf-blk-item pf-blk-card pf-card-surface">
                    {rmBtn}
                    <strong {...ce} data-nested="blocks" data-idx={String(i)} data-field="title">
                      {rawText(blk.title)}
                    </strong>
                    <p {...ce} data-nested="blocks" data-idx={String(i)} data-field="text">
                      {rawText(blk.text)}
                    </p>
                  </div>
                );
              }
              return (
                <div key={i} className="pf-blk-item">
                  {rmBtn}
                  <p
                    className="pf-blk-p"
                    {...ce}
                    data-nested="blocks"
                    data-idx={String(i)}
                    data-field="text"
                  >
                    {rawText(blk.text)}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}
        <div className="pf-blank-adder">
          <span>Add block:</span>
          <button type="button" data-action="add-blank-block" data-kind="heading">
            + Heading
          </button>
          <button type="button" data-action="add-blank-block" data-kind="text">
            + Text
          </button>
          <button type="button" data-action="add-blank-block" data-kind="photo">
            + Photo
          </button>
          <button type="button" data-action="add-blank-block" data-kind="button">
            + Button
          </button>
          <button type="button" data-action="add-blank-block" data-kind="card">
            + Card
          </button>
        </div>
      </div>
    </section>
  );
});

export const BlankDividerSection = memo(function BlankDividerSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const safeSecId = sanitizeDomId(sec.id);
  const h = Number(d.height) || 48;
  const st = textVal(d.style, "line");

  return (
    <div
      className={`pf-blank-divider style-${st}`}
      style={{ minHeight: h }}
      id={safeSecId}
    >
      {st !== "spacer" ? <span className="pf-div-rule" /> : null}
      {d.label ? (
        <span className="pf-div-label" {...ce} data-bind="label">
          {rawText(d.label)}
        </span>
      ) : null}
      {st !== "spacer" && d.label ? <span className="pf-div-rule" /> : null}
    </div>
  );
});

export const BlankFooterSection = memo(function BlankFooterSection({
  sec,
  ctx,
}: SectionRenderProps) {
  const d: Record<string, any> = sec.data;
  const ce = ceProps(ctx.isEdit);
  const links: any[] = Array.isArray(d.links) ? d.links : [];

  return (
    <footer className="pf-blank-footer" id="pf-contact">
      <div className="pf-blank-footer-inner">
        <div>
          <strong className="pf-bf-brand" {...ce} data-bind="brand">
            {textVal(d.brand, "Your Name")}
          </strong>
          <span className="pf-bf-copy" {...ce} data-bind="copy">
            {textVal(d.copy, "© 2026 All rights reserved.")}
          </span>
        </div>
        <div className="pf-bf-links">
          {links.map((l, idx) => (
            <a
              key={idx}
              href={sanitizeHref(l.href, "#top")}
              {...ce}
              data-nested="links"
              data-idx={String(idx)}
              data-field="label"
            >
              {rawText(l.label)}
            </a>
          ))}
          {d.email ? (
            <button
              type="button"
              className="pf-copy-btn"
              data-action="copy-email"
              data-copy-email={rawText(d.email)}
              {...ce}
              data-bind="email"
            >
              {rawText(d.email)}
            </button>
          ) : null}
        </div>
      </div>
    </footer>
  );
});
