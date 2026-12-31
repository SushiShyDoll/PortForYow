import type { ElementOverride, ResponsiveElementOverrides } from "@/types/editor";
import {
  sanitizeCssColor,
  sanitizeCssValue,
  sanitizeDomId,
} from "@/domain/security/sanitizers";
import {
  boxShadowToDropShadow,
  computeCornerCss,
  computeInnerImageCornerCss,
} from "./cornerEngine";
import { DEDICATED_IMAGE_CONTAINER_SELECTOR } from "./elementTargets";
export {
  APP_ICONS,
  APP_ICON_LIST,
  getAppIconMeta,
  normalizeUserUrl,
  resolveAppIconVisual,
} from "./appIcons";
export type { AppIconMeta as AppIconDef, IconCategory, IconColorMode, IconShape } from "./appIcons";

export interface AnimationPreset {
  id: string;
  name: string;
  category: "Entrance" | "Emphasis" | "Scroll";
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  { id: "none", name: "None", category: "Entrance" },
  { id: "fade-in", name: "Fade In", category: "Entrance" },
  { id: "slide-up", name: "Slide Up", category: "Entrance" },
  { id: "slide-left", name: "Slide Left", category: "Entrance" },
  { id: "slide-right", name: "Slide Right", category: "Entrance" },
  { id: "zoom-in", name: "Zoom In", category: "Entrance" },
  { id: "pop-bounce", name: "Pop Bounce", category: "Emphasis" },
  { id: "float-gentle", name: "Gentle Float", category: "Emphasis" },
  { id: "pulse-soft", name: "Soft Pulse", category: "Emphasis" },
];

export interface AppIconMeta {
  key: string;
  label: string;
  glyph: string;
  defaultUrl: string;
  bg: string;
  fg: string;
}

export const APP_ICON_CATALOG: AppIconMeta[] = [
  { key: "github", label: "GitHub", glyph: "GH", defaultUrl: "https://github.com", bg: "#181717", fg: "#FFFFFF" },
  { key: "linkedin", label: "LinkedIn", glyph: "IN", defaultUrl: "https://linkedin.com", bg: "#0A66C2", fg: "#FFFFFF" },
  { key: "x", label: "X / Twitter", glyph: "𝕏", defaultUrl: "https://x.com", bg: "#111111", fg: "#FFFFFF" },
  { key: "dribbble", label: "Dribbble", glyph: "DR", defaultUrl: "https://dribbble.com", bg: "#EA4C89", fg: "#FFFFFF" },
  { key: "behance", label: "Behance", glyph: "Bē", defaultUrl: "https://behance.net", bg: "#1769FF", fg: "#FFFFFF" },
  { key: "figma", label: "Figma", glyph: "FG", defaultUrl: "https://figma.com", bg: "#1E1E1E", fg: "#A259FF" },
  { key: "instagram", label: "Instagram", glyph: "IG", defaultUrl: "https://instagram.com", bg: "#E4405F", fg: "#FFFFFF" },
  { key: "youtube", label: "YouTube", glyph: "▶", defaultUrl: "https://youtube.com", bg: "#FF0000", fg: "#FFFFFF" },
  { key: "email", label: "Email", glyph: "✉", defaultUrl: "mailto:hello@example.com", bg: "#4E7276", fg: "#FFFFFF" },
  { key: "globe", label: "Website", glyph: "🌐", defaultUrl: "https://example.com", bg: "#334155", fg: "#FFFFFF" },
];

export const QUICK_COLOR_SWATCHES = [
  "#111111",
  "#FFFFFF",
  "#4E7276",
  "#9AB8C9",
  "#FF4D2E",
  "#4F46E5",
  "#059669",
  "#F59E0B",
  "#E11D48",
  "#38BDF8",
  "transparent",
];

export const GRADIENT_SWATCHES = [
  { name: "Slate Mist", value: "linear-gradient(135deg, #4E7276 0%, #9AB8C9 100%)" },
  { name: "Sunset Ember", value: "linear-gradient(135deg, #FF4D2E 0%, #F59E0B 100%)" },
  { name: "Aurora Indigo", value: "linear-gradient(135deg, #4F46E5 0%, #38BDF8 100%)" },
  { name: "Noir Carbon", value: "linear-gradient(135deg, #111111 0%, #2D3339 100%)" },
  { name: "Rose Velvet", value: "linear-gradient(135deg, #E11D48 0%, #8B5CF6 100%)" },
];

