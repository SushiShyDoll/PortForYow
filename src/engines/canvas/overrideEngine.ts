import type { ElementOverride, ResponsiveElementOverrides } from "@/types/editor";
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

  el.style.borderRadius = ov?.radius != null ? `${ov.radius}px` : "";
  el.style.boxShadow = ov?.shadow || "";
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

  if (ov?.anim?.name && ov.anim.name !== "none") {
    el.dataset.pfAnim = ov.anim.name;
    el.style.setProperty("--el-anim-dur", `${ov.anim.duration ?? 0.7}s`);
    el.style.setProperty("--el-anim-delay", `${ov.anim.delay ?? 0}s`);
    el.style.setProperty("--el-anim-ease", ov.anim.easing || "cubic-bezier(0.22, 1, 0.36, 1)");
  } else {
    delete el.dataset.pfAnim;
    el.style.removeProperty("--el-anim-dur");
    el.style.removeProperty("--el-anim-delay");
    el.style.removeProperty("--el-anim-ease");
  }
}

export function serializeOverrideRules(map: Record<string, ElementOverride> | undefined): string {
  return Object.entries(map || {})
    .map(([id, ov]) => {
      const decls: string[] = [];
      const x = ov.x || 0;
      const y = ov.y || 0;
      const rot = ov.rot || 0;
      const sc = ov.scale != null ? ov.scale : 1;
      const sx = sc * (ov.flipX ? -1 : 1);
      const sy = sc * (ov.flipY ? -1 : 1);
      const op = ov.opacity != null ? ov.opacity / 100 : 1;
      const hasAnim = Boolean(ov.anim?.name && ov.anim.name !== "none");

      if (x || y || rot || sx !== 1 || sy !== 1) {
        decls.push(
          `transform:translate(${x}px,${y}px) rotate(${rot}deg) scale(${sx},${sy})${hasAnim ? "" : "!important"}`
        );
      }
      if (ov.z != null) decls.push(`z-index:${ov.z}!important`);
      if (ov.width != null && ov.width > 0) decls.push(`width:${ov.width}px!important;box-sizing:border-box`);
      if (ov.height != null && ov.height > 0) decls.push(`height:${ov.height}px!important;box-sizing:border-box`);
      if (ov.color) decls.push(`color:${ov.color}!important`);
      if (ov.bg) decls.push(`background:${ov.bg}!important`);
      if (ov.border) {
        decls.push(
          `border-color:${ov.border}!important;border-style:${ov.borderStyle || "solid"};border-width:${ov.borderWidth || 1.5}px`
        );
      }
      if (ov.radius != null) decls.push(`border-radius:${ov.radius}px!important`);
      if (ov.shadow) decls.push(`box-shadow:${ov.shadow}!important`);
      if (ov.opacity != null && ov.opacity !== 100) {
        decls.push(`opacity:${op}${hasAnim ? "" : "!important"}`);
      }
      if (ov.fontSize) decls.push(`font-size:${ov.fontSize}px!important`);
      if (ov.fontFamily) decls.push(`font-family:${ov.fontFamily}!important`);
      if (ov.fontWeight) decls.push(`font-weight:${ov.fontWeight}!important`);
      if (ov.italic) decls.push(`font-style:italic!important`);
      if (ov.uppercase) decls.push(`text-transform:uppercase!important`);
      if (ov.letterSpacing != null) decls.push(`letter-spacing:${ov.letterSpacing / 100}em!important`);
      if (ov.align) decls.push(`text-align:${ov.align}!important`);
      if (ov.hidden) decls.push(`display:none!important`);

      return decls.length ? `.pf-canvas [data-el-id="${id}"]{${decls.join(";")}}` : "";
    })
    .filter(Boolean)
    .join("\n");
}

export function buildExportOverridesCss(overrides: ResponsiveElementOverrides): string {
  const deskRules = serializeOverrideRules(overrides.desktop);
  const mobRules = serializeOverrideRules(overrides.mobile);
  return `
@media (min-width: 769px) { ${deskRules} }
@media (max-width: 768px) { ${mobRules} }
`;
}
