export type TemplateId =
  | "terminal-cli"
  | "neo-brutal-zine"
  | "wabi-sabi-zen"
  | "polaroid-studio"
  | "cyber-hud"
  | "kinetic-gallery"
  | "retro-os"
  | "editorial-broadsheet"
  | "liquid-glass"
  | "noir-editorial"
  | "swiss-index"
  | "sidebar-command"
  | "bento-hub"
  | "masonry-wall"
  | "dual-craft";

export type TemplateArchitecture =
  | "terminal-cli"
  | "brutal-zine"
  | "zen-minimal"
  | "polaroid-board"
  | "cyber-hud"
  | "gallery-deck"
  | "retro-os"
  | "broadsheet"
  | "liquid-glass"
  | "editorial"
  | "swiss-index"
  | "sidebar"
  | "bento"
  | "masonry"
  | "dual-split";

export type PaletteKey =
  | "gallery"
  | "newsprint"
  | "retro"
  | "aurora"
  | "noir"
  | "ivory"
  | "midnight"
  | "atelier"
  | "botanical"
  | "crimson"
  | "terminal"
  | "brutal"
  | "wabi"
  | "polaroid"
  | "cyber";

export type RoleKey = "engineer" | "designer" | "creative" | "data" | "founder";

export type SurfaceStyle = "hairline" | "elevated" | "brutal";
export type HeadingStyle = "clean" | "ruled" | "editorial" | "mono" | "pill" | "accent-bar";
export type FontPreset = "editorial" | "atelier" | "tech" | "expressive" | "clean";

export interface PaletteDefinition {
  key: PaletteKey;
  name: string;
  isDark: boolean;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  firstName: string;
}

export interface FontOption {
  name: string;
  value: string;
}

export interface FontGroup {
  group: string;
  fonts: FontOption[];
}

export interface PersonaStat {
  val: string;
  label: string;
}

export interface PersonaProject {
  title: string;
  role: string;
  desc: string;
  tags: string[];
  status: string;
  image?: string;
}

export interface PersonaExperience {
  period: string;
  role: string;
  org: string;
  desc: string;
  tags: string[];
}

export interface PersonaTech {
  glyph: string;
  name: string;
}

export interface PersonaTerminalCommand {
  cmd: string;
  label: string;
  output: string[];
}

export interface PersonaDualSide {
  tag: string;
  title: string;
  desc: string;
}

export interface PersonaPolaroid {
  image: string;
  caption?: string;
  tag?: string;
  year?: string;
  note?: string;
  tilt?: string | number;
}

export interface PersonaHudMetric {
  code: string;
  val: string;
  label?: string;
}

export interface PersonaBrutalCard {
  num?: string;
  title: string;
  tag?: string;
  desc?: string;
  accent?: string;
}

export interface PersonaZenStudy {
  num?: string;
  title: string;
  meta?: string;
  place?: string;
  year?: string;
  image?: string;
}

export interface TemplatePersona {
  firstName: string;
  lastName: string;
  handle: string;
  roleKey: RoleKey;
  roleTitle: string;
  location: string;
  email: string;
  phone?: string;
  availability: string;
  portrait: string;
  headline: string;
  shortBio: string;
  bio1: string;
  bio2: string;
  quote: string;
  aboutQuote?: string;
  identities: string[];
  stats: PersonaStat[];
  projects: PersonaProject[];
  experience: PersonaExperience[];
  skills: string[];
  technologies: PersonaTech[];
  // Architecture-specific optional extensions
  terminalHost?: string;
  terminalUptime?: string;
  terminalCommands?: PersonaTerminalCommand[];
  brutalCards?: PersonaBrutalCard[];
  brutalStickers?: string[];
  zenVertical?: string;
  zenStamp?: string;
  zenStudies?: PersonaZenStudy[];
  polaroids?: PersonaPolaroid[];
  hudCoords?: string;
  hudBuild?: string;
  hudMetrics?: PersonaHudMetric[];
  dualLeft?: PersonaDualSide;
  dualRight?: PersonaDualSide;
}

export interface PortfolioTemplate {
  id: TemplateId;
  name: string;
  styleBadge: string;
  inspiredBy: string;
  disciplines: string[];
  studioCategory: string;
  arch: TemplateArchitecture;
  paletteKey: PaletteKey;
  font: FontPreset | string;
  headingFont: string;
  bodyFont: string;
  surface: SurfaceStyle | string;
  headingStyle: HeadingStyle | string;
  radius: string;
  showcaseSpan: string;
  persona: TemplatePersona;
}

export interface StarterTemplateOption {
  id: "blank" | TemplateId;
  name: string;
  tagline: string;
  mode: "blank" | "template";
  bg: string;
  accent: string;
  text: string;
  styleBadge?: string;
}
