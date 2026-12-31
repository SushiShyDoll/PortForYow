import type { MotionDocumentSlice } from "@/domain/motion/types";
import type { PortfolioMode } from "./supabase";
import type { FontPreset, HeadingStyle, PaletteKey, RoleKey, SurfaceStyle } from "./template";

export type EditorDevice = "desktop" | "mobile";
export type EditorMode = "edit" | "preview";
export type ShellLayout = "standard" | "sidebar";

export interface ThemeConfig {
  shell: ShellLayout;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  firstName: string;
  font: FontPreset | string;
  headingFont: string;
  bodyFont: string;
  surfaceStyle: SurfaceStyle | string;
  headingStyle: HeadingStyle | string;
  radius: string;
}

export interface SidebarData {
  monogram: string;
  initial?: string;
  portrait?: string;
  name: string;
  role: string;
  bio: string;
  availability: string;
  socials: string[];
}

export type SectionContentAlign = "auto" | "left" | "center" | "right";
export type SectionDesktopMaxWidth = "full" | "wide" | "standard" | "narrow";
export type SectionMobilePaddingMode = "auto" | "compact" | "roomy";

export interface SectionAppearanceConfig {
  bgColor?: string;
  paddingY?: number;
  paddingX?: number;
  spacingBottom?: number;
  contentAlign?: SectionContentAlign;
}

export interface SectionLayoutConfig {
  colSpan?: number;
  desktopMaxWidth?: SectionDesktopMaxWidth;
  mobileWidth?: "full" | "compact";
  mobilePadding?: SectionMobilePaddingMode;
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
}

export interface SectionAdvancedConfig {
  hidden?: boolean;
  locked?: boolean;
}

export interface SectionInstance {
  id: string;
  type: string;
  /** Optional user-defined display name (never mutates stable id or type) */
  name?: string;
  data: Record<string, unknown>;
}

export type EditorSelectionKind =
  | "none"
  | "section"
  | "element"
  | "multi-element"
  | "sub-part";

export type FreeElementKind = "text" | "button" | "badge" | "card" | "image" | "video" | "divider" | "icon";

export interface FreeElement {
  id: string;
  kind: FreeElementKind | string;
  x: number;
  y: number;
  /** Horizontal pixel offset from canvas center axis (prevents Edit -> Preview displacement) */
  cx?: number;
  width?: number;
  height?: number;
  text?: string;
  title?: string;
  body?: string;
  src?: string;
  poster?: string;
  videoSource?: "direct" | "embed";
  embedUrl?: string;
  embedProvider?: "youtube" | "vimeo";
  href?: string;
  appKey?: string;
  iconStyle?: string;
  [key: string]: unknown;
}

export type CornerKey = "topLeft" | "topRight" | "bottomRight" | "bottomLeft";
export type CornerStyle = "square" | "rounded" | "beveled";
export type CornerUnit = "px" | "%";

export interface CornerValue {
  style: CornerStyle;
  value: number;
  unit: CornerUnit;
}

export interface CornersConfig {
  linked: boolean;
  topLeft: CornerValue;
  topRight: CornerValue;
  bottomRight: CornerValue;
  bottomLeft: CornerValue;
}

export interface ElementAnimationConfig {
  name: string;
  duration?: number;
  delay?: number;
  easing?: string;
}

export interface ElementOverride {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rot?: number;
  scale?: number;
  flipX?: boolean;
  flipY?: boolean;
  z?: number;
  opacity?: number;
  color?: string;
  bg?: string;
  border?: string;
  borderWidth?: number;
  borderStyle?: string;
  radius?: number;
  corners?: CornersConfig;
  shadow?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  italic?: boolean;
  uppercase?: boolean;
  letterSpacing?: number;
  align?: "left" | "center" | "right" | "justify" | string;
  anim?: ElementAnimationConfig;
  locked?: boolean;
  hidden?: boolean;
}

export interface ResponsiveElementOverrides {
  desktop: Record<string, ElementOverride>;
  mobile: Record<string, ElementOverride>;
}

export interface ElementGroup {
  id: string;
  memberIds: string[];
}

export interface SurprisePrefs {
  role?: RoleKey | string;
  mood?: string;
  layout?: string;
  surface?: string;
  typography?: string;
  [key: string]: unknown;
}

/**
 * Serialized portfolio payload persisted inside Supabase `portfolios.data` JSONB.
 * Field names match legacy `serializePortfolioData()` for 100% backwards compatibility.
 */
export interface EditorDocumentSnapshot {
  mode: PortfolioMode | string;
  title: string;
  handle: string;
  paletteKey: PaletteKey | string;
  theme: ThemeConfig;
  sidebarData: SidebarData;
  sections: SectionInstance[];
  freeElements: FreeElement[];
  elementOverrides: ResponsiveElementOverrides;
  richTextMap: Record<string, string>;
  inlineTextMap: Record<string, string>;
  groups: ElementGroup[];
  surprisePrefs: SurprisePrefs;
  motions?: MotionDocumentSlice;
}
