import type {
  CornerKey,
  CornersConfig,
  CornerStyle,
  CornerUnit,
  CornerValue,
  ElementOverride,
  FreeElement,
} from "@/types/editor";
import type { SubPartKind } from "@/stores/editorStore";

export const CORNER_KEYS: readonly CornerKey[] = [
  "topLeft",
  "topRight",
  "bottomRight",
  "bottomLeft",
] as const;

export const CORNER_LABELS: Record<CornerKey, string> = {
  topLeft: "Top Left",
  topRight: "Top Right",
  bottomRight: "Bottom Right",
  bottomLeft: "Bottom Left",
};

export const CORNER_SHORT_LABELS: Record<CornerKey, string> = {
  topLeft: "TL",
  topRight: "TR",
  bottomRight: "BR",
  bottomLeft: "BL",
};

export interface CornerPreset {
  id: string;
  name: string;
  config: CornersConfig;
}

export function createCornerValue(
  style: CornerStyle = "square",
  value = 0,
  unit: CornerUnit = "px"
): CornerValue {
  const cleanVal = sanitizeCornerNumber(value, unit);
  return {
    style: cleanVal <= 0 && style !== "square" ? "square" : style,
    value: style === "square" ? 0 : cleanVal,
    unit,
  };
}

export function sanitizeCornerNumber(raw: number, unit: CornerUnit): number {
  if (!Number.isFinite(raw) || raw < 0) return 0;
  const max = unit === "%" ? 50 : 999;
  return Math.min(max, Math.round(raw));
}

export function createUniformCorners(
  style: CornerStyle = "square",
  value = 0,
  unit: CornerUnit = "px",
  linked = true
): CornersConfig {
  const v = createCornerValue(style, value, unit);
  return {
    linked,
    topLeft: { ...v },
    topRight: { ...v },
    bottomRight: { ...v },
    bottomLeft: { ...v },
  };
}

export function cloneCorners(corners: CornersConfig): CornersConfig {
  return {
    linked: Boolean(corners.linked),
    topLeft: { ...corners.topLeft },
    topRight: { ...corners.topRight },
    bottomRight: { ...corners.bottomRight },
    bottomLeft: { ...corners.bottomLeft },
  };
}

function parseCssCornerRadiusToken(raw: string | undefined): CornerValue {
  if (!raw) return createCornerValue("square", 0, "px");
  const firstToken = raw.trim().split(/\s+/)[0] ?? "";
  if (!firstToken) return createCornerValue("square", 0, "px");

  if (firstToken.endsWith("%")) {
    const pct = parseFloat(firstToken);
    if (Number.isFinite(pct) && pct > 0) {
      return createCornerValue("rounded", pct, "%");
    }
    return createCornerValue("square", 0, "px");
  }

  const px = parseFloat(firstToken);
  if (Number.isFinite(px) && px > 0.5) {
    return createCornerValue("rounded", px, "px");
  }
  return createCornerValue("square", 0, "px");
}

