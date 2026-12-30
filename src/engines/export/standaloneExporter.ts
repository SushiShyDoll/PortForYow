import {
  escapeHtml,
  sanitizeCssColor,
  sanitizeCssValue,
  sanitizeDomId,
  sanitizeHref,
  sanitizeImageUrl,
} from "@/domain/security/sanitizers";
import {
  buildExportOverridesCss,
  getAppIconMeta,
  normalizeUserUrl,
  resolveAppIconVisual,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import {
  renderSectionContent,
  renderStickySidebarHtml,
  type RenderContext,
} from "@/engines/canvas/sectionRenderer";
import { prepareSnapshotForStandaloneExport } from "@/engines/export/exportAssetInliner";
import { buildExportSectionStyleAttr } from "@/features/editor/sectionManager";
import { getResolvedFonts, hexToRgba, isHexDark } from "@/features/editor/themeUtils";
import { collectAssetIdsFromValue, extractAssetId } from "@/services/assets/assetResolver";
import { slugifyHandle } from "@/services/supabase/auth";
import portfolioRuntimeCssRaw from "@/styles/portfolio-runtime.css?raw";
import type { EditorDocumentSnapshot, FreeElement, SectionInstance } from "@/types/editor";

const GOOGLE_FONTS_LINK =
  "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Bricolage+Grotesque:wght@400;600;700;800&family=Caveat:wght@500;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:ital,wght@0,400;0,500;0,700;1,400&family=DM+Serif+Display:ital@0;1&family=Dancing+Script:wght@500;700&family=Fira+Code:wght@400;600;700&family=Fraunces:ital,wght@0,400;0,700;1,400&family=IBM+Plex+Mono:wght@400;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Manrope:wght@400;500;600;700;800&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@300;400;500;600;700;800;900&family=Oswald:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Pacifico&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700;800&family=Righteous&family=Space+Grotesk:wght@400;500;600;700&family=Space+Mono:wght@400;700&family=Syne:wght@600;700;800&family=Unbounded:wght@500;700;800&display=swap";

/**
 * Lightweight, zero-dependency vanilla JS runtime embedded in exported portfolios
 * so interactive widgets work completely offline without React or PortForYow Studio.
 */
const STANDALONE_RUNTIME_JS = `(() => {
  const tw = document.querySelector(".tw-word");
  if (tw) {
    const words = (tw.dataset.twWords || "Creator").split("|").filter(Boolean);
    if (words.length > 1) {
      let wi = 0, ci = words[0].length, del = false, pause = 14;
      setInterval(() => {
        if (pause > 0) { pause--; return; }
        const cur = words[wi];
        if (!del) { ci++; tw.textContent = cur.slice(0, ci); if (ci >= cur.length) { del = true; pause = 16; } }
        else { ci--; tw.textContent = cur.slice(0, ci); if (ci <= 0) { del = false; wi = (wi + 1) % words.length; pause = 4; } }
      }, 70);
    }
  }

  const tempTimers = new WeakMap();
  const flashText = (el, text, ms) => {
    const prev = tempTimers.get(el);
    if (prev) clearTimeout(prev);
    if (el.dataset.origLabel === undefined) el.dataset.origLabel = el.textContent || "";
    el.textContent = text;
    tempTimers.set(el, setTimeout(() => {
      if (el.dataset.origLabel !== undefined) {
        el.textContent = el.dataset.origLabel;
        delete el.dataset.origLabel;
      }
      tempTimers.delete(el);
    }, ms));
  };

  const copyText = (text) => {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return;
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    } catch {}
  };

  const isDarkHex = (hex) => {
    const clean = String(hex || "#111111").trim().replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
    const r = parseInt(full.slice(0, 2), 16) || 0;
    const g = parseInt(full.slice(2, 4), 16) || 0;
    const b = parseInt(full.slice(4, 6), 16) || 0;
    return (r * 299 + g * 587 + b * 114) / 1000 < 128;
  };

  let savedThemeVars = null;
  const toggleTheme = () => {
    const canvas = document.querySelector(".pf-canvas");
    if (!canvas) return;
    const keys = ["--pf-bg","--pf-surface","--pf-header-bg","--pf-text","--pf-muted","--pf-accent","--pf-on-accent","--pf-first-name","--pf-border","--pf-accent-tint"];
    const cs = getComputedStyle(canvas);
    if (!savedThemeVars) {
      savedThemeVars = {};
      keys.forEach((k) => { savedThemeVars[k] = cs.getPropertyValue(k).trim(); });
    }
    const inverted = canvas.dataset.pfThemeInverted === "1";
    if (inverted) {
      keys.forEach((k) => canvas.style.removeProperty(k));
      document.body.style.background = savedThemeVars["--pf-bg"];
      document.body.style.color = savedThemeVars["--pf-text"];
      canvas.dataset.pfThemeInverted = "";
      const origDark = isDarkHex(savedThemeVars["--pf-bg"]);
      document.querySelectorAll('[data-action="toggle-pf-theme"]').forEach((b) => { b.textContent = origDark ? "☀" : "☾"; });
    } else {
      const origDark = isDarkHex(savedThemeVars["--pf-bg"]);
      const next = origDark
        ? { "--pf-bg": "#F7F5F0", "--pf-surface": "#FFFFFF", "--pf-header-bg": "rgba(247,245,240,0.92)", "--pf-text": "#181716", "--pf-muted": "#5C5852", "--pf-accent": "#181716", "--pf-on-accent": "#FFFFFF", "--pf-first-name": "#78736E", "--pf-border": "rgba(17,17,17,0.12)", "--pf-accent-tint": "rgba(24,23,22,0.07)" }
        : { "--pf-bg": "#111111", "--pf-surface": "#1A1A1A", "--pf-header-bg": "rgba(17,17,17,0.92)", "--pf-text": "#EDEDEA", "--pf-muted": "#9A9690", "--pf-accent": "#E8E4DF", "--pf-on-accent": "#181716", "--pf-first-name": "#8F8A85", "--pf-border": "rgba(255,255,255,0.14)", "--pf-accent-tint": "rgba(232,228,223,0.09)" };
      Object.entries(next).forEach(([k, v]) => canvas.style.setProperty(k, v));
      document.body.style.background = next["--pf-bg"];
      document.body.style.color = next["--pf-text"];
      canvas.dataset.pfThemeInverted = "1";
      document.querySelectorAll('[data-action="toggle-pf-theme"]').forEach((b) => { b.textContent = origDark ? "☾" : "☀"; });
    }
  };

  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    const actionEl = t.closest("[data-action]");
    if (actionEl && actionEl.tagName !== "FORM") {
      const action = actionEl.getAttribute("data-action");
      const wrap = actionEl.closest(".pf-section-wrap");

      if (action === "toggle-faq") {
        e.preventDefault();
        const item = actionEl.closest(".faq-item");
        const list = actionEl.closest(".faq-list");
        const ans = item && item.querySelector(".faq-answer");
        const wasOpen = ans ? !ans.hidden : false;
        list && list.querySelectorAll(".faq-item").forEach((it) => {
          const a = it.querySelector(".faq-answer");
          const ic = it.querySelector("[data-faq-icon]");
          if (a) a.hidden = true;
          if (ic) ic.textContent = "+";
        });
        if (!wasOpen && ans) {
          ans.hidden = false;
          const ic = item.querySelector("[data-faq-icon]");
          if (ic) ic.textContent = "−";
        }
        return;
      }

      if (action === "toggle-proj-acc") {
        e.preventDefault();
        const row = actionEl.closest(".proj-acc-row");
        const list = actionEl.closest(".pf-proj-accordion");
        const panel = row && row.querySelector(".proj-acc-panel");
        const wasOpen = panel ? !panel.hidden : false;
        list && list.querySelectorAll(".proj-acc-row").forEach((r) => {
          r.classList.remove("is-open");
          const p = r.querySelector(".proj-acc-panel");
          const ic = r.querySelector(".proj-acc-toggle");
          if (p) p.hidden = true;
          if (ic) ic.textContent = "+";
        });
        if (!wasOpen && row && panel) {
          row.classList.add("is-open");
          panel.hidden = false;
          const ic = row.querySelector(".proj-acc-toggle");
          if (ic) ic.textContent = "−";
        }
        return;
      }

      if (action === "switch-terminal-cmd") {
        e.preventDefault();
        const idx = actionEl.getAttribute("data-idx");
        const win = actionEl.closest(".term-shell-win") || wrap;
        if (!win) return;
        win.querySelectorAll('[data-action="switch-terminal-cmd"]').forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-idx") === idx);
        });
        win.querySelectorAll("[data-term-panel]").forEach((p) => {
          p.hidden = p.getAttribute("data-term-panel") !== idx;
        });
        return;
      }

      if (action === "filter-index") {
        e.preventDefault();
        const cat = actionEl.getAttribute("data-cat") || "All";
        if (!wrap) return;
        wrap.querySelectorAll('[data-action="filter-index"]').forEach((b) => {
          b.classList.toggle("active", (b.getAttribute("data-cat") || "All") === cat);
        });
        wrap.querySelectorAll(".pf-index-row").forEach((r) => {
          r.hidden = !(cat === "All" || r.getAttribute("data-cat") === cat);
        });
        return;
      }

      if (action === "filter-cert") {
        e.preventDefault();
        const cat = actionEl.getAttribute("data-cat") || "All";
        if (!wrap) return;
        wrap.querySelectorAll('[data-action="filter-cert"]').forEach((b) => {
          b.classList.toggle("active", (b.getAttribute("data-cat") || "All") === cat);
        });
        wrap.querySelectorAll(".pf-cert-card").forEach((c) => {
          c.hidden = !(cat === "All" || c.getAttribute("data-cat") === cat);
        });
        return;
      }

      if (action === "toggle-learn-more") {
        e.preventDefault();
        const stories = wrap && wrap.querySelector(".pf-stories-list");
        if (!stories) return;
        const willOpen = stories.hidden;
        stories.hidden = !willOpen;
        const moreLbl = actionEl.getAttribute("data-learn-more") || "LEARN MORE ▼";
        const lessLbl = actionEl.getAttribute("data-show-less") || "SHOW LESS ▲";
        actionEl.textContent = willOpen ? lessLbl : moreLbl;
        return;
      }

      if (action === "copy-email") {
        e.preventDefault();
        const email = (actionEl.getAttribute("data-copy-email") || actionEl.textContent || "").trim();
        copyText(email);
        flashText(actionEl, "Copied ✓", 1800);
        return;
      }

      if (action === "toggle-pf-theme") {
        e.preventDefault();
        toggleTheme();
        return;
      }
    }

    const link = t.closest('a[href^="#"]');
    if (link) {
      const href = (link.getAttribute("href") || "").trim();
      if (href === "#" || href === "#top") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const dest = document.getElementById(href.slice(1));
        if (dest) {
          e.preventDefault();
          dest.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;
    const action = form.getAttribute("data-action");
    if (action !== "demo-contact-form" && action !== "demo-terminal-contact") return;
    e.preventDefault();
    const isTerminal = action === "demo-terminal-contact";
    const btn = form.querySelector('button[type="submit"]');
    if (btn) flashText(btn, isTerminal ? "[DISPATCHED ✓]" : "Sent ✓", 2200);
    const status = form.querySelector("[data-term-status]");
    if (status) flashText(status, "[DISPATCHED ✓] Transmission logged", 2600);
    form.reset();
  });
})();`;

function groupSectionsIntoRows(sections: SectionInstance[]): SectionInstance[][] {
  const rows: SectionInstance[][] = [];
  let i = 0;
  while (i < sections.length) {
    const cur = sections[i];
    const span = Number(cur.data.colSpan || 12);
    if (span < 12 && i + 1 < sections.length) {
      const next = sections[i + 1];
      const nextSpan = Number(next.data.colSpan || 12);
      if (span + nextSpan <= 12) {
        rows.push([cur, next]);
        i += 2;
        continue;
      }
    }
    rows.push([cur]);
    i += 1;
  }
  return rows;
}

function renderFreeElementHtml(el: FreeElement, useCenterAnchor: boolean): string {
  const safeCx = Number.isFinite(el.cx) ? Number(el.cx) : 0;
  const safeX = Number.isFinite(el.x) ? Number(el.x) : 0;
  const safeY = Number.isFinite(el.y) ? Number(el.y) : 0;
  const safeWidth = (fallback: number) =>
    Number.isFinite(el.width) && Number(el.width) > 0 ? Number(el.width) : fallback;
  const leftCss =
    useCenterAnchor && el.cx !== undefined ? `calc(50% + ${safeCx}px)` : `${safeX}px`;
  const pos = `position:absolute;left:${leftCss};top:${safeY}px;z-index:25;`;
  const safeId = escapeHtml(sanitizeDomId(el.id));
  if (el.kind === "icon") {
    const meta = getAppIconMeta(String(el.appKey || "website"));
    const shape = (el.iconShape as IconShape) || "circle";
    const colorMode = (String(el.iconColorMode || "brand") as IconColorMode);
    const size = Math.max(24, Math.min(96, Number(el.iconSize) || 48));
    const vis = resolveAppIconVisual(
      meta,
      shape,
      colorMode,
      el.iconBg ? String(el.iconBg) : undefined,
      el.iconFg ? String(el.iconFg) : undefined
    );
    const href = escapeHtml(sanitizeHref(normalizeUserUrl(el.href, meta.key) || meta.placeholder));
    const shapeCls = shape !== "circle" ? ` shape-${escapeHtml(shape)}` : "";
    const safeBorder = vis.border ? sanitizeCssValue(vis.border) : "";
    const borderCss = safeBorder ? `;border:${escapeHtml(safeBorder)}` : "";
    const safeBg = sanitizeCssColor(vis.bg) || "transparent";
    const safeFg = sanitizeCssColor(vis.fg) || "currentColor";
    return `<div class="free-el free-el-icon" data-el-id="${safeId}" style="${pos}"><a href="${href}" target="_blank" rel="noopener noreferrer" class="pf-app-icon-link${shapeCls}" style="--icon-box-size:${size}px;--icon-bg:${escapeHtml(safeBg)};--icon-fg:${escapeHtml(safeFg)}${borderCss}">${vis.svg}</a></div>`;
  }
  if (el.kind === "image" && el.src) {
    // Exported HTML must never embed unresolved pf-asset:// refs or expiring SigV4 URLs
    if (extractAssetId(el.src) !== null || el.src.includes("X-Amz-Signature=")) return "";
    const safeImgSrc = sanitizeImageUrl(el.src);
    if (!safeImgSrc) return "";
    return `<div class="free-el free-el-image" data-el-id="${safeId}" style="${pos}width:${safeWidth(220)}px;border-radius:12px;overflow:hidden;border:1px solid var(--pf-border)"><img src="${escapeHtml(safeImgSrc)}" alt="${escapeHtml(el.title || "Portfolio image")}" style="width:100%;display:block" /></div>`;
  }
  if (el.kind === "button") {
    return `<div class="free-el free-el-button" data-el-id="${safeId}" style="${pos}padding:10px 20px;border-radius:999px;background:var(--pf-accent);color:var(--pf-on-accent);font-weight:600;font-size:14px">${escapeHtml(el.text || "Explore Work →")}</div>`;
  }
  if (el.kind === "badge") {
    return `<div class="free-el free-el-badge" data-el-id="${safeId}" style="${pos}padding:6px 14px;border-radius:999px;border:1px solid var(--pf-border);background:var(--pf-surface);color:var(--pf-text);font-size:12px;font-weight:600">${escapeHtml(el.text || "✦ Available")}</div>`;
  }
  if (el.kind === "card") {
    return `<div class="free-el free-el-card" data-el-id="${safeId}" style="${pos}width:${safeWidth(240)}px;padding:18px;border-radius:var(--pf-radius);border:1px solid var(--pf-border);background:var(--pf-surface);color:var(--pf-text)"><strong style="display:block;margin-bottom:6px">${escapeHtml(el.title || "Card")}</strong><p style="margin:0;font-size:13px;opacity:0.78">${escapeHtml(el.body || "")}</p></div>`;
  }
  if (el.kind === "divider") {
    return `<div class="free-el free-el-divider" data-el-id="${safeId}" style="${pos}width:${safeWidth(280)}px;height:2px;background:var(--pf-border)"></div>`;
  }
  return `<div class="free-el free-el-text" data-el-id="${safeId}" style="${pos}font-size:22px;font-weight:700;font-family:var(--pf-font-heading);color:var(--pf-text)">${escapeHtml(el.text || "")}</div>`;
}

/**
 * Generates a completely standalone HTML/CSS/JS portfolio document with
 * zero dependency on React, Vite, or the PortForYow Studio runtime.
 */
export function buildStandaloneHtml(snapshot: EditorDocumentSnapshot): string {
  const t = snapshot.theme;
  const bgDark = isHexDark(t.bg);
  const accentDark = isHexDark(t.accent);
  const fonts = getResolvedFonts(t);

  const ctx: RenderContext = {
    sections: snapshot.sections,
    theme: t,
    sidebarData: snapshot.sidebarData,
    isEdit: false,
    isExport: true,
  };

  const rows = groupSectionsIntoRows(snapshot.sections);
  const extraSectionCssRules: string[] = [];
  const sectionsHtml = rows
    .map((row) => {
      const renderWrap = (sec: SectionInstance, inSplit: boolean) => {
        const { inlineCss, extraCssRule } = buildExportSectionStyleAttr(sec);
        if (extraCssRule) extraSectionCssRules.push(extraCssRule);
        return `<div class="pf-section-wrap${inSplit ? " is-split-col" : ""}" data-sec-id="${escapeHtml(sec.id)}" data-sec-type="${escapeHtml(sec.type)}" style="${escapeHtml(inlineCss)}">${renderSectionContent(sec, ctx)}</div>`;
      };
      if (row.length === 2) {
        return `<div class="pf-split-row">${renderWrap(row[0], true)}${renderWrap(row[1], true)}</div>`;
      }
      return renderWrap(row[0], false);
    })
    .join("\n");

  const bodyInner =
    t.shell === "sidebar"
      ? `<div class="pf-shell-layout">${renderStickySidebarHtml(ctx)}<div class="pf-main-scroll">${sectionsHtml}</div></div>`
      : sectionsHtml;

  const useCenterAnchor = t.shell !== "sidebar";
  const freeHtml =
    snapshot.freeElements.length > 0
      ? `<div class="free-layer" style="position:absolute;inset:0;pointer-events:none">${snapshot.freeElements
          .map((el) => `<div style="pointer-events:auto">${renderFreeElementHtml(el, useCenterAnchor)}</div>`)
          .join("")}</div>`
      : "";

  const overridesCss = buildExportOverridesCss(snapshot.elementOverrides);
  const safeBg = sanitizeCssColor(t.bg) || "#F8F7F4";
  const safeSurface = sanitizeCssColor(t.surface) || "#FFFFFF";
  const safeText = sanitizeCssColor(t.text) || "#181716";
  const safeMuted = sanitizeCssColor(t.muted) || "#6B6760";
  const safeAccent = sanitizeCssColor(t.accent) || "#181716";
  const safeFirstName = sanitizeCssColor(t.firstName) || safeText;
  const safeRadius = sanitizeCssValue(t.radius) || "14px";
  const safeFontBody = sanitizeCssValue(fonts.body) || "Inter, sans-serif";
  const safeFontHeading = sanitizeCssValue(fonts.heading) || safeFontBody;
  const safeFontSerif = sanitizeCssValue(fonts.serif) || "Georgia, serif";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(snapshot.title || "Portfolio")}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${GOOGLE_FONTS_LINK}" rel="stylesheet" />
  <style>
${portfolioRuntimeCssRaw}
body{background:${safeBg};color:${safeText};height:auto;overflow:auto;margin:0}
.pf-canvas{position:relative;border-radius:0;border:none;box-shadow:none;min-height:100vh;--pf-bg:${safeBg};--pf-surface:${safeSurface};--pf-header-bg:${hexToRgba(safeBg, 0.92)};--pf-text:${safeText};--pf-muted:${safeMuted};--pf-accent:${safeAccent};--pf-on-accent:${accentDark ? "#FFFFFF" : "#181716"};--pf-first-name:${safeFirstName};--pf-border:${bgDark ? "rgba(255,255,255,.14)" : "rgba(17,17,17,.12)"};--pf-accent-tint:${hexToRgba(safeAccent, bgDark ? 0.09 : 0.07)};--pf-radius:${safeRadius};--pf-font-body:${safeFontBody};--pf-font-heading:${safeFontHeading};--pf-font-serif:${safeFontSerif}}
.pf-canvas [hidden]{display:none !important}
.pf-blank-adder,.pf-blk-rm,.pf-upload-overlay{display:none !important}
${overridesCss}
${extraSectionCssRules.join("\n")}
  </style>
</head>
<body>
  <div class="pf-canvas" data-shell="${escapeHtml(t.shell)}" data-font="${escapeHtml(t.font)}" data-surface="${escapeHtml(t.surfaceStyle)}" data-heading-style="${escapeHtml(t.headingStyle || "clean")}">
    ${bodyInner}
    ${freeHtml}
  </div>
  <script>${STANDALONE_RUNTIME_JS}</script>
</body>
</html>`;
}

export function downloadStandaloneHtml(snapshot: EditorDocumentSnapshot): string {
  const html = buildStandaloneHtml(snapshot);
  const slug = slugifyHandle(snapshot.handle || snapshot.title, "portfolio");
  const filename = `${slug}-portfolio.html`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}

/**
 * Inlines any private `pf-asset://<uuid>` references as self-contained data URIs
 * before generating and downloading the standalone HTML package, guaranteeing
 * exported files work completely offline without expiring private URLs.
 */
export async function downloadStandaloneHtmlWithAssets(
  snapshot: EditorDocumentSnapshot
): Promise<{ filename: string; failedAssetIds: string[] }> {
  const hasPrivateAssets = collectAssetIdsFromValue(snapshot).size > 0;
  if (!hasPrivateAssets) {
    return { filename: downloadStandaloneHtml(snapshot), failedAssetIds: [] };
  }
  const prepared = await prepareSnapshotForStandaloneExport(snapshot);
  const filename = downloadStandaloneHtml(prepared.snapshot);
  return { filename, failedAssetIds: prepared.failedAssetIds };
}