const IMAGE_FRAME_WRAPPER_SELECTORS = DEDICATED_IMAGE_CONTAINER_SELECTOR;

function getPairedImageFrame(el: HTMLElement): HTMLElement | null {
  if (el.tagName !== "IMG") return null;
  const parent = el.parentElement;
  if (!parent) return null;
  return parent.matches(IMAGE_FRAME_WRAPPER_SELECTORS) ? parent : null;
}

function getDirectChildImage(el: HTMLElement): HTMLImageElement | null {
  if (!el.matches(IMAGE_FRAME_WRAPPER_SELECTORS)) return null;
  for (let i = 0; i < el.children.length; i++) {
    const child = el.children[i];
    if (child.tagName === "IMG") return child as HTMLImageElement;
  }
  return null;
}

export function applyOverrideToDom(el: HTMLElement, ov: ElementOverride | undefined): void {
  const x = ov?.x ?? 0;
  const y = ov?.y ?? 0;
  const rot = ov?.rot ?? 0;
  const sc = ov?.scale ?? 1;
  const sx = sc * (ov?.flipX ? -1 : 1);
  const sy = sc * (ov?.flipY ? -1 : 1);

  if (x || y || rot || sx !== 1 || sy !== 1) {
    el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
  } else {
    el.style.transform = "";
  }

  el.style.zIndex = ov?.z != null ? String(ov.z) : "";
  if (ov?.width != null && ov.width > 0) {
    el.style.width = `${ov.width}px`;
    el.style.boxSizing = "border-box";
  } else {
    el.style.width = "";
  }
  if (ov?.height != null && ov.height > 0) {
    el.style.height = `${ov.height}px`;
    el.style.boxSizing = "border-box";
  } else {
    el.style.height = "";
  }
  el.style.opacity = ov?.opacity != null ? String(ov.opacity / 100) : "";
  el.style.color = ov?.color || "";
  el.style.background = ov?.bg || "";

  if (ov?.border) {
    el.style.borderColor = ov.border;
    el.style.borderStyle = ov.borderStyle || "solid";
    el.style.borderWidth = `${ov.borderWidth ?? 1.5}px`;
  } else {
    el.style.borderColor = "";
    el.style.borderStyle = "";
    el.style.borderWidth = "";
  }

  const cornerTarget =
    el.classList.contains("free-el-icon")
      ? (el.querySelector<HTMLElement>(".pf-app-icon-link") ?? el)
      : el;
  const pairedFrame = getPairedImageFrame(el);
  const directChildImg = getDirectChildImage(el);

  if (ov?.corners) {
    const cornerCss = computeCornerCss(ov.corners);
    cornerTarget.style.borderRadius = cornerCss.borderRadius;
    cornerTarget.style.clipPath = cornerCss.clipPath;
    if (cornerCss.needsOverflowClip) {
      cornerTarget.style.overflow = "hidden";
    } else {
      cornerTarget.style.overflow = "";
    }
    // For padded image frames (e.g. `.zen-portrait-frame` with an 8px mat), curve/bevel the inner <img> concentrically
    if (directChildImg) {
      const pad =
        typeof window !== "undefined"
          ? parseFloat(window.getComputedStyle(el).paddingTop || "0") || 0
          : 0;
      if (pad > 0) {
        const innerCss = computeInnerImageCornerCss(ov.corners, pad);
        directChildImg.style.borderRadius = innerCss.borderRadius;
        directChildImg.style.clipPath = innerCss.clipPath;
      } else {
        directChildImg.style.borderRadius = "";
        directChildImg.style.clipPath = "";
      }
    }
    if (pairedFrame) {
      pairedFrame.dataset.cornerDrivenByImg = el.dataset.elId || "1";
      pairedFrame.style.borderRadius = cornerCss.borderRadius;
      pairedFrame.style.clipPath = cornerCss.clipPath;
      pairedFrame.style.overflow = cornerCss.needsOverflowClip ? "hidden" : "";
    }
    if (cornerCss.hasBevel && ov.shadow) {
      const ds = boxShadowToDropShadow(ov.shadow);
      el.style.boxShadow = "";
      el.style.filter = ds || "";
    } else {
      el.style.boxShadow = ov.shadow || "";
      el.style.filter = "";
    }
  } else {
    cornerTarget.style.borderRadius = ov?.radius != null ? `${ov.radius}px` : "";
    cornerTarget.style.clipPath = "";
    cornerTarget.style.overflow = "";
    if (directChildImg) {
      directChildImg.style.borderRadius = "";
      directChildImg.style.clipPath = "";
    }
    if (pairedFrame && pairedFrame.dataset.cornerDrivenByImg === (el.dataset.elId || "1")) {
      delete pairedFrame.dataset.cornerDrivenByImg;
      pairedFrame.style.borderRadius = ov?.radius != null ? `${ov.radius}px` : "";
      pairedFrame.style.clipPath = "";
      pairedFrame.style.overflow = "";
    }
    el.style.boxShadow = ov?.shadow || "";
    el.style.filter = "";
  }
  el.style.fontSize = ov?.fontSize ? `${ov.fontSize}px` : "";
  el.style.fontFamily = ov?.fontFamily || "";
  el.style.fontWeight = ov?.fontWeight ? String(ov.fontWeight) : "";
  el.style.fontStyle = ov?.italic ? "italic" : "";
  el.style.textTransform = ov?.uppercase ? "uppercase" : "";
  el.style.letterSpacing = ov?.letterSpacing != null ? `${ov.letterSpacing / 100}em` : "";
  el.style.textAlign = ov?.align || "";

  if (ov?.hidden) {
    el.style.setProperty("display", "none", "important");
  } else {
    el.style.removeProperty("display");
  }

  el.classList.toggle("is-el-locked", Boolean(ov?.locked));

  // Legacy `[data-el-anim]` / `data-pf-anim` attributes are no longer used for playback:
  // `ov.anim` is preserved losslessly in state and bridged idempotently into the
  // Phase 5 Motion Runtime during Preview and Export. Clear stale DOM attributes so
  // legacy CSS animation rules never conflict with channel-level composition.
  delete el.dataset.pfAnim;
  delete el.dataset.elAnim;
  el.style.removeProperty("--el-anim-dur");
  el.style.removeProperty("--el-anim-delay");
  el.style.removeProperty("--el-anim-ease");
}