function parseBevelCoordPx(token: string, dim: number): number | null {
  const t = token.trim();
  if (!t) return null;
  if (t.endsWith("%")) {
    const p = parseFloat(t);
    return Number.isFinite(p) ? (p / 100) * dim : null;
  }
  if (t.endsWith("px")) {
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : null;
  }
  const calcMatch = t.match(/^calc\(100%\s*-\s*(?:min\()?\s*([0-9.]+)(px|%)/i);
  if (calcMatch) {
    const n = parseFloat(calcMatch[1]);
    if (!Number.isFinite(n)) return null;
    const offset = calcMatch[2] === "%" ? (n / 100) * dim : n;
    return dim - offset;
  }
  const minMatch = t.match(/^min\(\s*([0-9.]+)(px|%)/i);
  if (minMatch) {
    const n = parseFloat(minMatch[1]);
    if (!Number.isFinite(n)) return null;
    return minMatch[2] === "%" ? (n / 100) * dim : n;
  }
  const num = parseFloat(t);
  return Number.isFinite(num) ? num : null;
}

function parseClipPathBevels(
  clipPath: string | undefined,
  width: number,
  height: number
): Partial<Record<CornerKey, CornerValue>> {
  const result: Partial<Record<CornerKey, CornerValue>> = {};
  if (!clipPath || !clipPath.startsWith("polygon(")) return result;
  const inner = clipPath.slice(8, -1);
  const rawPts = inner.split(",").map((s) => s.trim()).filter(Boolean);
  if (rawPts.length < 5 || rawPts.length > 8) return result;

  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const pts: Array<{ x: number; y: number }> = [];
  for (const raw of rawPts) {
    // Split coordinate pair while keeping calc(...) / min(...) intact
    const tokens: string[] = [];
    let depth = 0;
    let cur = "";
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      if (/\s/.test(ch) && depth === 0) {
        if (cur) {
          tokens.push(cur);
          cur = "";
        }
      } else {
        cur += ch;
      }
    }
    if (cur) tokens.push(cur);
    if (tokens.length < 2) return result;
    const x = parseBevelCoordPx(tokens[0], w);
    const y = parseBevelCoordPx(tokens[1], h);
    if (x === null || y === null) return result;
    pts.push({ x, y });
  }

  const eps = 2;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    // TL diagonal: (0, d) -> (d, 0)
    if (a.x <= eps && a.y > eps && b.y <= eps && b.x > eps) {
      result.topLeft = createCornerValue("beveled", Math.round((a.y + b.x) / 2), "px");
    }
    // TR diagonal: (w - d, 0) -> (w, d)
    if (a.y <= eps && w - a.x > eps && w - b.x <= eps && b.y > eps) {
      result.topRight = createCornerValue("beveled", Math.round((w - a.x + b.y) / 2), "px");
    }
    // BR diagonal: (w, h - d) -> (w - d, h)
    if (w - a.x <= eps && h - a.y > eps && h - b.y <= eps && w - b.x > eps) {
      result.bottomRight = createCornerValue("beveled", Math.round((h - a.y + (w - b.x)) / 2), "px");
    }
    // BL diagonal: (d, h) -> (0, h - d)
    if (h - a.y <= eps && a.x > eps && b.x <= eps && h - b.y > eps) {
      result.bottomLeft = createCornerValue("beveled", Math.round((a.x + (h - b.y)) / 2), "px");
    }
  }
  return result;
}

/**
 * Reads the component's template/preset baseline corners from its rendered DOM
 * computed styles (border-radius and beveled clip-path) when no explicit override
 * has been stored yet.
 */
export function readBaselineCornersFromDom(node: HTMLElement | null | undefined): CornersConfig {
  if (!node || typeof window === "undefined") {
    return createUniformCorners("square", 0, "px", true);
  }
  const target =
    node.classList.contains("free-el-icon")
      ? (node.querySelector<HTMLElement>(".pf-app-icon-link") ?? node)
      : node;

  const cs = window.getComputedStyle(target);
  const rect = target.getBoundingClientRect();
  const bevels = parseClipPathBevels(cs.clipPath, rect.width || 100, rect.height || 100);

  const tl = bevels.topLeft ?? parseCssCornerRadiusToken(cs.borderTopLeftRadius);
  const tr = bevels.topRight ?? parseCssCornerRadiusToken(cs.borderTopRightRadius);
  const br = bevels.bottomRight ?? parseCssCornerRadiusToken(cs.borderBottomRightRadius);
  const bl = bevels.bottomLeft ?? parseCssCornerRadiusToken(cs.borderBottomLeftRadius);

  const candidate: CornersConfig = {
    linked: true,
    topLeft: tl,
    topRight: tr,
    bottomRight: br,
    bottomLeft: bl,
  };
  candidate.linked = areCornersUniform(candidate);
  return candidate;
}

/**
 * Resolves effective corners from an ElementOverride with full backwards compatibility
 * for legacy numeric `ov.radius`, falling back to the component's template CSS preset
 * corners when a live DOM node is provided and no explicit override exists yet.
 */
export function resolveEffectiveCorners(
  ov: ElementOverride | undefined,
  node?: HTMLElement | null
): CornersConfig {
  if (ov?.corners) {
    return cloneCorners(ov.corners);
  }
  if (ov?.radius != null) {
    const val = sanitizeCornerNumber(ov.radius, "px");
    return createUniformCorners(val > 0 ? "rounded" : "square", val, "px", true);
  }
  if (node) {
    return readBaselineCornersFromDom(node);
  }
  return createUniformCorners("square", 0, "px", true);
}

/**
 * Checks whether all four corners have identical style, value, and unit.
 */
export function areCornersUniform(c: CornersConfig): boolean {
  const a = c.topLeft;
  return CORNER_KEYS.every((k) => {
    const b = c[k];
    return b.style === a.style && b.value === a.value && b.unit === a.unit;
  });
}

/**
 * Checks whether two CornersConfig objects are deeply equal in corner geometry.
 */
export function areCornersEqual(a: CornersConfig, b: CornersConfig): boolean {
  return CORNER_KEYS.every(
    (k) =>
      a[k].style === b[k].style &&
      a[k].value === b[k].value &&
      a[k].unit === b[k].unit
  );
}

export const CORNER_PRESETS: CornerPreset[] = [
  {
    id: "sharp",
    name: "Sharp Rectangle",
    config: createUniformCorners("square", 0, "px", true),
  },
  {
    id: "rounded",
    name: "Rounded Rectangle",
    config: createUniformCorners("rounded", 20, "px", true),
  },
  {
    id: "pill",
    name: "Pill",
    config: createUniformCorners("rounded", 999, "px", true),
  },
  {
    id: "circle",
    name: "Circle / Ellipse",
    config: createUniformCorners("rounded", 50, "%", true),
  },
  {
    id: "single-rounded",
    name: "Single Rounded Corner",
    config: {
      linked: false,
      topLeft: createCornerValue("rounded", 48, "px"),
      topRight: createCornerValue("square", 0, "px"),
      bottomRight: createCornerValue("square", 0, "px"),
      bottomLeft: createCornerValue("square", 0, "px"),
    },
  },
  {
    id: "alternating-rounded",
    name: "Alternating Rounded",
    config: {
      linked: false,
      topLeft: createCornerValue("rounded", 34, "%"),
      topRight: createCornerValue("square", 0, "px"),
      bottomRight: createCornerValue("rounded", 34, "%"),
      bottomLeft: createCornerValue("square", 0, "px"),
    },
  },
  {
    id: "alternating-beveled",
    name: "Alternating Beveled",
    config: {
      linked: false,
      topLeft: createCornerValue("beveled", 28, "px"),
      topRight: createCornerValue("square", 0, "px"),
      bottomRight: createCornerValue("beveled", 28, "px"),
      bottomLeft: createCornerValue("square", 0, "px"),
    },
  },
  {
    id: "fully-beveled",
    name: "Fully Beveled",
    config: createUniformCorners("beveled", 24, "px", true),
  },
];

export interface CornerCssOutput {
  borderRadius: string;
  clipPath: string;
  hasBevel: boolean;
  needsOverflowClip: boolean;
}

function formatCornerLength(v: CornerValue): string {
  const clean = sanitizeCornerNumber(v.value, v.unit);
  return clean <= 0 ? "0px" : `${clean}${v.unit}`;
}

function formatClampedBevel(v: CornerValue): string {
  const clean = sanitizeCornerNumber(v.value, v.unit);
  if (clean <= 0) return "0px";
  return v.unit === "%" ? `${Math.min(50, clean)}%` : `min(${clean}px, 50%)`;
}

/**
 * Pure, centralized corner rendering algorithm shared across live DOM, preview,
 * visual inspector preview, and exported standalone HTML/CSS.
 *
 * Strategy:
 * - Rounded corners use native CSS `border-radius` (smooth curves, native borders & shadows).
 * - Beveled corners use responsive CSS `clip-path: polygon(...)` with `min(val, 50%)`
 *   so diagonal cuts never overlap or distort on resize.
 * - Mixed corner styles combine both cleanly: rounded corners remain unclipped by the polygon
 *   while beveled corners receive diagonal cuts.
 */
export function computeCornerCss(corners: CornersConfig): CornerCssOutput {
  const tl = corners.topLeft;
  const tr = corners.topRight;
  const br = corners.bottomRight;
  const bl = corners.bottomLeft;

  const tlRad = tl.style === "rounded" && tl.value > 0 ? formatCornerLength(tl) : "0px";
  const trRad = tr.style === "rounded" && tr.value > 0 ? formatCornerLength(tr) : "0px";
  const brRad = br.style === "rounded" && br.value > 0 ? formatCornerLength(br) : "0px";
  const blRad = bl.style === "rounded" && bl.value > 0 ? formatCornerLength(bl) : "0px";

  const hasBevel = CORNER_KEYS.some((k) => corners[k].style === "beveled" && corners[k].value > 0);
  const hasRounded = CORNER_KEYS.some((k) => corners[k].style === "rounded" && corners[k].value > 0);
  const borderRadius = `${tlRad} ${trRad} ${brRad} ${blRad}`;

  if (!hasBevel) {
    return {
      borderRadius,
      clipPath: "",
      hasBevel: false,
      needsOverflowClip: hasRounded,
    };
  }

  const pts: string[] = [];

  // Top-Left corner
  if (tl.style === "beveled" && tl.value > 0) {
    const d = formatClampedBevel(tl);
    pts.push(`0% ${d}`, `${d} 0%`);
  } else {
    pts.push("0% 0%");
  }

  // Top-Right corner
  if (tr.style === "beveled" && tr.value > 0) {
    const d = formatClampedBevel(tr);
    pts.push(`calc(100% - ${d}) 0%`, `100% ${d}`);
  } else {
    pts.push("100% 0%");
  }

  // Bottom-Right corner
  if (br.style === "beveled" && br.value > 0) {
    const d = formatClampedBevel(br);
    pts.push(`100% calc(100% - ${d})`, `calc(100% - ${d}) 100%`);
  } else {
    pts.push("100% 100%");
  }

  // Bottom-Left corner
  if (bl.style === "beveled" && bl.value > 0) {
    const d = formatClampedBevel(bl);
    pts.push(`${d} 100%`, `0% calc(100% - ${d})`);
  } else {
    pts.push("0% 100%");
  }

  return {
    borderRadius,
    clipPath: `polygon(${pts.join(", ")})`,
    hasBevel: true,
    needsOverflowClip: true,
  };
}

/**
 * Computes concentric inner-image corner CSS for direct child `<img>` elements inside
 * padded image containers (e.g. `.zen-portrait-frame` with an 8px mat frame).
 */
export function computeInnerImageCornerCss(
  corners: CornersConfig,
  paddingPx: number
): CornerCssOutput {
  const pad = Math.max(0, Math.round(paddingPx));
  if (pad <= 0) return computeCornerCss(corners);
  const inner: CornersConfig = {
    linked: corners.linked,
    topLeft: { ...corners.topLeft },
    topRight: { ...corners.topRight },
    bottomRight: { ...corners.bottomRight },
    bottomLeft: { ...corners.bottomLeft },
  };
  CORNER_KEYS.forEach((k) => {
    const c = inner[k];
    if (c.style === "square" || c.value <= 0) return;
    if (c.unit === "px") {
      const reduced = Math.max(0, c.value - pad);
      inner[k] = createCornerValue(reduced > 0 ? c.style : "square", reduced, "px");
    }
  });
  return computeCornerCss(inner);
}

/**
 * Converts a CSS box-shadow string to a drop-shadow filter when clip-path is active,
 * so shadows follow beveled silhouettes instead of being clipped away.
 */
export function boxShadowToDropShadow(shadow: string): string {
  const trimmed = shadow.trim();
  if (!trimmed) return "";
  // Drop spread-radius (4th length) because CSS drop-shadow() accepts (x y blur color)
  const parts = trimmed.match(/^(?:inset\s+)?(-?\d+(?:\.\d+)?px)\s+(-?\d+(?:\.\d+)?px)\s+(-?\d+(?:\.\d+)?px)(?:\s+-?\d+(?:\.\d+)?px)?\s+(.+)$/i);
  if (!parts) return "";
  return `drop-shadow(${parts[1]} ${parts[2]} ${parts[3]} ${parts[4]})`;
}

/**
 * Converts a corner value into effective pixels for a component of size (w, h),
 * clamped so opposing corners never overlap (matching CSS spec scaling).
 */
export function getCornerPixelRadii(
  corners: CornersConfig,
  width: number,
  height: number
): Record<CornerKey, number> {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const minDim = Math.min(w, h);

  const raw = (k: CornerKey): number => {
    const c = corners[k];
    if (c.style === "square" || c.value <= 0) return 0;
    if (c.unit === "%") return (Math.min(50, c.value) / 100) * minDim;
    return Math.min(c.value, minDim / 2);
  };

  const tl = raw("topLeft");
  const tr = raw("topRight");
  const br = raw("bottomRight");
  const bl = raw("bottomLeft");

  const ratios = [1];
  if (tl + tr > 0) ratios.push(w / (tl + tr));
  if (bl + br > 0) ratios.push(w / (bl + br));
  if (tl + bl > 0) ratios.push(h / (tl + bl));
  if (tr + br > 0) ratios.push(h / (tr + br));
  const f = Math.min(...ratios);

  return {
    topLeft: Math.round(tl * f),
    topRight: Math.round(tr * f),
    bottomRight: Math.round(br * f),
    bottomLeft: Math.round(bl * f),
  };
}

/**
 * Applies a single corner or all-corner mutation cleanly respecting linked/independent mode.
 */
export function updateCornersConfig(
  current: CornersConfig,
  corner: CornerKey,
  patch: Partial<CornerValue>,
  forceAll = false
): CornersConfig {
  const next = cloneCorners(current);
  const applyToKey = (k: CornerKey) => {
    const base = next[k];
    const nextUnit: CornerUnit = patch.unit ?? base.unit;
    let nextStyle: CornerStyle = patch.style ?? base.style;
    let nextVal = patch.value !== undefined ? sanitizeCornerNumber(patch.value, nextUnit) : base.value;

    if (patch.unit && patch.unit !== base.unit && patch.value === undefined) {
      nextVal = sanitizeCornerNumber(base.value, nextUnit);
    }

    if (patch.style === "square") {
      nextVal = 0;
    } else if (
      (patch.style === "rounded" || patch.style === "beveled") &&
      patch.value === undefined &&
      base.value <= 0
    ) {
      nextVal = nextUnit === "%" ? 24 : 24;
    } else if (patch.value !== undefined && nextVal > 0 && nextStyle === "square") {
      nextStyle = "rounded";
    } else if (patch.value !== undefined && nextVal <= 0) {
      nextStyle = "square";
    }

    next[k] = {
      style: nextStyle,
      value: nextStyle === "square" ? 0 : nextVal,
      unit: nextUnit,
    };
  };

  if (next.linked || forceAll) {
    // In linked mode, derive the target corner first and synchronize all 4 corners to it
    applyToKey(corner);
    const synced = { ...next[corner] };
    CORNER_KEYS.forEach((k) => {
      next[k] = { ...synced };
    });
  } else {
    applyToKey(corner);
  }

  return next;
}

/* ==========================================================================
   COMPONENT CAPABILITY RESOLUTION (SUPPORTED vs UNSUPPORTED COMPONENTS)
   ========================================================================== */

const SUPPORTED_CONTAINER_CLASS_TOKENS = [
  "free-el-image",
  "free-el-card",
  "free-el-button",
  "free-el-badge",
  "free-el-divider",
  "pf-portrait-box",
  "pf-about-photo",
  "pf-aside-avatar",
  "pf-proj-media",
  "pf-project-card",
  "pf-cert-card",
  "pf-tech-card",
  "pf-story-row",
  "pf-timeline-item",
  "pf-masonry-card",
  "masonry-media",
  "pf-form-card",
  "pf-contact-row",
  "pf-card-surface",
  "pf-cta-pill",
  "pf-pill-nav",
  "pf-pill-contact",
  "pf-pill-brand",
  "pf-blank-cta",
  "pf-blk-card",
  "pf-blk-photo",
  "pf-blk-item",
  "pf-monogram",
  "pf-theme-toggle",
  "pf-typewriter-pill",
  "pf-social-circle",
  "pf-status-badge",
  "pf-learn-btn",
  "pf-cert-tab",
  "pf-send-btn",
  "pf-copy-btn",
  "pf-tech-chip",
  "pf-aside-status",
  "bento-tile",
  "bento-avatar",
  "bento-feat-banner",
  "bento-stat",
  "dual-center-avatar",
  "deck-status-pill",
  "deck-cta-btn",
  "deck-card",
  "deck-trust-bar",
  "srv-row",
  "srv-tool-tile",
  "faq-item",
  "faq-cta-card",
  "os-menubar",
  "os-window",
  "os-avatar-chip",
  "os-file-item",
  "bs-portrait-plate",
  "bs-col",
  "term-tab",
  "term-shell-win",
  "term-portrait-card",
  "term-avatar-frame",
  "brutal-sticker",
  "brutal-cta-btn",
  "brutal-poster-head",
  "brutal-portrait-card",
  "brutal-photo-wrap",
  "brutal-zine-card",
  "zen-hanko",
  "zen-portrait-frame",
  "zen-study-card",
  "zen-study-img",
  "pol-desk-note",
  "pol-author-card",
  "pol-author-photo",
  "pol-print-card",
  "pol-print-img",
  "cyber-uplink-btn",
  "cyber-live-badge",
  "cyber-role-tag",
  "cyber-dossier-card",
  "cyber-portrait-box",
  "cyber-metric-card",
  "git-commit-card",
  "git-tag",
  "roadmap-node",
  "ledger-entry",
  "exp-sticker-card",
  "proj-spotlight-row",
  "proj-spot-media",
  "proj-bento-tile",
  "proj-bento-media",
  "proj-acc-row",
  "proj-acc-thumb",
  "proj-brutal-card",
  "proj-hud-card",
  "phud-media",
  "ct-terminal-box",
  "ct-big-email",
  "ct-big-copy",
  "ct-term-run",
  "ct-classifieds",
  "ct-bento-card",
  "ct-postcard",
  "ct-class-stamp",
];

const PURE_TEXT_TAGS = new Set([
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "strong",
  "small",
  "em",
  "blockquote",
  "figcaption",
  "label",
]);

/**
 * Capability resolver: determines if a selected canvas element supports corner customization.
 * Returns false for pure text/heading/icon leaves and text/icon sub-parts, and true for
 * images, cards, containers, buttons, badges, pills, video frames, and decorative shapes.
 */
export function supportsCornerCustomization(
  node: HTMLElement | null,
  freeEl: FreeElement | null,
  selectedSubPart: { part: SubPartKind } | null = null
): boolean {
  if (selectedSubPart) {
    // Only allow corner customization when targeting the container sub-part, not nested text or icons
    return selectedSubPart.part === "container";
  }

  if (freeEl) {
    if (freeEl.kind === "text") return false;
    if (freeEl.kind === "icon") {
      // Bare icons have no container box; circle/square/pill icon badges support container corners
      return freeEl.iconShape !== "bare";
    }
    return true; // image, card, button, badge, divider, shape
  }

  if (!node) return false;

  const tag = node.tagName.toLowerCase();
  if (tag === "img" || tag === "figure" || tag === "video" || tag === "button") {
    return true;
  }

  const cls = typeof node.className === "string" ? node.className : "";
  if (SUPPORTED_CONTAINER_CLASS_TOKENS.some((tok) => cls.includes(tok))) {
    return true;
  }

  // Plain anchor links inside navbars/footers without button styling are pure text links
  if (tag === "a") {
    const cs = window.getComputedStyle(node);
    const hasBg = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
    const hasBorder = parseFloat(cs.borderTopWidth || "0") > 0;
    return hasBg || hasBorder;
  }

  if (PURE_TEXT_TAGS.has(tag)) {
    return false;
  }

  // Generic container divs/articles/asides/sections support corners
  return tag === "div" || tag === "article" || tag === "aside" || tag === "header" || tag === "form";
}

/**
 * Computes shared corner state across multiple compatible elements for multi-selection inspector.
 */
export interface SharedCornersSummary {
  corners: CornersConfig;
  mixedCorners: Record<CornerKey, boolean>;
  hasAnyMixed: boolean;
  hasCustomCorners: boolean;
}

export function resolveSharedCornersSummary(
  ids: string[],
  overridesMap: Record<string, ElementOverride>,
  nodesById?: Record<string, HTMLElement | null>
): SharedCornersSummary {
  if (ids.length === 0) {
    return {
      corners: createUniformCorners("square", 0, "px", true),
      mixedCorners: { topLeft: false, topRight: false, bottomRight: false, bottomLeft: false },
      hasAnyMixed: false,
      hasCustomCorners: false,
    };
  }

  const first = resolveEffectiveCorners(overridesMap[ids[0]], nodesById?.[ids[0]]);
  const mixedCorners: Record<CornerKey, boolean> = {
    topLeft: false,
    topRight: false,
    bottomRight: false,
    bottomLeft: false,
  };

  let hasCustomCorners = Boolean(overridesMap[ids[0]]?.corners || overridesMap[ids[0]]?.radius != null);

  for (let i = 1; i < ids.length; i++) {
    const ov = overridesMap[ids[i]];
    if (ov?.corners || ov?.radius != null) hasCustomCorners = true;
    const cur = resolveEffectiveCorners(ov, nodesById?.[ids[i]]);
    CORNER_KEYS.forEach((k) => {
      if (
        cur[k].style !== first[k].style ||
        cur[k].value !== first[k].value ||
        cur[k].unit !== first[k].unit
      ) {
        mixedCorners[k] = true;
      }
    });
  }

  return {
    corners: first,
    mixedCorners,
    hasAnyMixed: Object.values(mixedCorners).some(Boolean),
    hasCustomCorners,
  };
}
