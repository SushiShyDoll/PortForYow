import {
  buildExportOverridesCss,
  getAppIconMeta,
  normalizeUserUrl,
  resolveAppIconVisual,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import {
  escapeHtml,
  renderSectionContent,
  renderStickySidebarHtml,
  type RenderContext,
} from "@/engines/canvas/sectionRenderer";
import { getResolvedFonts, hexToRgba, isHexDark } from "@/features/editor/themeUtils";
import { slugifyHandle } from "@/services/supabase/auth";
import studioCssRaw from "@/styles/studio.css?raw";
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
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const faq = t.closest(".pf-faq-q");
    if (faq) faq.closest(".pf-faq-item")?.classList.toggle("is-open");
    const term = t.closest("[data-term-cmd]");
    if (term) {
      const root = term.closest(".pf-terminal-shell, .pf-section-wrap");
      const idx = term.getAttribute("data-term-cmd");
      root?.querySelectorAll("[data-term-cmd]").forEach((b) => b.classList.remove("is-active"));
      term.classList.add("is-active");
      root?.querySelectorAll("[data-term-out]").forEach((o) => { o.hidden = o.getAttribute("data-term-out") !== idx; });
    }
    const flt = t.closest("[data-idx-filter]");
    if (flt) {
      const cat = flt.getAttribute("data-idx-filter") || "all";
      const root = flt.closest(".pf-section-wrap");
      root?.querySelectorAll("[data-idx-filter]").forEach((b) => b.classList.remove("is-active"));
      flt.classList.add("is-active");
      root?.querySelectorAll(".pf-index-row").forEach((r) => {
        r.style.display = cat === "all" || r.getAttribute("data-cat") === cat ? "" : "none";
      });
    }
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
  const leftCss =
    useCenterAnchor && el.cx !== undefined ? `calc(50% + ${el.cx}px)` : `${el.x}px`;
  const pos = `position:absolute;left:${leftCss};top:${el.y}px;z-index:25;`;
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
    const href = escapeHtml(normalizeUserUrl(el.href, meta.key) || meta.placeholder);
    const shapeCls = shape !== "circle" ? ` shape-${shape}` : "";
    const borderCss = vis.border ? `;border:${escapeHtml(vis.border)}` : "";
    return `<div class="free-el free-el-icon" data-el-id="${escapeHtml(el.id)}" style="${pos}"><a href="${href}" target="_blank" rel="noopener noreferrer" class="pf-app-icon-link${shapeCls}" style="--icon-box-size:${size}px;--icon-bg:${escapeHtml(vis.bg)};--icon-fg:${escapeHtml(vis.fg)}${borderCss}">${vis.svg}</a></div>`;
  }
  if (el.kind === "image" && el.src) {
    return `<div class="free-el free-el-image" data-el-id="${escapeHtml(el.id)}" style="${pos}width:${el.width ?? 220}px;border-radius:12px;overflow:hidden;border:1px solid var(--pf-border)"><img src="${escapeHtml(el.src)}" alt="${escapeHtml(el.title || "Portfolio image")}" style="width:100%;display:block" /></div>`;
  }
  if (el.kind === "button") {
    return `<div class="free-el free-el-button" data-el-id="${escapeHtml(el.id)}" style="${pos}padding:10px 20px;border-radius:999px;background:var(--pf-accent);color:var(--pf-on-accent);font-weight:600;font-size:14px">${escapeHtml(el.text || "Explore Work →")}</div>`;
  }
  if (el.kind === "badge") {
    return `<div class="free-el free-el-badge" data-el-id="${escapeHtml(el.id)}" style="${pos}padding:6px 14px;border-radius:999px;border:1px solid var(--pf-border);background:var(--pf-surface);color:var(--pf-text);font-size:12px;font-weight:600">${escapeHtml(el.text || "✦ Available")}</div>`;
  }
  if (el.kind === "card") {
    return `<div class="free-el free-el-card" data-el-id="${escapeHtml(el.id)}" style="${pos}width:${el.width ?? 240}px;padding:18px;border-radius:var(--pf-radius);border:1px solid var(--pf-border);background:var(--pf-surface);color:var(--pf-text)"><strong style="display:block;margin-bottom:6px">${escapeHtml(el.title || "Card")}</strong><p style="margin:0;font-size:13px;opacity:0.78">${escapeHtml(el.body || "")}</p></div>`;
  }
  if (el.kind === "divider") {
    return `<div class="free-el free-el-divider" data-el-id="${escapeHtml(el.id)}" style="${pos}width:${el.width ?? 280}px;height:2px;background:var(--pf-border)"></div>`;
  }
  return `<div class="free-el free-el-text" data-el-id="${escapeHtml(el.id)}" style="${pos}font-size:22px;font-weight:700;font-family:var(--pf-font-heading);color:var(--pf-text)">${escapeHtml(el.text || "")}</div>`;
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
  };

  const rows = groupSectionsIntoRows(snapshot.sections);
  const sectionsHtml = rows
    .map((row) => {
      const renderWrap = (sec: SectionInstance, inSplit: boolean) => {
        const span = Number(sec.data.colSpan || 12);
        const bgInline = sec.data.bgColor ? `;background:${escapeHtml(sec.data.bgColor)}` : "";
        return `<div class="pf-section-wrap${inSplit ? " is-split-col" : ""}" data-sec-id="${escapeHtml(sec.id)}" data-sec-type="${escapeHtml(sec.type)}" style="--pf-col-span:${span}${bgInline}">${renderSectionContent(sec, ctx)}</div>`;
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
${studioCssRaw}
body{background:${t.bg};color:${t.text};height:auto;overflow:auto;margin:0}
.pf-canvas{position:relative;border-radius:0;border:none;box-shadow:none;min-height:100vh;--pf-bg:${t.bg};--pf-surface:${t.surface};--pf-header-bg:${hexToRgba(t.bg, 0.92)};--pf-text:${t.text};--pf-muted:${t.muted};--pf-accent:${t.accent};--pf-on-accent:${accentDark ? "#FFFFFF" : "#181716"};--pf-first-name:${t.firstName};--pf-border:${bgDark ? "rgba(255,255,255,.14)" : "rgba(17,17,17,.12)"};--pf-accent-tint:${hexToRgba(t.accent, bgDark ? 0.09 : 0.07)};--pf-radius:${t.radius};--pf-font-body:${fonts.body};--pf-font-heading:${fonts.heading};--pf-font-serif:${fonts.serif}}
${overridesCss}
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
