/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  escapeHtml,
  sanitizeCssValue,
  sanitizeDomId,
  sanitizeHref,
  sanitizeImageUrl,
} from "@/domain/security/sanitizers";
import { isHexDark } from "@/features/editor/themeUtils";
import { extractAssetId, resolveAssetUrlSync } from "@/services/assets/assetResolver";
import type { SectionInstance, SidebarData, ThemeConfig } from "@/types/editor";

export { escapeHtml };

function _resolveSafeImgUrl(src: unknown, isExport = false): string {
  const assetId = extractAssetId(src);
  if (isExport) {
    // Exported standalone HTML must never emit unresolved pf-asset:// or expiring SigV4 URLs
    if (assetId || (typeof src === "string" && src.includes("X-Amz-Signature="))) {
      return "";
    }
    return sanitizeImageUrl(src);
  }
  const candidate = assetId ? resolveAssetUrlSync(src) : src;
  return sanitizeImageUrl(candidate);
}

function _renderSafeImg(src: unknown, alt: unknown, fallbackHtml = "", isExport = false): string {
  const assetId = extractAssetId(src);
  const safeSrc = _resolveSafeImgUrl(src, isExport);
  if (!safeSrc) return fallbackHtml;
  const assetAttr = !isExport && assetId ? ` data-asset-id="${escapeHtml(assetId)}"` : "";
  return `<img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(alt)}"${assetAttr} />`;
}

export interface RenderContext {
  sections: SectionInstance[];
  theme: ThemeConfig;
  sidebarData: SidebarData;
  isEdit: boolean;
  isExport?: boolean;
}

export function getNavLinksFromSections(ctx: RenderContext): { id: string; label: string }[] {
  const labelMap: Record<string, string> = {
    bento: "Overview",
    "deck-hero": "Home",
    "os-desktop": "Desktop",
    "broadsheet-hero": "Edition",
    "terminal-hero": "Shell",
    "brutal-hero": "Zine",
    "zen-hero": "Monograph",
    "polaroid-board": "Desk",
    "cyber-hero": "HUD",
    about: "About",
    projects: "Projects",
    services: "Services",
    experience: "Experience",
    masonry: "Gallery",
    "index-table": "Archive",
    skills: "Skills",
    technologies: "Tech",
    certifications: "Certs",
    "faq-split": "FAQ",
    contact: "Contact",
    "statement-footer": "Contact",
  };
  const seen = new Set();
  const out: { id: string; label: string }[] = [];
  ctx.sections.forEach((s: any) => {
    const label = labelMap[s.type];
    if (!label || seen.has(label)) return;
    seen.add(label);
    out.push({
      id: s.type === "contact" || s.type === "statement-footer" ? "pf-contact" : s.id,
      label,
    });
  });
  return out;
}

export function resolveNavOptions(sec: SectionInstance, ctx: RenderContext, targetCount = 4): { label: string; href: string }[] {
  if (Array.isArray(sec.data.navItems) && sec.data.navItems.length > 0) {
    return sec.data.navItems;
  }
  const base = getNavLinksFromSections(ctx)
    .filter((l: any) => l.label !== "Contact")
    .map((l: any) => ({ label: l.label, href: `#${l.id}` }));

  const fallbacks = [
    { label: "Home", href: "#top" },
    { label: "Work", href: "#top" },
    { label: "About", href: "#top" },
    { label: "Services", href: "#top" },
    { label: "Resume", href: "#top" },
  ];
  const used = new Set(base.map((b: any) => b.label.toLowerCase()));
  for (const fb of fallbacks) {
    if (base.length >= targetCount) break;
    if (!used.has(fb.label.toLowerCase())) {
      base.push(fb);
      used.add(fb.label.toLowerCase());
    }
  }
  return base.slice(0, targetCount);
}