export function serializeOverrideRules(
  map: Record<string, ElementOverride> | undefined,
  animatedTargetIds?: ReadonlySet<string>
): string {
  return Object.entries(map || {})
    .map(([rawId, ov]) => {
      const id = sanitizeDomId(rawId, "");
      if (!id) return "";
      const decls: string[] = [];
      const x = Number.isFinite(ov.x) ? Number(ov.x) : 0;
      const y = Number.isFinite(ov.y) ? Number(ov.y) : 0;
      const rot = Number.isFinite(ov.rot) ? Number(ov.rot) : 0;
      const sc = ov.scale != null && Number.isFinite(ov.scale) ? Number(ov.scale) : 1;
      const sx = sc * (ov.flipX ? -1 : 1);
      const sy = sc * (ov.flipY ? -1 : 1);
      const op = ov.opacity != null && Number.isFinite(ov.opacity) ? Math.max(0, Math.min(1, ov.opacity / 100)) : 1;
      const hasAnim = Boolean((ov.anim?.name && ov.anim.name !== "none") || animatedTargetIds?.has(id));

      if (x || y || rot || sx !== 1 || sy !== 1) {
        // Motion Runtime uses CSS Individual Transform Properties (`translate`, `scale`, `rotate`),
        // so base `transform` composes cleanly without conflicting with animated channels.
        decls.push(
          `transform:translate(${x}px,${y}px) rotate(${rot}deg) scale(${sx},${sy})!important`
        );
      }
      if (ov.z != null && Number.isFinite(ov.z)) decls.push(`z-index:${Math.round(ov.z)}!important`);
      if (ov.width != null && Number.isFinite(ov.width) && ov.width > 0) decls.push(`width:${ov.width}px!important;box-sizing:border-box`);
      if (ov.height != null && Number.isFinite(ov.height) && ov.height > 0) decls.push(`height:${ov.height}px!important;box-sizing:border-box`);
      const imp = hasAnim ? "" : "!important";
      const safeColor = sanitizeCssColor(ov.color);
      if (safeColor) decls.push(`color:${safeColor}${imp}`);
      const safeBg = sanitizeCssColor(ov.bg);
      if (safeBg) decls.push(`background:${safeBg}${imp}`);
      const safeBorder = sanitizeCssColor(ov.border);
      if (safeBorder) {
        const safeBorderStyle = /^(solid|dashed|dotted|double|none)$/i.test(ov.borderStyle || "")
          ? ov.borderStyle
          : "solid";
        const safeBorderW = Number.isFinite(ov.borderWidth) ? Number(ov.borderWidth) : 1.5;
        decls.push(
          `border-color:${safeBorder}!important;border-style:${safeBorderStyle};border-width:${safeBorderW}px`
        );
      }
      let extraIconCornerRule = "";
      const safeShadow = sanitizeCssValue(ov.shadow);
      if (ov.corners) {
        const cornerCss = computeCornerCss(ov.corners);
        decls.push(`border-radius:${cornerCss.borderRadius}${imp}`);
        if (cornerCss.clipPath) {
          decls.push(`clip-path:${cornerCss.clipPath}!important`);
        }
        if (cornerCss.needsOverflowClip) {
          decls.push(`overflow:hidden!important`);
        }
        if (cornerCss.hasBevel && safeShadow) {
          const ds = sanitizeCssValue(boxShadowToDropShadow(safeShadow));
          if (ds) decls.push(`filter:${ds}${imp}`);
        } else if (safeShadow) {
          decls.push(`box-shadow:${safeShadow}!important`);
        }
        const iconDecls = [`border-radius:${cornerCss.borderRadius}!important`];
        if (cornerCss.clipPath) iconDecls.push(`clip-path:${cornerCss.clipPath}!important`);
        if (cornerCss.needsOverflowClip) iconDecls.push(`overflow:hidden!important`);
        const frameDecls = iconDecls.join(";");
        const zenInnerCss = computeInnerImageCornerCss(ov.corners, 8);
        const zenInnerDecls = [`border-radius:${zenInnerCss.borderRadius}!important`];
        if (zenInnerCss.clipPath) zenInnerDecls.push(`clip-path:${zenInnerCss.clipPath}!important`);
        extraIconCornerRule = `\n.pf-canvas [data-el-id="${id}"].free-el-icon > .pf-app-icon-link{${frameDecls}}\n.pf-canvas .zen-portrait-frame[data-el-id="${id}"] > img{${zenInnerDecls.join(";")}}\n.pf-canvas :is(${IMAGE_FRAME_WRAPPER_SELECTORS}):has(> img[data-el-id="${id}"]){${frameDecls}}`;
      } else {
        if (ov.radius != null && Number.isFinite(ov.radius)) decls.push(`border-radius:${ov.radius}px${imp}`);
        if (safeShadow) decls.push(`box-shadow:${safeShadow}!important`);
      }
      if (ov.opacity != null && ov.opacity !== 100) {
        decls.push(`opacity:${op}${hasAnim ? "" : "!important"}`);
      }
      if (ov.fontSize && Number.isFinite(ov.fontSize)) decls.push(`font-size:${ov.fontSize}px!important`);
      const safeFont = sanitizeCssValue(ov.fontFamily);
      if (safeFont) decls.push(`font-family:${safeFont}!important`);
      const safeWeight = sanitizeCssValue(ov.fontWeight);
      if (safeWeight) decls.push(`font-weight:${safeWeight}!important`);
      if (ov.italic) decls.push(`font-style:italic!important`);
      if (ov.uppercase) decls.push(`text-transform:uppercase!important`);
      if (ov.letterSpacing != null && Number.isFinite(ov.letterSpacing)) {
        decls.push(`letter-spacing:${ov.letterSpacing / 100}em!important`);
      }
      if (ov.align && /^(left|center|right|justify)$/i.test(ov.align)) {
        decls.push(`text-align:${ov.align}!important`);
      }
      if (ov.hidden) decls.push(`display:none!important`);

      return decls.length ? `.pf-canvas [data-el-id="${id}"]{${decls.join(";")}}${extraIconCornerRule}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

export function buildExportOverridesCss(
  overrides: ResponsiveElementOverrides,
  animatedTargetIds?: ReadonlySet<string>
): string {
  const deskRules = serializeOverrideRules(overrides.desktop, animatedTargetIds);
  const mobRules = serializeOverrideRules(overrides.mobile, animatedTargetIds);
  return `
@media (min-width: 769px) { ${deskRules} }
@media (max-width: 768px) { ${mobRules} }
`;
}