export function renderSectionContent(sec: SectionInstance, ctx: RenderContext): string {
  const d: Record<string, any> = sec.data;
  const safeSecId = sanitizeDomId(sec.id);
  const isEdit = ctx.isEdit;
  const isExport = Boolean(ctx.isExport);
  const resolveSafeImgUrl = (src: unknown) => _resolveSafeImgUrl(src, isExport);
  const renderSafeImg = (src: unknown, alt: unknown, fallbackHtml = "") =>
    _renderSafeImg(src, alt, fallbackHtml, isExport);
  const ce = isEdit ? `contenteditable="true" spellcheck="false"` : "";

  switch (sec.type) {
    case "pill-nav": {
      const navLinks = resolveNavOptions(sec, ctx, 4);
      return `
        <div class="pf-pill-nav-wrap">
          <header class="pf-pill-nav">
            <div class="pf-pill-brand">
              <span class="pf-pill-avatar">${renderSafeImg(d.avatar, "Avatar", escapeHtml(d.initial || "R"))}</span>
              <span ${ce} data-bind="brand">${escapeHtml(d.brand || "studio")}</span>
            </div>
            <nav class="pf-nav-links">
              ${navLinks.map((l: any, idx: number) => `<a href="${escapeHtml(sanitizeHref(l.href, "#top"))}" data-nav-idx="${idx}">${escapeHtml(l.label)}</a>`).join("")}
            </nav>
            <a class="pf-pill-contact" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Contact")}</a>
          </header>
        </div>
      `;
    }

    case "deck-hero":
      return `
        <section class="pf-deck-hero-outer">
          <div class="pf-deck-rails">
            <div class="pf-deck-hero">
              <div>
                <div class="deck-status-pill">
                  <i class="pf-avail-dot"></i>
                  <span ${ce} data-bind="status">${escapeHtml(d.status)}</span>
                </div>
                <h1 class="deck-headline">
                  <span class="dim" ${ce} data-bind="dimLine">${escapeHtml(d.dimLine)}</span>
                  <span class="strong" ${ce} data-bind="boldLine">${escapeHtml(d.boldLine)}</span>
                </h1>
                <span class="deck-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
                <p class="deck-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                <a href="#pf-contact" class="deck-cta-btn">
                  <span class="deck-cta-av">${renderSafeImg(d.portrait, d.initial || "R", escapeHtml(d.initial || "R"))}</span>
                  <span ${ce} data-bind="ctaText">${escapeHtml(d.ctaText)}</span>
                </a>
              </div>
              <div class="deck-stack">
                ${(d.cards || [])
                  .slice(0, 3)
                  .map((c: any, i: number) => `
                  <article class="deck-card dc-${i}">
                    ${renderSafeImg(c.image, c.title)}
                    <span class="deck-card-tag" ${ce} data-nested="cards" data-idx="${i}" data-field="tag">${escapeHtml(c.tag)}</span>
                    <span class="deck-card-title" ${ce} data-nested="cards" data-idx="${i}" data-field="title">${escapeHtml(c.title)}</span>
                    <button type="button" class="pf-upload-overlay" data-upload="deck-card" data-idx="${i}">📷 Photo</button>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </div>
            <div class="deck-trust-bar">
              <span class="deck-trust-label" ${ce} data-bind="trustLabel">${escapeHtml(d.trustLabel)}</span>
              <div class="deck-trust-logos">
                ${(d.logos || []).map((lg: any, i: number) => `<span ${ce} data-list="logos" data-idx="${i}">${escapeHtml(lg)}</span>`).join("")}
              </div>
            </div>
          </div>
        </section>
      `;

    case "services":
      return `
        <section class="pf-container" id="${safeSecId}">
          <div class="pf-services-grid">
            <div>
              <h2 class="pf-sec-title" style="margin-bottom:14px">
                <span class="tone-muted" ${ce} data-bind="headingDim">${escapeHtml(d.headingDim)}</span><br />
                <span class="tone-accent" ${ce} data-bind="headingBold">${escapeHtml(d.headingBold)}</span>
              </h2>
              <div class="srv-toolbox">
                <span class="srv-toolbox-label" ${ce} data-bind="toolboxLabel">${escapeHtml(d.toolboxLabel)}</span>
                <div class="srv-tools-row">
                  ${(d.tools || []).map((t: any, i: number) => `<span class="srv-tool-tile" ${ce} data-list="tools" data-idx="${i}">${escapeHtml(t)}</span>`).join("")}
                </div>
              </div>
            </div>
            <div class="srv-list">
              ${(d.items || [])
                .map((it: any, i: number) => `
                <div class="srv-row">
                  <span class="srv-badge">${escapeHtml(it.icon || "✦")}</span>
                  <div>
                    <strong ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(it.title)}</strong>
                    <small ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(it.desc)}</small>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        </section>
      `;

    case "faq-split":
      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingDim">${escapeHtml(d.headingDim)}</span>
            <span class="tone-accent" ${ce} data-bind="headingBold">${escapeHtml(d.headingBold)}</span>
          </h2>
          <div class="pf-faq-grid">
            <div class="faq-list">
              ${(d.items || [])
                .map((it: any, i: number) => {
                  const isOpen = d.openIdx === i;
                  return `
                  <article class="faq-item pf-card-surface">
                    <button type="button" class="faq-q-btn" data-action="toggle-faq" data-idx="${i}">
                      <span><span class="faq-num">0${i + 1}</span><span ${ce} data-nested="items" data-idx="${i}" data-field="q">${escapeHtml(it.q)}</span></span>
                      <span data-faq-icon>${isOpen ? "−" : "+"}</span>
                    </button>
                    ${
                      isOpen || ctx.isExport
                        ? `<p class="faq-answer"${isOpen ? "" : " hidden"} ${ce} data-nested="items" data-idx="${i}" data-field="a">${escapeHtml(it.a)}</p>`
                        : ""
                    }
                  </article>`;
                })
                .join("")}
            </div>
            <aside class="faq-cta-card pf-card-surface">
              <span class="pf-pill-avatar" style="width:44px;height:44px;font-size:1rem">${escapeHtml(d.ctaInitial || "R")}</span>
              <h3 ${ce} data-bind="ctaTitle">${escapeHtml(d.ctaTitle)}</h3>
              <p ${ce} data-bind="ctaBody">${escapeHtml(d.ctaBody)}</p>
              <a href="#pf-contact" class="pf-cta-pill" ${ce} data-bind="ctaBtn">${escapeHtml(d.ctaBtn)}</a>
            </aside>
          </div>
        </section>
      `;

    case "statement-footer":
      return `
        <footer class="pf-statement-footer" id="pf-contact">
          <div class="sf-inner">
            <h2 class="sf-headline">
              <span ${ce} data-bind="leadText">${escapeHtml(d.leadText)}</span>
              <em style="font-style:normal;color:#FFFFFF" ${ce} data-bind="highlightText">${escapeHtml(d.highlightText)}</em>
              <span ${ce} data-bind="endText">${escapeHtml(d.endText)}</span>
            </h2>
            <div class="sf-meta-bar">
              <div>
                <span style="display:block;font-size:0.7rem;color:#888;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px" ${ce} data-bind="emailLabel">${escapeHtml(d.emailLabel || "Email")}</span>
                <span class="sf-email" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
              </div>
              <div style="font-size:0.82rem;color:#999" ${ce} data-bind="location">${escapeHtml(d.location)}</div>
              <div class="pf-socials-row">
                ${(d.socials || ["IG", "YT", "X", "IN"]).map((s: any, i: number) => `<span class="pf-social-circle" style="background:#181818;color:#fff;border-color:rgba(255,255,255,.2)" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`).join("")}
              </div>
            </div>
            <div class="sf-wordmark" ${ce} data-bind="wordmark">${escapeHtml(d.wordmark)}</div>
          </div>
        </footer>
      `;

    case "terminal-hero": {
      const cmds = d.commands || [];
      const activeIdx = Math.max(0, Math.min(Number(d.activeCmd) || 0, Math.max(0, cmds.length - 1)));
      const activeCmd = cmds[activeIdx] || { cmd: "whoami", label: "$ whoami", output: [] };
      return `
        <section class="pf-terminal-section" id="${safeSecId}">
          <div class="term-grid">
            <div class="term-shell-win">
              <div class="term-topbar">
                <span class="term-dots"><i></i><i></i><i></i></span>
                <span class="term-host" ${ce} data-bind="host">${escapeHtml(d.host)}</span>
                <span class="term-uptime" ${ce} data-bind="uptime">${escapeHtml(d.uptime)}</span>
              </div>
              <div class="term-tabs" role="tablist">
                ${cmds
                  .map((c: any, i: number) => `
                  <button type="button" class="term-tab ${i === activeIdx ? "active" : ""}" data-action="switch-terminal-cmd" ${ce} data-nested="commands" data-idx="${i}" data-field="label">
                    ${escapeHtml(c.label || `$ ${c.cmd}`)}
                  </button>
                `
                  )
                  .join("")}
              </div>
              ${
                ctx.isExport
                  ? cmds
                      .map(
                        (c: any, ci: number) => `
              <div class="term-body" data-term-panel="${ci}"${ci === activeIdx ? "" : " hidden"}>
                <div class="term-prompt-line">
                  <span class="term-prompt-host">${escapeHtml(d.host)}:~$</span>
                  <span class="term-prompt-cmd">${escapeHtml(c.cmd)}</span>
                  <span class="term-cursor"></span>
                </div>
                <div class="term-output">
                  ${(c.output || [])
                    .map((line: any) => `<div class="term-line">${escapeHtml(line)}</div>`)
                    .join("")}
                </div>
              </div>`
                      )
                      .join("")
                  : `
              <div class="term-body">
                <div class="term-prompt-line">
                  <span class="term-prompt-host">${escapeHtml(d.host)}:~$</span>
                  <span class="term-prompt-cmd" ${ce} data-nested="commands" data-idx="${activeIdx}" data-field="cmd">${escapeHtml(activeCmd.cmd)}</span>
                  <span class="term-cursor"></span>
                </div>
                <div class="term-output">
                  ${(activeCmd.output || [])
                    .map((line: any, li: number) => `<div class="term-line" ${ce} data-nested-list="commands" data-idx="${activeIdx}" data-field="output" data-sub-idx="${li}">${escapeHtml(line)}</div>`)
                    .join("")}
                </div>
              </div>`
              }
            </div>
            <aside class="term-portrait-card">
              <div class="term-avatar-frame">
                ${
                  renderSafeImg(
                    d.portrait,
                    d.name,
                    `<span class="term-avatar-init">${escapeHtml((d.name || "D").charAt(0))}</span>`
                  )
                }
                <button type="button" class="pf-upload-overlay" data-upload="terminal-portrait">📷 Photo</button>
              </div>
              <span class="term-id-tag" ${ce} data-bind="uidTag">${escapeHtml(d.uidTag || "UID // 1000")}</span>
              <h1 class="term-name" ${ce} data-bind="name">${escapeHtml(d.name)}</h1>
              <p class="term-role" ${ce} data-bind="role">${escapeHtml(d.role)}</p>
              <div class="term-meta-rows">
                <div><span ${ce} data-bind="locLabel">${escapeHtml(d.locLabel || "LOC")}</span><strong ${ce} data-bind="location">${escapeHtml(d.location)}</strong></div>
                <div><span ${ce} data-bind="stsLabel">${escapeHtml(d.stsLabel || "STS")}</span><strong ${ce} data-bind="availability">${escapeHtml(d.availability)}</strong></div>
              </div>
            </aside>
          </div>
        </section>
      `;
    }

    case "brutal-hero":
      return `
        <section class="pf-brutal-section" id="${safeSecId}">
          <div class="brutal-ticker">
            ${(d.stickers || [])
              .map((st: any, i: number) => `<span class="brutal-sticker" ${ce} data-list="stickers" data-idx="${i}">${escapeHtml(st)}</span>`)
              .join("")}
          </div>
          <div class="brutal-top-grid">
            <div class="brutal-poster-head">
              <span class="brutal-badge-row">
                <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                <span ${ce} data-bind="role">${escapeHtml(d.role)}</span>
              </span>
              <h1 class="brutal-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
              <p class="brutal-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
              <a href="#pf-contact" class="brutal-cta-btn" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "START A PROJECT →")}</a>
            </div>
            <div class="brutal-portrait-card">
              <div class="brutal-photo-wrap">
                ${
                  renderSafeImg(
                    d.portrait,
                    d.name,
                    `<span class="brutal-photo-init">${escapeHtml((d.name || "M").charAt(0))}</span>`
                  )
                }
                <button type="button" class="pf-upload-overlay" data-upload="brutal-portrait">📷 Photo</button>
              </div>
              <div class="brutal-photo-foot">
                <span ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                <span ${ce} data-bind="issueLabel">${escapeHtml(d.issueLabel || "ISSUE 2026")}</span>
              </div>
            </div>
          </div>
          <div class="brutal-cards-row">
            ${(d.cards || [])
              .map((c: any, i: number) => `
              <article class="brutal-zine-card bz-${i}">
                <div class="bz-top">
                  <span class="bz-num" ${ce} data-nested="cards" data-idx="${i}" data-field="num">${escapeHtml(c.num)}</span>
                  <span class="bz-tag" ${ce} data-nested="cards" data-idx="${i}" data-field="tag">${escapeHtml(c.tag)}</span>
                </div>
                <h3 ${ce} data-nested="cards" data-idx="${i}" data-field="title">${escapeHtml(c.title)}</h3>
                <p ${ce} data-nested="cards" data-idx="${i}" data-field="desc">${escapeHtml(c.desc)}</p>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;

    case "zen-hero":
      return `
        <section class="pf-zen-section" id="${safeSecId}">
          <div class="zen-layout">
            <div class="zen-marginalia" aria-hidden="true">
              <span class="zen-vertical-text" ${ce} data-bind="vertical">${escapeHtml(d.vertical)}</span>
              <span class="zen-hanko" ${ce} data-bind="stamp">${escapeHtml(d.stamp)}</span>
            </div>
            <div class="zen-main">
              <div class="zen-top-split">
                <div class="zen-hero-lead">
                  <span class="zen-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
                  <h1 class="zen-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
                  <p class="zen-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                  <div class="zen-author-line">
                    <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                    <a href="#pf-contact" class="zen-link" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Correspondence →")}</a>
                  </div>
                </div>
                <div class="zen-portrait-frame">
                  ${
                    renderSafeImg(
                      d.portrait,
                      d.name,
                      `<div class="pf-photo-placeholder"><span class="big-init">${escapeHtml((d.name || "H").charAt(0))}</span><span>Portrait</span></div>`
                    )
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="zen-portrait">📷 Photo</button>
                </div>
              </div>
              <div class="zen-studies-grid">
                ${(d.studies || [])
                  .map((st: any, i: number) => `
                  <article class="zen-study-card">
                    <div class="zen-study-img">
                      ${renderSafeImg(st.image, st.title, `<span class="zen-study-num">${escapeHtml(st.num)}</span>`)}
                      <button type="button" class="pf-upload-overlay" data-upload="zen-study" data-idx="${i}">📷 Photo</button>
                    </div>
                    <div class="zen-study-meta">
                      <span class="zen-roman" ${ce} data-nested="studies" data-idx="${i}" data-field="num">${escapeHtml(st.num)}</span>
                      <div>
                        <strong ${ce} data-nested="studies" data-idx="${i}" data-field="title">${escapeHtml(st.title)}</strong>
                        <small ${ce} data-nested="studies" data-idx="${i}" data-field="meta">${escapeHtml(st.meta)}</small>
                      </div>
                    </div>
                  </article>
                `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </section>
      `;

    case "polaroid-board":
      return `
        <section class="pf-polaroid-section" id="${safeSecId}">
          <div class="pol-desk-header">
            <div class="pol-desk-note">
              <span class="pol-kicker" ${ce} data-bind="kicker">${escapeHtml(d.kicker)}</span>
              <h1 class="pol-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
              <p class="pol-note-copy" ${ce} data-bind="note">${escapeHtml(d.note)}</p>
            </div>
            <div class="pol-author-card">
              <div class="pol-tape"></div>
              <div class="pol-author-photo">
                ${
                  renderSafeImg(
                    d.portrait,
                    d.name,
                    `<span class="pol-init">${escapeHtml((d.name || "C").charAt(0))}</span>`
                  )
                }
                <button type="button" class="pf-upload-overlay" data-upload="polaroid-portrait">📷 Photo</button>
              </div>
              <span class="pol-handwriting" ${ce} data-bind="name">${escapeHtml(d.name)}</span>
            </div>
          </div>
          <div class="pol-prints-grid">
            ${(d.polaroids || [])
              .map((p: any, i: number) => `
              <figure class="pol-print-card" style="--pol-tilt:${escapeHtml(sanitizeCssValue(p.tilt, "0deg"))}">
                <span class="pol-tape"></span>
                <div class="pol-print-img">
                  ${
                    renderSafeImg(
                      p.image,
                      p.caption,
                      `<span class="pol-placeholder">${escapeHtml(p.tag || "FILM")}</span>`
                    )
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="polaroid-shot" data-idx="${i}">📷 Photo</button>
                </div>
                <figcaption class="pol-print-cap">
                  <span class="pol-handwriting" ${ce} data-nested="polaroids" data-idx="${i}" data-field="caption">${escapeHtml(p.caption)}</span>
                  <small ${ce} data-nested="polaroids" data-idx="${i}" data-field="tag">${escapeHtml(p.tag)}</small>
                </figcaption>
              </figure>
            `
              )
              .join("")}
          </div>
        </section>
      `;

    case "cyber-hero":
      return `
        <section class="pf-cyber-section" id="${safeSecId}">
          <div class="cyber-hud-bar">
            <span ${ce} data-bind="coords">${escapeHtml(d.coords)}</span>
            <span class="cyber-live-badge"><i class="pf-avail-dot"></i><span ${ce} data-bind="status">${escapeHtml(d.status)}</span></span>
            <span ${ce} data-bind="build">${escapeHtml(d.build)}</span>
          </div>
          <div class="cyber-main-grid">
            <div class="cyber-copy-col">
              <span class="cyber-role-tag" ${ce} data-bind="role">${escapeHtml(d.role)}</span>
              <h1 class="cyber-headline" ${ce} data-bind="headline">${escapeHtml(d.headline)}</h1>
              <p class="cyber-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
              <div class="cyber-metrics-grid">
                ${(d.metrics || [])
                  .map((m: any, i: number) => `
                  <div class="cyber-metric-card">
                    <span class="cm-code" ${ce} data-nested="metrics" data-idx="${i}" data-field="code">${escapeHtml(m.code)}</span>
                    <strong class="cm-val" ${ce} data-nested="metrics" data-idx="${i}" data-field="val">${escapeHtml(m.val)}</strong>
                    <small class="cm-label" ${ce} data-nested="metrics" data-idx="${i}" data-field="label">${escapeHtml(m.label)}</small>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
            <aside class="cyber-dossier-card">
              <div class="cyber-dossier-top">
                <span ${ce} data-bind="dossierLabel">${escapeHtml(d.dossierLabel || "OPERATOR // PROFILE")}</span>
                <span ${ce} data-bind="dossierId">${escapeHtml(d.dossierId || "ID:042")}</span>
              </div>
              <div class="cyber-portrait-box">
                ${
                  renderSafeImg(
                    d.portrait,
                    d.name,
                    `<span class="cyber-init">${escapeHtml((d.name || "T").charAt(0))}</span>`
                  )
                }
                <button type="button" class="pf-upload-overlay" data-upload="cyber-portrait">📷 Photo</button>
              </div>
              <div class="cyber-dossier-foot">
                <strong ${ce} data-bind="name">${escapeHtml(d.name)}</strong>
                <a href="#pf-contact" class="cyber-uplink-btn" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "OPEN UPLINK ↗")}</a>
              </div>
            </aside>
          </div>
        </section>
      `;

    case "os-desktop":
      return `
        <section class="pf-os-section" id="${safeSecId}">
          <div class="os-menubar">
            <div class="os-menu-items">
              <span>❖</span>
              <span ${ce} data-bind="osName">${escapeHtml(d.osName)}</span>
              <span ${ce} data-bind="menu1">${escapeHtml(d.menu1 || "File")}</span><span ${ce} data-bind="menu2">${escapeHtml(d.menu2 || "Work")}</span><span ${ce} data-bind="menu3">${escapeHtml(d.menu3 || "Contact")}</span>
            </div>
            <span ${ce} data-bind="clock">${escapeHtml(d.clock)}</span>
          </div>
          <div class="os-desktop-grid">
            <article class="os-window">
              <div class="os-win-bar">
                <span class="os-dots"><i></i><i></i><i></i></span>
                <span ${ce} data-bind="win1Title">${escapeHtml(d.win1Title || "README.txt")}</span>
                <span>—</span>
              </div>
              <div class="os-win-body">
                <div class="os-readme-head">
                  ${
                    resolveSafeImgUrl(d.portrait)
                      ? `<div class="os-avatar-chip">${renderSafeImg(d.portrait, d.readmeTitle)}<button type="button" class="pf-upload-overlay" data-upload="os-portrait">📷</button></div>`
                      : ""
                  }
                  <h2 ${ce} data-bind="readmeTitle">${escapeHtml(d.readmeTitle)}</h2>
                </div>
                <p ${ce} data-bind="readmeBody">${escapeHtml(d.readmeBody)}</p>
                <span class="pf-tech-chip" ${ce} data-bind="readmeTag">${escapeHtml(d.readmeTag)}</span>
              </div>
            </article>

            <article class="os-window">
              <div class="os-win-bar">
                <span class="os-dots"><i></i><i></i><i></i></span>
                <span ${ce} data-bind="win2Title">${escapeHtml(d.win2Title || "SELECTED_WORK/")}</span>
                <span>${(d.folders || []).length} items</span>
              </div>
              <div class="os-win-body">
                <div class="os-folder-list">
                  ${(d.folders || [])
                    .map((f: any, i: number) => `
                    <div class="os-file-item">
                      <strong ${ce} data-nested="folders" data-idx="${i}" data-field="name">${escapeHtml(f.name)}</strong>
                      <small ${ce} data-nested="folders" data-idx="${i}" data-field="meta">${escapeHtml(f.meta)}</small>
                    </div>
                  `
                    )
                    .join("")}
                </div>
              </div>
            </article>

            <article class="os-window">
              <div class="os-win-bar">
                <span class="os-dots"><i></i><i></i><i></i></span>
                <span ${ce} data-bind="win3Title">${escapeHtml(d.win3Title || "TOOLKIT.cfg")}</span>
                <span ${ce} data-bind="win3Status">${escapeHtml(d.win3Status || "OK")}</span>
              </div>
              <div class="os-win-body">
                <div class="pf-tech-chips">
                  ${(d.toolkit || []).map((t: any, i: number) => `<span class="pf-tech-chip" ${ce} data-list="toolkit" data-idx="${i}">${escapeHtml(t)}</span>`).join("")}
                </div>
              </div>
            </article>

            <article class="os-window">
              <div class="os-win-bar">
                <span class="os-dots"><i></i><i></i><i></i></span>
                <span ${ce} data-bind="win4Title">${escapeHtml(d.win4Title || "CONTACT.app")}</span>
                <span>↗</span>
              </div>
              <div class="os-win-body">
                <p style="margin-bottom:10px" ${ce} data-bind="contactLabel">${escapeHtml(d.contactLabel || "Direct dispatch:")}</p>
                <strong style="font-family:var(--font-mono);font-size:0.9rem" ${ce} data-bind="contactEmail">${escapeHtml(d.contactEmail)}</strong>
              </div>
            </article>
          </div>
        </section>
      `;

    case "broadsheet-hero":
      return `
        <section class="pf-broadsheet" id="${safeSecId}">
          <div class="bs-top-meta">
            <span ${ce} data-bind="vol">${escapeHtml(d.vol)}</span>
            <span ${ce} data-bind="edition">${escapeHtml(d.edition)}</span>
            <span ${ce} data-bind="location">${escapeHtml(d.location)}</span>
          </div>
          <div class="bs-masthead">
            <h1 ${ce} data-bind="masthead">${escapeHtml(d.masthead)}</h1>
            <p ${ce} data-bind="tagline">${escapeHtml(d.tagline)}</p>
          </div>
          <div class="bs-columns">
            <article class="bs-col">
              ${
                resolveSafeImgUrl(d.portrait)
                  ? `<figure class="bs-portrait-plate">${renderSafeImg(d.portrait, d.masthead)}<button type="button" class="pf-upload-overlay" data-upload="broadsheet-portrait">📷 Photo</button></figure>`
                  : ""
              }
              <h3 ${ce} data-bind="leadHead">${escapeHtml(d.leadHead)}</h3>
              <p ${ce} data-bind="leadBody">${escapeHtml(d.leadBody)}</p>
            </article>
            <article class="bs-col">
              <h3 ${ce} data-bind="col2Head">${escapeHtml(d.col2Head)}</h3>
              <p ${ce} data-bind="col2Body">${escapeHtml(d.col2Body)}</p>
            </article>
            <article class="bs-col">
              <h3 ${ce} data-bind="col3Head">${escapeHtml(d.col3Head)}</h3>
              <p ${ce} data-bind="col3Body">${escapeHtml(d.col3Body)}</p>
            </article>
          </div>
        </section>
      `;

    case "blank-navbar": {
      const navLinks = Array.isArray(d.navItems) ? d.navItems : [];
      return `
        <header class="pf-blank-nav">
          <div class="pf-blank-nav-inner">
            <strong class="pf-blank-brand" ${ce} data-bind="brand">${escapeHtml(d.brand || "Your Brand")}</strong>
            <nav class="pf-nav-links">
              ${navLinks.map((l: any, idx: number) => `<a href="${escapeHtml(sanitizeHref(l.href, "#top"))}" ${ce} data-nested="navItems" data-idx="${idx}" data-field="label">${escapeHtml(l.label)}</a>`).join("")}
            </nav>
            ${d.showCta ? `<a class="pf-blank-cta" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Get in Touch")}</a>` : ""}
          </div>
        </header>
      `;
    }

    case "blank-hero":
    case "blank-full":
    case "blank-half":
    case "blank-third": {
      const heightClass = `bh-${escapeHtml(d.minHeight || "medium")}`;
      const alignClass = `ba-${escapeHtml(d.align || "left")}`;
      const blocks = Array.isArray(d.blocks) ? d.blocks : [];
      return `
        <section class="pf-container pf-blank-sec ${heightClass} ${alignClass} ${d.showBorder ? "has-frame" : ""}" id="${safeSecId}">
          <div class="pf-blank-box">
            <span class="pf-blank-kicker" ${ce} data-bind="label">${escapeHtml(d.label || "BLANK SECTION")}</span>
            <h2 class="pf-blank-title" ${ce} data-bind="title">${escapeHtml(d.title || "Section Title")}</h2>
            <p class="pf-blank-sub" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle || "")}</p>
            ${
              blocks.length
                ? `<div class="pf-blank-blocks">
                    ${blocks
                      .map((blk: any, i: number) => {
                        const rmBtn = `<button type="button" class="pf-blk-rm" data-action="rm-blank-block" data-idx="${i}" title="Remove block">✕</button>`;
                        if (blk.kind === "heading") {
                          return `<div class="pf-blk-item">${rmBtn}<h3 class="pf-blk-h" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</h3></div>`;
                        }
                        if (blk.kind === "button") {
                          return `<div class="pf-blk-item">${rmBtn}<a href="#pf-contact" class="pf-cta-pill" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</a></div>`;
                        }
                        if (blk.kind === "photo") {
                          return `<div class="pf-blk-item pf-blk-photo-wrap">${rmBtn}<div class="pf-blk-photo">${renderSafeImg(blk.image, blk.caption || "Photo", `<span>Upload photo</span>`)}<button type="button" class="pf-upload-overlay" data-upload="blank-block-photo" data-idx="${i}">📷 Photo</button></div></div>`;
                        }
                        if (blk.kind === "card") {
                          return `<div class="pf-blk-item pf-blk-card pf-card-surface">${rmBtn}<strong ${ce} data-nested="blocks" data-idx="${i}" data-field="title">${escapeHtml(blk.title)}</strong><p ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</p></div>`;
                        }
                        return `<div class="pf-blk-item">${rmBtn}<p class="pf-blk-p" ${ce} data-nested="blocks" data-idx="${i}" data-field="text">${escapeHtml(blk.text)}</p></div>`;
                      })
                      .join("")}
                  </div>`
                : ""
            }
            <div class="pf-blank-adder">
              <span>Add block:</span>
              <button type="button" data-action="add-blank-block" data-kind="heading">+ Heading</button>
              <button type="button" data-action="add-blank-block" data-kind="text">+ Text</button>
              <button type="button" data-action="add-blank-block" data-kind="photo">+ Photo</button>
              <button type="button" data-action="add-blank-block" data-kind="button">+ Button</button>
              <button type="button" data-action="add-blank-block" data-kind="card">+ Card</button>
            </div>
          </div>
        </section>
      `;
    }

    case "blank-divider": {
      const h = Number(d.height) || 48;
      const st = d.style || "line";
      return `
        <div class="pf-blank-divider style-${escapeHtml(st)}" style="min-height:${h}px" id="${safeSecId}">
          ${st !== "spacer" ? `<span class="pf-div-rule"></span>` : ""}
          ${d.label ? `<span class="pf-div-label" ${ce} data-bind="label">${escapeHtml(d.label)}</span>` : ""}
          ${st !== "spacer" && d.label ? `<span class="pf-div-rule"></span>` : ""}
        </div>
      `;
    }

    case "blank-footer": {
      const links = Array.isArray(d.links) ? d.links : [];
      return `
        <footer class="pf-blank-footer" id="pf-contact">
          <div class="pf-blank-footer-inner">
            <div>
              <strong class="pf-bf-brand" ${ce} data-bind="brand">${escapeHtml(d.brand || "Your Name")}</strong>
              <span class="pf-bf-copy" ${ce} data-bind="copy">${escapeHtml(d.copy || "© 2026 All rights reserved.")}</span>
            </div>
            <div class="pf-bf-links">
              ${links.map((l: any, idx: number) => `<a href="${escapeHtml(sanitizeHref(l.href, "#top"))}" ${ce} data-nested="links" data-idx="${idx}" data-field="label">${escapeHtml(l.label)}</a>`).join("")}
              ${d.email ? `<button type="button" class="pf-copy-btn" data-action="copy-email" data-copy-email="${escapeHtml(d.email)}" ${ce} data-bind="email">${escapeHtml(d.email)}</button>` : ""}
            </div>
          </div>
        </footer>
      `;
    }

    case "navbar": {
      const navLinks = resolveNavOptions(sec, ctx, 4);
      const isDark = isHexDark(ctx.theme.bg);
      return `
        <header class="pf-navbar">
          <div class="pf-nav-inner">
            <div class="pf-monogram" ${ce} data-bind="monogram">${escapeHtml(d.monogram || "A")}</div>
            <nav class="pf-nav-links">
              ${navLinks.map((l: any, idx: number) => `<a href="${escapeHtml(sanitizeHref(l.href, "#top"))}" data-nav-idx="${idx}">${escapeHtml(l.label)}</a>`).join("")}
            </nav>
            <div class="pf-nav-actions">
              ${
                d.showThemeToggle
                  ? `<button type="button" class="pf-theme-toggle" data-action="toggle-pf-theme" title="Toggle Dark / Light Mode">${isDark ? "☀" : "☾"}</button>`
                  : ""
              }
              <a class="pf-cta-pill" href="#pf-contact" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "CONTACT")}</a>
            </div>
          </div>
        </header>
      `;
    }

    case "hero": {
      const init = (d.firstName || "A").charAt(0).toUpperCase();
      const portraitHtml = `
        <div class="pf-portrait-box">
          ${
            renderSafeImg(
              d.portrait,
              `${String(d.firstName ?? "")} portrait`,
              `<div class="pf-photo-placeholder"><span class="big-init">${escapeHtml(init)}</span><span>Upload portrait</span></div>`
            )
          }
          <button type="button" class="pf-upload-overlay" data-upload="hero-portrait">📷 Upload Photo</button>
        </div>
      `;
      const typewriterHtml = `
        <div class="pf-typewriter-pill">
          <span class="tw-prefix" ${ce} data-bind="twPrefix">${escapeHtml(d.twPrefix || "A")}</span>
          <span class="tw-word" data-tw-words="${escapeHtml((d.identities || ["Creator"]).join("|"))}">${escapeHtml((d.identities && d.identities[0]) || "Creator")}</span>
          <span class="tw-cursor"></span>
        </div>
      `;
      const socialsHtml = d.showSocials
        ? `<div class="pf-find-divider" ${ce} data-bind="socialsLabel">${escapeHtml(d.socialsLabel || "FIND ME ON")}</div>
           <div class="pf-socials-row">${(d.socials || ["FB", "IN", "IG", "GH"]).map((s: any, i: number) => `<span class="pf-social-circle" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`).join("")}</div>`
        : "";

      if (d.layout === "split") {
        return `
          <section class="pf-container pf-hero">
            <div class="pf-hero-split">
              <div>
                <p class="pf-hero-eyebrow"><span ${ce} data-bind="eyebrowPrefix">${escapeHtml(d.eyebrowPrefix)}</span> <strong ${ce} data-bind="eyebrowBold">${escapeHtml(d.eyebrowBold)}</strong></p>
                <h1 class="pf-hero-name">
                  <span class="first-name" ${ce} data-bind="firstName">${escapeHtml(d.firstName)}</span>
                  <span class="last-name" ${ce} data-bind="lastName">${escapeHtml(d.lastName)}</span>
                </h1>
                <p class="pf-hero-role" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle)}</p>
                ${typewriterHtml}
                ${d.showQuote ? `<p class="pf-hero-quote" style="margin-inline:0" ${ce} data-bind="quote">${escapeHtml(d.quote)}</p>` : ""}
                ${socialsHtml}
              </div>
              <div style="display:flex;justify-content:center">${portraitHtml}</div>
            </div>
          </section>
        `;
      }

      return `
        <section class="pf-container pf-hero">
          <p class="pf-hero-eyebrow"><span ${ce} data-bind="eyebrowPrefix">${escapeHtml(d.eyebrowPrefix)}</span> <strong ${ce} data-bind="eyebrowBold">${escapeHtml(d.eyebrowBold)}</strong></p>
          <h1 class="pf-hero-name">
            <span class="first-name" ${ce} data-bind="firstName">${escapeHtml(d.firstName)}</span>
            <span class="last-name" ${ce} data-bind="lastName">${escapeHtml(d.lastName)}</span>
          </h1>
          <p class="pf-hero-role" ${ce} data-bind="subtitle">${escapeHtml(d.subtitle)}</p>
          <div class="pf-hero-centered-body">
            ${portraitHtml}
            ${typewriterHtml}
            ${d.showQuote ? `<p class="pf-hero-quote" ${ce} data-bind="quote">${escapeHtml(d.quote)}</p>` : ""}
            ${socialsHtml}
          </div>
        </section>
      `;
    }

    case "dual-hero":
      return `
        <section class="pf-dual-hero">
          <div class="dual-half dual-left">
            <span class="dual-tag" ${ce} data-bind="leftTag">${escapeHtml(d.leftTag)}</span>
            <h1 class="dual-title" ${ce} data-bind="leftTitle">${escapeHtml(d.leftTitle)}</h1>
            <p class="dual-desc" ${ce} data-bind="leftDesc">${escapeHtml(d.leftDesc)}</p>
          </div>
          <div class="dual-center-avatar">
            ${
              renderSafeImg(
                d.portrait,
                "Portrait",
                `<span style="font-weight:900;font-size:2rem;color:var(--pf-accent)">${escapeHtml(d.initial || "A")}</span>`
              )
            }
          </div>
          <div class="dual-half dual-right">
            <span class="dual-tag" ${ce} data-bind="rightTag">${escapeHtml(d.rightTag)}</span>
            <h1 class="dual-title" ${ce} data-bind="rightTitle">${escapeHtml(d.rightTitle)}</h1>
            <p class="dual-desc" ${ce} data-bind="rightDesc">${escapeHtml(d.rightDesc)}</p>
          </div>
        </section>
      `;

    case "bento":
      return `
        <section class="pf-container" id="${safeSecId}">
          <div class="pf-bento-grid">
            <!-- Main 2x2 Profile Tile -->
            <div class="bento-tile bento-hero-tile pf-card-surface">
              <div>
                <div class="bento-avatar-row">
                  <div class="bento-avatar">
                    ${renderSafeImg(d.portrait, "Avatar", escapeHtml(d.initial || "A"))}
                    <button type="button" class="pf-upload-overlay" data-upload="bento-avatar">📷</button>
                  </div>
                  <div>
                    <h1 class="bento-name" ${ce} data-bind="name">${escapeHtml(d.name)}</h1>
                    <p class="bento-role" ${ce} data-bind="role">${escapeHtml(d.role)}</p>
                  </div>
                </div>
                <p class="bento-bio" ${ce} data-bind="bio">${escapeHtml(d.bio)}</p>
              </div>
              <div style="display:flex;gap:10px;flex-wrap:wrap">
                <a href="#pf-contact" class="pf-cta-pill" ${ce} data-bind="ctaText">${escapeHtml(d.ctaText || "Let's Collaborate →")}</a>
              </div>
            </div>

            <!-- Status & Location Tile -->
            <div class="bento-tile bento-status-tile pf-card-surface">
              <span class="bento-kicker" ${ce} data-bind="locationKicker">${escapeHtml(d.locationKicker || "Currently Based In")}</span>
              <div>
                <strong style="display:block;font-size:1.1rem;margin-bottom:8px" ${ce} data-bind="location">${escapeHtml(d.location)}</strong>
                <span style="font-size:0.8rem;font-weight:600"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
              </div>
            </div>

            <!-- Highlight Metrics Tile -->
            <div class="bento-tile bento-stats-tile pf-card-surface">
              <span class="bento-kicker" ${ce} data-bind="statsKicker">${escapeHtml(d.statsKicker || "By The Numbers")}</span>
              <div class="bento-stats-row">
                ${(d.stats || [])
                  .map((st: any, i: number) => `
                  <div class="bento-stat">
                    <strong ${ce} data-nested="stats" data-idx="${i}" data-field="val">${escapeHtml(st.val)}</strong>
                    <small ${ce} data-nested="stats" data-idx="${i}" data-field="label">${escapeHtml(st.label)}</small>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>

            <!-- Featured Case Study Tile -->
            <div class="bento-tile bento-feature-tile pf-card-surface">
              <div class="bento-feat-banner">
                ${renderSafeImg(d.featuredImage, "Featured work")}
                <span ${ce} data-bind="featuredTag">${escapeHtml(d.featuredTag)}</span>
              </div>
              <div>
                <h3 style="margin:0 0 6px;font-size:1.12rem;font-weight:800" ${ce} data-bind="featuredTitle">${escapeHtml(d.featuredTitle)}</h3>
                <p style="margin:0;font-size:0.84rem;color:var(--pf-muted);line-height:1.55" ${ce} data-bind="featuredDesc">${escapeHtml(d.featuredDesc)}</p>
              </div>
            </div>

            <!-- Social Links Tile -->
            <div class="bento-tile bento-links-tile pf-card-surface">
              <div>
                <span class="bento-kicker" ${ce} data-bind="linksKicker">${escapeHtml(d.linksKicker || "Find Me Elsewhere")}</span>
                <h3 style="margin:0;font-family:var(--pf-font-heading);font-size:1.35rem;line-height:1.15" ${ce} data-bind="linksHeading">${escapeHtml(d.linksHeading || "Let's build something memorable together.")}</h3>
              </div>
              <div class="pf-tech-chips">
                ${(d.socials || [])
                  .map((s: any, i: number) => `<span class="pf-tech-chip" style="padding:8px 13px;font-size:0.78rem" ${ce} data-list="socials" data-idx="${i}">${escapeHtml(s)}</span>`)
                  .join("")}
              </div>
            </div>
          </div>
        </section>
      `;

    case "experience": {
      const variant = d.variant || "timeline";
      const headingHtml = `
        <h2 class="pf-sec-title">
          <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
          <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
        </h2>
      `;

      if (variant === "git-log") {
        const hashes = ["a8f9b2c", "e41d70f", "9c3a51e", "7b2e04a", "4d8f19c"];
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-git-log">
              <div class="git-cmd-bar"><span>$ git log --graph --decorate --stat career/main</span><span>BRANCH: main</span></div>
              ${(d.items || [])
                .map((item: any, i: number) => `
                <article class="git-commit-row">
                  <div class="git-rail" aria-hidden="true">
                    <span class="git-dot"></span>
                    <span class="git-line"></span>
                  </div>
                  <div class="git-commit-card">
                    <div class="git-meta-line">
                      <span class="git-hash">commit ${hashes[i % hashes.length]}</span>
                      ${i === 0 ? `<span class="git-branch-pill">HEAD -&gt; main</span>` : ""}
                      <span class="git-date" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                    </div>
                    <h3 class="git-msg"><span class="git-feat">feat(role):</span> <span ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</span> <em class="git-at">@</em> <span ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</span></h3>
                    <p class="git-body" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                    <div class="git-tags">
                      ${(item.tags || []).map((t: any, ti: number) => `<span class="git-tag" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "roadmap") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-roadmap-track">
              ${(d.items || [])
                .map((item: any, i: number) => `
                <article class="roadmap-node pf-card-surface">
                  <div class="rm-pin-row">
                    <span class="rm-dot">0${i + 1}</span>
                    <span class="rm-period" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                  </div>
                  <h3 class="rm-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                  <p class="rm-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</p>
                  <p class="rm-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                  <div class="pf-tech-chips">
                    ${(item.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "ledger") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-exp-ledger">
              ${(d.items || [])
                .map((item: any, i: number) => `
                <article class="ledger-entry">
                  <div class="ledger-date" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</div>
                  <div class="ledger-title-col">
                    <h3 ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                    <span ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</span>
                  </div>
                  <div class="ledger-desc-col">
                    <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                    <small>${(item.tags || []).map((t: any, ti: number) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join(" · ")}</small>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "stickers") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-exp-stickers">
              ${(d.items || [])
                .map((item: any, i: number) => `
                <article class="exp-sticker-card sc-${i % 3}">
                  <span class="exp-sticker-pin" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</span>
                  <h3 ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                  <strong class="exp-sticker-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</strong>
                  <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                  <div class="pf-tech-chips">
                    ${(item.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      return `
        <section class="pf-container" id="${safeSecId}">
          ${headingHtml}
          <div class="pf-timeline">
            ${(d.items || [])
              .map((item: any, i: number) => `
              <article class="pf-timeline-item pf-card-surface">
                <div class="tl-period" ${ce} data-nested="items" data-idx="${i}" data-field="period">${escapeHtml(item.period)}</div>
                <div>
                  <h3 class="tl-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(item.role)}</h3>
                  <p class="tl-org" ${ce} data-nested="items" data-idx="${i}" data-field="org">${escapeHtml(item.org)}</p>
                  <p class="tl-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(item.desc)}</p>
                  <div class="pf-tech-chips">
                    ${(item.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </div>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;
    }

    case "index-table": {
      const cats = ["All", ...new Set((d.items || []).map((r: any) => r.category))];
      const activeCat = cats.includes(d.activeCategory) ? d.activeCategory : "All";
      const allRows = (d.items || []).map((item: any, origIdx: number) => ({ ...item, origIdx }));
      const rows = ctx.isExport
        ? allRows
        : allRows.filter((r: any) => activeCat === "All" || r.category === activeCat);

      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-cert-tabs">
            ${cats
              .map((cat: any) => `
              <button type="button" class="pf-cert-tab ${cat === activeCat ? "active" : ""}" data-action="filter-index" data-cat="${escapeHtml(cat)}">
                ${escapeHtml(cat)}
              </button>
            `
              )
              .join("")}
          </div>
          <div class="pf-index-head">
            <span ${ce} data-bind="colYear">${escapeHtml(d.colYear || "Year")}</span><span ${ce} data-bind="colProject">${escapeHtml(d.colProject || "Project")}</span><span class="idx-cat" ${ce} data-bind="colCat">${escapeHtml(d.colCat || "Category")}</span><span class="idx-stack" ${ce} data-bind="colStack">${escapeHtml(d.colStack || "Stack")}</span><span style="text-align:right" ${ce} data-bind="colLink">${escapeHtml(d.colLink || "Link")}</span>
          </div>
          <div>
            ${rows
              .map((r: any) => {
                const isRowHidden = ctx.isExport && activeCat !== "All" && r.category !== activeCat;
                return `
              <div class="pf-index-row" data-cat="${escapeHtml(r.category)}"${isRowHidden ? " hidden" : ""}>
                <span class="idx-year" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="year">${escapeHtml(r.year)}</span>
                <span class="idx-name" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="name">${escapeHtml(r.name)}</span>
                <span class="idx-cat" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="category">${escapeHtml(r.category)}</span>
                <span class="idx-stack" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="stack">${escapeHtml(r.stack)}</span>
                <span class="idx-link" ${ce} data-nested="items" data-idx="${r.origIdx}" data-field="link">${escapeHtml(r.link)}</span>
              </div>
            `;
              })
              .join("")}
          </div>
        </section>
      `;
    }

    case "masonry":
      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-masonry-grid">
            ${(d.items || [])
              .map((m: any, i: number) => `
              <article class="pf-masonry-card pf-card-surface">
                <div class="masonry-media ratio-${escapeHtml(m.ratio || "square")}">
                  ${
                    renderSafeImg(
                      m.image,
                      m.title,
                      `<span class="pf-proj-placeholder-tag" style="margin-top:0">${escapeHtml(m.title)}</span>`
                    )
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="masonry-shot" data-idx="${i}">📷 Upload Shot</button>
                </div>
                <div class="masonry-meta">
                  <div>
                    <strong ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(m.title)}</strong>
                    <small ${ce} data-nested="items" data-idx="${i}" data-field="category">${escapeHtml(m.category)}</small>
                  </div>
                  <span>↗</span>
                </div>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;

    case "about": {
      const storiesHtml =
        d.showLearnMore && (d.expanded || ctx.isExport)
          ? `<div class="pf-stories-list"${d.expanded ? "" : " hidden"}>
              ${(d.stories || [])
                .map((st: any, i: number) => `
                <div class="pf-story-row pf-card-surface">
                  <div class="pf-story-visual">
                    <strong ${ce} data-nested="stories" data-idx="${i}" data-field="title">${escapeHtml(st.title)}</strong>
                    <small ${ce} data-nested="stories" data-idx="${i}" data-field="sub">${escapeHtml(st.sub)}</small>
                  </div>
                  <div class="pf-story-copy">
                    <p ${ce} data-nested="stories" data-idx="${i}" data-field="copy">${escapeHtml(st.copy)}</p>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
          : "";

      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-about-grid">
            <div class="pf-about-photo">
              ${renderSafeImg(d.photo, "About photo", `<div class="pf-photo-placeholder"><span style="font-size:2rem;opacity:.5">✦</span><span>About Photo</span></div>`)}
              <button type="button" class="pf-upload-overlay" data-upload="about-photo">📷 Upload Photo</button>
            </div>
            <div>
              <blockquote class="pf-serif-quote" ${ce} data-bind="pullQuote">${escapeHtml(d.pullQuote)}</blockquote>
              <p class="pf-bio-para" ${ce} data-bind="bio1">${escapeHtml(d.bio1)}</p>
              <p class="pf-bio-para" ${ce} data-bind="bio2">${escapeHtml(d.bio2)}</p>
            </div>
          </div>
          ${
            d.showLearnMore
              ? `<div class="pf-learn-more-wrap"><button type="button" class="pf-learn-btn" data-action="toggle-learn-more" data-learn-more="${escapeHtml(d.learnMoreText || "LEARN MORE ▼")}" data-show-less="${escapeHtml(d.showLessText || "SHOW LESS ▲")}" ${ce} data-bind="${d.expanded ? "showLessText" : "learnMoreText"}">${escapeHtml(d.expanded ? d.showLessText || "SHOW LESS ▲" : d.learnMoreText || "LEARN MORE ▼")}</button></div>${storiesHtml}`
              : ""
          }
        </section>
      `;
    }

    case "skills":
      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-skills-grid ${d.columns === 2 ? "cols-2" : ""}">
            ${(d.items || [])
              .map((skill: any, i: number) => `
              <div class="pf-skill-row">
                <span class="pf-skill-plus">+</span>
                <span ${ce} data-list="items" data-idx="${i}">${escapeHtml(skill)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </section>
      `;

    case "technologies":
      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span><span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-tech-grid ${d.columns === 4 ? "cols-4" : ""}">
            ${(d.items || [])
              .map((tech: any, i: number) => `
              <div class="pf-tech-card">
                <span class="pf-tech-glyph" ${ce} data-nested="items" data-idx="${i}" data-field="glyph">${escapeHtml(tech.glyph)}</span>
                <span class="pf-tech-name" ${ce} data-nested="items" data-idx="${i}" data-field="name">${escapeHtml(tech.name)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </section>
      `;

    case "projects": {
      const variant = d.variant || "cards";
      const headingHtml = `
        <h2 class="pf-sec-title">
          <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
          <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
        </h2>
      `;

      if (variant === "spotlight") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-proj-spotlights">
              ${(d.items || [])
                .map((proj: any, i: number) => `
                <article class="proj-spotlight-row ${i % 2 === 1 ? "is-flipped" : ""}">
                  <div class="proj-spot-media">
                    ${
                      renderSafeImg(
                        proj.image,
                        proj.title,
                        `<div class="proj-spot-fallback"><span>0${i + 1}</span><strong>${escapeHtml(proj.title)}</strong></div>`
                      )
                    }
                    <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Upload Cover</button>
                  </div>
                  <div class="proj-spot-copy">
                    <div class="proj-spot-kicker">
                      <span class="proj-spot-num">0${i + 1}</span>
                      <span ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                    </div>
                    <h3 class="proj-spot-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <p class="proj-spot-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(proj.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "bento-projects") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-proj-bento">
              ${(d.items || [])
                .map((proj: any, i: number) => `
                <article class="proj-bento-tile pf-card-surface ${i === 0 ? "is-featured" : ""}">
                  <div class="proj-bento-media">
                    ${
                      renderSafeImg(
                        proj.image,
                        proj.title,
                        `<span class="pf-proj-placeholder-tag">${escapeHtml(proj.title)}</span>`
                      )
                    }
                    <span class="proj-bento-idx">0${i + 1}</span>
                    <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Cover</button>
                  </div>
                  <div class="proj-bento-body">
                    <span class="pf-proj-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                    <h3 class="pf-proj-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                    <p class="pf-proj-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                    <div class="pf-tech-chips">
                      ${(proj.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                    </div>
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "accordion") {
        const openIdx = typeof d.openIdx === "number" ? d.openIdx : 0;
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-proj-accordion">
              ${(d.items || [])
                .map((proj: any, i: number) => {
                  const isOpen = openIdx === i;
                  return `
                  <article class="proj-acc-row ${isOpen ? "is-open" : ""}">
                    <button type="button" class="proj-acc-head" data-action="toggle-proj-acc" data-idx="${i}">
                      <span class="proj-acc-num">0${i + 1}</span>
                      <strong class="proj-acc-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</strong>
                      <span class="proj-acc-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                      <span class="proj-acc-toggle">${isOpen ? "−" : "+"}</span>
                    </button>
                    ${
                      isOpen || ctx.isExport
                        ? `<div class="proj-acc-panel"${isOpen ? "" : " hidden"}>
                            <div class="proj-acc-copy">
                              <p ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                              <div class="pf-tech-chips">
                                ${(proj.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                              </div>
                            </div>
                            <div class="proj-acc-thumb">
                              ${renderSafeImg(proj.image, proj.title, `<span>${escapeHtml(proj.title)}</span>`)}
                              <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Photo</button>
                            </div>
                          </div>`
                        : ""
                    }
                  </article>`;
                })
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "brutal-posters") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-proj-brutal">
              ${(d.items || [])
                .map((proj: any, i: number) => `
                <article class="proj-brutal-card pb-${i % 3}">
                  <div class="pb-head">
                    <span class="pb-num">NO. 0${i + 1}</span>
                    <span class="pb-badge" ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || (proj.status === "dev" ? "IN BUILD" : "SHIPPED ★"))}</span>
                  </div>
                  <h3 class="pb-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                  <span class="pb-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                  <p class="pb-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                  <div class="pb-tags">
                    ${(proj.tags || []).map((t: any, ti: number) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      if (variant === "hud-modules") {
        return `
          <section class="pf-container" id="${safeSecId}">
            ${headingHtml}
            <div class="pf-proj-hud">
              ${(d.items || [])
                .map((proj: any, i: number) => `
                <article class="proj-hud-card">
                  <div class="phud-bar">
                    <span>MOD.0${i + 1} // ${escapeHtml((proj.tags?.[0] || "SYS").toUpperCase())}</span>
                    <span class="phud-status" ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || (proj.status === "dev" ? "● BETA" : "● ONLINE"))}</span>
                  </div>
                  ${
                    resolveSafeImgUrl(proj.image)
                      ? `<div class="phud-media">${renderSafeImg(proj.image, proj.title)}<button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷</button></div>`
                      : ""
                  }
                  <h3 class="phud-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                  <span class="phud-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</span>
                  <p class="phud-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                  <div class="phud-tags">
                    ${(proj.tags || []).map((t: any, ti: number) => `<span ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </article>
              `
                )
                .join("")}
            </div>
          </section>
        `;
      }

      return `
        <section class="pf-container" id="${safeSecId}">
          ${headingHtml}
          <div class="pf-projects-grid ${d.columns === 2 ? "cols-2" : ""}">
            ${(d.items || [])
              .map((proj: any, i: number) => `
              <article class="pf-project-card pf-card-surface">
                <div class="pf-proj-media">
                  ${
                    renderSafeImg(
                      proj.image,
                      proj.title,
                      `<span class="pf-proj-placeholder-tag">${escapeHtml(proj.title)}</span>`
                    )
                  }
                  ${
                    proj.status === "dev"
                      ? `<span class="pf-status-badge"><i class="pf-status-dot"></i><span ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || "IN DEVELOPMENT")}</span></span>`
                      : proj.status === "live"
                      ? `<span class="pf-status-badge"><i class="pf-status-dot live"></i><span ${ce} data-nested="items" data-idx="${i}" data-field="statusLabel">${escapeHtml(proj.statusLabel || "LIVE")}</span></span>`
                      : ""
                  }
                  <button type="button" class="pf-upload-overlay" data-upload="project-cover" data-idx="${i}">📷 Upload Cover</button>
                </div>
                <div class="pf-proj-body">
                  <h3 class="pf-proj-title" ${ce} data-nested="items" data-idx="${i}" data-field="title">${escapeHtml(proj.title)}</h3>
                  <p class="pf-proj-role" ${ce} data-nested="items" data-idx="${i}" data-field="role">${escapeHtml(proj.role)}</p>
                  <p class="pf-proj-desc" ${ce} data-nested="items" data-idx="${i}" data-field="desc">${escapeHtml(proj.desc)}</p>
                  <div class="pf-tech-chips">
                    ${(proj.tags || []).map((t: any, ti: number) => `<span class="pf-tech-chip" ${ce} data-nested-list="items" data-idx="${i}" data-field="tags" data-sub-idx="${ti}">${escapeHtml(t)}</span>`).join("")}
                  </div>
                </div>
              </article>
            `
              )
              .join("")}
          </div>
        </section>
      `;
    }

    case "certifications": {
      const categories = ["All", ...new Set((d.items || []).map((c: any) => c.category))];
      const activeCat = categories.includes(d.activeCategory) ? d.activeCategory : "All";
      const allCerts = (d.items || []).map((item: any, origIdx: number) => ({ ...item, origIdx }));
      const visibleItems = ctx.isExport
        ? allCerts
        : allCerts.filter((item: any) => activeCat === "All" || item.category === activeCat);

      return `
        <section class="pf-container" id="${safeSecId}">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span><span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-cert-tabs">
            ${categories
              .map((cat: any) => `
              <button type="button" class="pf-cert-tab ${cat === activeCat ? "active" : ""}" data-action="filter-cert" data-cat="${escapeHtml(cat)}">
                ${escapeHtml(cat)}${cat === "All" ? ` (${(d.items || []).length})` : ""}
              </button>
            `
              )
              .join("")}
          </div>
          <div class="pf-certs-grid">
            ${visibleItems
              .map((cert: any) => {
                const isCertHidden = ctx.isExport && activeCat !== "All" && cert.category !== activeCat;
                return `
              <article class="pf-cert-card pf-card-surface" data-cat="${escapeHtml(cert.category)}"${isCertHidden ? " hidden" : ""}>
                <div>
                  <span class="pf-cert-cat" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="category">${escapeHtml(cert.category)}</span>
                  <h3 class="pf-cert-name" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="title">${escapeHtml(cert.title)}</h3>
                </div>
                <div class="pf-cert-foot">
                  <span ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="issuer">${escapeHtml(cert.issuer)}</span>
                  <span class="pf-cert-link" ${ce} data-nested="items" data-idx="${cert.origIdx}" data-field="linkLabel">${escapeHtml(cert.linkLabel || "View ↗")}</span>
                </div>
              </article>
            `;
              })
              .join("")}
          </div>
        </section>
      `;
    }

    case "contact": {
      const variant = d.variant || "split-form";

      if (variant === "terminal-prompt") {
        return `
          <section class="pf-container" id="pf-contact">
            <div class="ct-terminal-box">
              <div class="ct-term-head">
                <span class="term-dots"><i></i><i></i><i></i></span>
                <span>ssh-dispatch :: ${escapeHtml(d.email)}</span>
                <span>TLS 1.3</span>
              </div>
              <div class="ct-term-body">
                <div class="ct-term-prompt"><span>$</span> contact --to <strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong> --loc "<span ${ce} data-bind="location">${escapeHtml(d.location)}</span>"</div>
                <p class="ct-term-note" ${ce} data-bind="intro"># ${escapeHtml(d.intro)}</p>
                <form class="ct-term-form" data-action="demo-terminal-contact">
                  <div class="ct-term-field">
                    <label>&gt; from_email:</label>
                    <input type="email" placeholder="you@domain.com" required />
                  </div>
                  <div class="ct-term-field">
                    <label>&gt; payload:</label>
                    <input type="text" placeholder="Tell me about the system or project..." required />
                  </div>
                  <div class="ct-term-actions">
                    <button type="submit" class="ct-term-run" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "RUN DISPATCH ↵")}</button>
                    <button type="button" class="pf-copy-btn" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Email")}</button>
                    <span class="ct-term-status" data-term-status ${ce} data-bind="statusNote">${escapeHtml(d.statusNote || `[READY] ${d.availability}`)}</span>
                  </div>
                </form>
              </div>
            </div>
          </section>
        `;
      }

      if (variant === "big-email") {
        return `
          <section class="pf-container" id="pf-contact">
            <div class="ct-big-email">
              <div class="ct-big-top">
                <span class="ct-big-kicker"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                <span class="ct-big-loc" ${ce} data-bind="location">${escapeHtml(d.location)}</span>
              </div>
              <p class="ct-big-lead" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
              <div class="ct-big-mail-row">
                <span class="ct-big-address" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                <button type="button" class="ct-big-copy" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Email ↗")}</button>
              </div>
              <div class="ct-big-foot">
                <span ${ce} data-bind="phone">${escapeHtml(d.phone)}</span>
                <span ${ce} data-bind="footNote">${escapeHtml(d.footNote || "Direct correspondence preferred · Replies within 24h")}</span>
              </div>
            </div>
          </section>
        `;
      }

      if (variant === "classifieds") {
        return `
          <section class="pf-container" id="pf-contact">
            <div class="ct-classifieds">
              <div class="ct-class-head">
                <span ${ce} data-bind="classHead">${escapeHtml(d.classHead || "CLASSIFIEDS & COMMISSIONS")}</span>
                <span>NO. 26 — <span ${ce} data-bind="location">${escapeHtml(d.location)}</span></span>
              </div>
              <div class="ct-class-grid">
                <div class="ct-class-ad">
                  <span class="ct-class-stamp" ${ce} data-bind="classStamp">${escapeHtml(d.classStamp || "OPEN DESK")}</span>
                  <h3 ${ce} data-bind="classTitle">${escapeHtml(d.classTitle || "WANTED: Thoughtful collaborations, editorial direction & enduring digital work.")}</h3>
                  <p ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
                  <div class="ct-class-leaders">
                    <div><span ${ce} data-bind="mailLabel">${escapeHtml(d.mailLabel || "ELECTRONIC MAIL")}</span><i></i><strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong></div>
                    <div><span ${ce} data-bind="phoneLabel">${escapeHtml(d.phoneLabel || "TELEPHONE")}</span><i></i><strong ${ce} data-bind="phone">${escapeHtml(d.phone)}</strong></div>
                    <div><span ${ce} data-bind="availLabel">${escapeHtml(d.availLabel || "AVAILABILITY")}</span><i></i><strong ${ce} data-bind="availability">${escapeHtml(d.availability)}</strong></div>
                  </div>
                </div>
                <div class="ct-class-slip">
                  <span class="ct-slip-kicker" ${ce} data-bind="slipKicker">${escapeHtml(d.slipKicker || "DIRECT DISPATCH SLIP")}</span>
                  <button type="button" class="pf-copy-btn" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" style="width:100%;padding:12px" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Editorial Address")}</button>
                  <small ${ce} data-bind="slipNote">${escapeHtml(d.slipNote || "Clip or write directly to request a private monograph & fee schedule.")}</small>
                </div>
              </div>
            </div>
          </section>
        `;
      }

      if (variant === "bento-cta") {
        return `
          <section class="pf-container" id="pf-contact">
            <h2 class="pf-sec-title">
              <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
              <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
            </h2>
            <div class="ct-bento-grid">
              <div class="ct-bento-card ct-bento-main pf-card-surface">
                <span class="bento-kicker"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                <h3 ${ce} data-bind="intro">${escapeHtml(d.intro)}</h3>
                <div class="ct-bento-actions">
                  <button type="button" class="pf-cta-pill" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || `Copy ${d.email}`)}</button>
                </div>
              </div>
              <div class="ct-bento-card pf-card-surface">
                <span class="bento-kicker" ${ce} data-bind="directLabel">${escapeHtml(d.directLabel || "Direct Line")}</span>
                <strong class="ct-bento-val" ${ce} data-bind="email">${escapeHtml(d.email)}</strong>
                <small ${ce} data-bind="phone">${escapeHtml(d.phone)}</small>
              </div>
              <div class="ct-bento-card pf-card-surface">
                <span class="bento-kicker" ${ce} data-bind="basedLabel">${escapeHtml(d.basedLabel || "Based In")}</span>
                <strong class="ct-bento-val" ${ce} data-bind="location">${escapeHtml(d.location)}</strong>
                <small ${ce} data-bind="asyncNote">${escapeHtml(d.asyncNote || "Async-friendly worldwide")}</small>
              </div>
            </div>
          </section>
        `;
      }

      if (variant === "postcard") {
        return `
          <section class="pf-container" id="pf-contact">
            <div class="ct-postcard">
              <form class="ct-post-left" data-action="demo-contact-form">
                <span class="ct-post-kicker" ${ce} data-bind="postKicker">${escapeHtml(d.postKicker || "AIR MAIL · WRITE A NOTE")}</span>
                <h3 class="ct-post-title" ${ce} data-bind="intro">${escapeHtml(d.intro)}</h3>
                <input type="text" class="ct-post-input" placeholder="Your name or studio..." />
                <textarea class="ct-post-input" rows="3" placeholder="Write your message on this side..."></textarea>
                <button type="submit" class="pf-send-btn" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "SEND POSTCARD ✈")}</button>
              </form>
              <div class="ct-post-right">
                <div class="ct-stamp-box">
                  <span ${ce} data-bind="stampLabel">${escapeHtml(d.stampLabel || "POSTAGE")}</span>
                  <strong ${ce} data-bind="stampYear">${escapeHtml(d.stampYear || "2026")}</strong>
                </div>
                <div class="ct-address-lines">
                  <span class="ct-addr-line"><small>TO:</small> <strong ${ce} data-bind="email">${escapeHtml(d.email)}</strong></span>
                  <span class="ct-addr-line"><small>LOC:</small> <span ${ce} data-bind="location">${escapeHtml(d.location)}</span></span>
                  <span class="ct-addr-line"><small>TEL:</small> <span ${ce} data-bind="phone">${escapeHtml(d.phone)}</span></span>
                  <span class="ct-addr-line"><small>STS:</small> <span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                </div>
                <button type="button" class="pf-copy-btn" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" style="align-self:flex-start;margin-top:12px" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy Address")}</button>
              </div>
            </div>
          </section>
        `;
      }

      return `
        <section class="pf-container" id="pf-contact">
          <h2 class="pf-sec-title">
            <span class="tone-muted" ${ce} data-bind="headingFirst">${escapeHtml(d.headingFirst)}</span>
            <span class="tone-accent" ${ce} data-bind="headingSecond">${escapeHtml(d.headingSecond)}</span>
          </h2>
          <div class="pf-contact-grid">
            <div>
              <p class="pf-contact-intro" ${ce} data-bind="intro">${escapeHtml(d.intro)}</p>
              <div class="pf-contact-rows">
                <div class="pf-contact-row">
                  <div class="pf-contact-left">
                    <span class="pf-contact-icon">✉</span>
                    <div>
                      <span class="pf-contact-label" ${ce} data-bind="emailLabel">${escapeHtml(d.emailLabel || "Email")}</span>
                      <span class="pf-contact-val" ${ce} data-bind="email">${escapeHtml(d.email)}</span>
                    </div>
                  </div>
                  <button type="button" class="pf-copy-btn" data-action="copy-email" data-copy-email="${escapeHtml(d.email || "")}" ${ce} data-bind="copyLabel">${escapeHtml(d.copyLabel || "Copy")}</button>
                </div>
                <div class="pf-contact-row">
                  <div class="pf-contact-left">
                    <span class="pf-contact-icon">☎</span>
                    <div>
                      <span class="pf-contact-label" ${ce} data-bind="phoneLabel">${escapeHtml(d.phoneLabel || "Phone")}</span>
                      <span class="pf-contact-val" ${ce} data-bind="phone">${escapeHtml(d.phone)}</span>
                    </div>
                  </div>
                </div>
                <div class="pf-contact-row">
                  <div class="pf-contact-left">
                    <span class="pf-contact-icon">⌖</span>
                    <div>
                      <span class="pf-contact-label" ${ce} data-bind="locLabel">${escapeHtml(d.locLabel || "Location")}</span>
                      <span class="pf-contact-val" ${ce} data-bind="location">${escapeHtml(d.location)}</span>
                    </div>
                  </div>
                </div>
                <div class="pf-contact-row">
                  <div class="pf-contact-left">
                    <span class="pf-contact-icon">●</span>
                    <div>
                      <span class="pf-contact-label" ${ce} data-bind="availLabel">${escapeHtml(d.availLabel || "Availability")}</span>
                      <span class="pf-contact-val"><i class="pf-avail-dot"></i><span ${ce} data-bind="availability">${escapeHtml(d.availability)}</span></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            ${
              d.showForm
                ? `
              <form class="pf-form-card pf-card-surface" data-action="demo-contact-form">
                <h3 ${ce} data-bind="formHeading">${escapeHtml(d.formHeading || "SEND A MESSAGE")}</h3>
                <div class="pf-form-row2">
                  <input type="text" class="pf-form-input" placeholder="Your Name" />
                  <input type="email" class="pf-form-input" placeholder="Your Email" />
                </div>
                <textarea class="pf-form-input" rows="4" placeholder="Tell me about your project or opportunity..."></textarea>
                <button type="submit" class="pf-send-btn" ${ce} data-bind="submitLabel">${escapeHtml(d.submitLabel || "SEND MESSAGE")}</button>
              </form>
            `
                : ""
            }
          </div>
        </section>
      `;
    }

    default:
      return "";
  }
}

export function renderStickySidebarInnerHtml(ctx: RenderContext): string {
  const s = ctx.sidebarData;
  const isEdit = ctx.isEdit;
  const isExport = Boolean(ctx.isExport);
  const resolveSafeImgUrl = (src: unknown) => _resolveSafeImgUrl(src, isExport);
  const renderSafeImg = (src: unknown, alt: unknown, fallbackHtml = "") =>
    _renderSafeImg(src, alt, fallbackHtml, isExport);
  const ce = isEdit ? `contenteditable="true" spellcheck="false"` : "";
  const isDark = isHexDark(ctx.theme.bg);
  const navLinks = getNavLinksFromSections(ctx);

  return `
      <div class="pf-aside-top">
        <div class="pf-aside-head">
          ${
            resolveSafeImgUrl(s.portrait)
              ? `<div class="pf-aside-avatar">${renderSafeImg(s.portrait, s.name)}</div>`
              : `<div class="pf-monogram" ${ce} data-aside="monogram">${escapeHtml(s.monogram)}</div>`
          }
          <button type="button" class="pf-theme-toggle" data-action="toggle-pf-theme" title="Toggle Dark / Light Mode">${isDark ? "☀" : "☾"}</button>
        </div>
        <h1 class="pf-aside-name" ${ce} data-aside="name">${escapeHtml(s.name)}</h1>
        <p class="pf-aside-role" ${ce} data-aside="role">${escapeHtml(s.role)}</p>
        <p class="pf-aside-bio" ${ce} data-aside="bio">${escapeHtml(s.bio)}</p>
        <nav class="pf-aside-nav">
          ${navLinks.map((l: any) => `<a href="#${sanitizeDomId(l.id)}">${escapeHtml(l.label)}</a>`).join("")}
        </nav>
      </div>
      <div class="pf-aside-bottom">
        <div class="pf-aside-status">
          <i class="pf-avail-dot"></i>
          <span ${ce} data-aside="availability">${escapeHtml(s.availability)}</span>
        </div>
        <div class="pf-socials-row">
          ${(s.socials || ["GH", "IN", "DR", "✉"]).map((ic: any, idx: number) => `<span class="pf-social-circle" ${ce} data-aside-social="${idx}">${escapeHtml(ic)}</span>`).join("")}
        </div>
      </div>
  `;
}

export function renderStickySidebarHtml(ctx: RenderContext): string {
  return `<aside class="pf-sticky-aside">${renderStickySidebarInnerHtml(ctx)}</aside>`;
}
