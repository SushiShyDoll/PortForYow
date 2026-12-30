export type ComponentCategory =
  | "section"
  | "layout"
  | "typography"
  | "media"
  | "interactive"
  | "decorative";

export type ComponentSubPart = "container" | "text" | "heading" | "body" | "icon" | "media";

export interface ComponentCapabilities {
  editableText: boolean;
  typography: boolean;
  fillAndBorder: boolean;
  corners: boolean;
  shadowAndEffects: boolean;
  motion: boolean;
  mediaSource: "none" | "image" | "video" | "motion" | "icon";
  resizable: "both" | "width" | "none";
  rotatable: boolean;
  acceptsChildren: boolean;
  subParts?: ComponentSubPart[];
}

export interface SectionDrawerGroupMeta {
  id: string;
  dot: string;
  label: string;
  defaultOpen?: boolean;
}

export interface ComponentDefinition {
  type: string;
  version: number;
  displayName: string;
  description: string;
  icon: string;
  category: ComponentCategory;
  capabilities: ComponentCapabilities;
  drawerGroup?: string;
  /** Optional split-row shortcut descriptor `[leftType, rightType, leftSpan, rightSpan]` */
  splitPreset?: [string, string, number, number];
}

export interface SectionDrawerCategory {
  id: string;
  dot: string;
  label: string;
  defaultOpen?: boolean;
  items: Array<{
    type: string;
    icon: string;
    name: string;
    desc: string;
    splitPreset?: [string, string, number, number];
  }>;
}

const SECTION_CAPS: ComponentCapabilities = {
  editableText: true,
  typography: true,
  fillAndBorder: true,
  corners: true,
  shadowAndEffects: true,
  motion: true,
  mediaSource: "none",
  resizable: "width",
  rotatable: false,
  acceptsChildren: true,
  subParts: ["container", "heading", "body", "media"],
};

const DRAWER_GROUPS: SectionDrawerGroupMeta[] = [
  { id: "navbar", dot: "☰", label: "Navbar", defaultOpen: true },
  { id: "heroes", dot: "✦", label: "Heroes & Headers" },
  { id: "projects", dot: "▣", label: "Projects & Galleries" },
  { id: "about", dot: "●", label: "About & Experience" },
  { id: "skills", dot: "★", label: "Skills & Credentials" },
  { id: "contact", dot: "✉", label: "Contact, FAQ & Footers" },
  { id: "blank", dot: "□", label: "Blank Sections" },
  { id: "split", dot: "◫", label: "Split Rows (Side-by-Side)" },
];

function secDef(
  type: string,
  drawerGroup: string,
  icon: string,
  displayName: string,
  description: string,
  extra?: Partial<ComponentDefinition>
): ComponentDefinition {
  return {
    type,
    version: 1,
    displayName,
    description,
    icon,
    category: "section",
    drawerGroup,
    capabilities: SECTION_CAPS,
    ...extra,
  };
}

/**
 * Canonical built-in component & section registry.
 * Single source of truth for Studio Left Drawer catalog, Section Manager labels,
 * capability resolution, and future React `<PortfolioRenderer />` dispatch.
 */
const BUILTIN_DEFINITIONS: ComponentDefinition[] = [
  // --- Navbar ---
  secDef("navbar", "navbar", "☰", "Box Navbar", "Full-width bar, monogram, links & theme switch"),
  secDef("pill-nav", "navbar", "⬭", "Floating Pill Navbar", "Centered avatar pill nav & raised contact CTA"),
  secDef("blank-navbar", "navbar", "▭", "Blank Navbar", "Minimal empty top bar — customize brand, links & CTA"),

  // --- Heroes & Headers ---
  secDef("blank-hero", "heroes", "□", "Blank Hero Canvas", "Empty tall hero wireframe — add text, photos & buttons"),
  secDef("terminal-hero", "heroes", ">_", "Terminal CLI Shell", "Interactive Unix prompt, phosphor tabs & bio"),
  secDef("brutal-hero", "heroes", "■", "Neo-Brutalist Zine Hero", "Chunky sticker ribbon, bold offset cards & portrait"),
  secDef("zen-hero", "heroes", "間", "Wabi-Sabi Zen Spread", "Vertical marginalia, hanko stamp & light studies"),
  secDef("cyber-hero", "heroes", "◈", "Cyber-Grid Telemetry HUD", "Coordinate brackets, vector specs & dossier"),
  secDef("deck-hero", "heroes", "⧉", "Card-Deck Gallery Hero", "Split intro, tilted photo deck & logo strip"),
  secDef("bento", "heroes", "⊞", "Bento Grid Dashboard", "Modular asymmetric profile & stat tiles"),
  secDef("dual-hero", "heroes", "◧", "50/50 Dual Split Hero", "Contrast two crafts (e.g. Design + Code)"),
  secDef("broadsheet-hero", "heroes", "📰", "Broadsheet Masthead", "Newspaper masthead & editorial columns"),
  secDef("hero", "heroes", "✦", "Portrait Hero", "Centered/split portrait & typewriter pill"),

  // --- Projects & Galleries ---
  secDef("polaroid-board", "projects", "◫", "Polaroid Scrapbook Desk", "Tilted photo prints, masking tape & handwritten notes"),
  secDef("projects", "projects", "▣", "Project Showcase Cards", "Case study grid with status badges & tags"),
  secDef("masonry", "projects", "▦", "Masonry Visual Wall", "Staggered gallery for design, 3D & photography"),
  secDef("index-table", "projects", "▤", "Swiss Archive Directory", "Filterable typographic project index table"),
  secDef("os-desktop", "projects", "❖", "Retro OS Desktop", "Classic menu bar & windowed portfolio folders"),

  // --- About & Experience ---
  secDef("about", "about", "●", "About & Story", "Editorial portrait, narrative bio & pull quote"),
  secDef("experience", "about", "⏱", "Experience Timeline", "Career history milestones, roles & tags"),
  secDef("services", "about", "◈", "Services & Toolbox Split", "Two-column offering breakdown & tool badges"),

  // --- Skills & Credentials ---
  secDef("skills", "skills", "★", "Skills Index", "Clean numbered or pill capability index"),
  secDef("technologies", "skills", "⚙", "Technologies Grid", "Stack glyph tiles & proficiency highlights"),
  secDef("certifications", "skills", "✓", "Certifications", "Awards, licenses & credential cards"),

  // --- Contact, FAQ & Footers ---
  secDef("faq-split", "contact", "?", "Interactive FAQ Split", "Expandable accordion Q&A with intro column"),
  secDef("contact", "contact", "✉", "Contact Section", "Email, location, availability & inquiry CTA"),
  secDef("statement-footer", "contact", "▬", "Bold Statement Footer", "High-contrast closing band & social links"),
  secDef("blank-footer", "contact", "▭", "Blank Footer", "Minimal editable bottom bar"),

  // --- Blank Wireframe Sections ---
  secDef("blank-full", "blank", "□", "Blank Full Section", "Empty full-width container for free composition"),
  secDef("blank-half", "blank", "◧", "Blank Half Section", "Half-width (6/12) blank container"),
  secDef("blank-third", "blank", "▯", "Blank Third Section", "One-third (4/12) blank container"),
  secDef("blank-divider", "blank", "—", "Blank Spacer / Divider", "Visual separator or vertical breathing room"),

  // --- Split Row Presets ---
  secDef("split-work-about", "split", "◫", "Work (60%) + About (40%)", "Two-column projects & bio split row", {
    splitPreset: ["projects", "about", 7, 5],
  }),
  secDef("split-about-skills", "split", "◫", "About (50%) + Skills (50%)", "Balanced story & capability columns", {
    splitPreset: ["about", "skills", 6, 6],
  }),
  secDef("split-exp-tech", "split", "◫", "Experience (60%) + Tech (40%)", "Timeline paired with stack grid", {
    splitPreset: ["experience", "technologies", 7, 5],
  }),
  secDef("split-faq-contact", "split", "◫", "FAQ (50%) + Contact (50%)", "Questions alongside contact card", {
    splitPreset: ["faq-split", "contact", 6, 6],
  }),

  // --- Freeform Primitives ---
  {
    type: "free.text",
    version: 1,
    displayName: "Text",
    description: "Freeform editable text element",
    icon: "T",
    category: "typography",
    capabilities: {
      editableText: true,
      typography: true,
      fillAndBorder: true,
      corners: false,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "none",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["text"],
    },
  },
  {
    type: "free.button",
    version: 1,
    displayName: "Button",
    description: "Interactive call-to-action button",
    icon: "▢",
    category: "interactive",
    capabilities: {
      editableText: true,
      typography: true,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "none",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["container", "text"],
    },
  },
  {
    type: "free.badge",
    version: 1,
    displayName: "Badge",
    description: "Status pill or highlight tag",
    icon: "◈",
    category: "decorative",
    capabilities: {
      editableText: true,
      typography: true,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "none",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["container", "text"],
    },
  },
  {
    type: "free.card",
    version: 1,
    displayName: "Card",
    description: "Editable freeform content card",
    icon: "▣",
    category: "layout",
    capabilities: {
      editableText: true,
      typography: true,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "none",
      resizable: "both",
      rotatable: true,
      acceptsChildren: true,
      subParts: ["container", "heading", "body"],
    },
  },
  {
    type: "free.image",
    version: 1,
    displayName: "Image",
    description: "Customizable photograph or artwork frame",
    icon: "🖼",
    category: "media",
    capabilities: {
      editableText: false,
      typography: false,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "image",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["container", "media"],
    },
  },
  {
    type: "free.video",
    version: 1,
    displayName: "Hybrid Video",
    description: "Direct R2 MP4/WebM player or privacy-enhanced YouTube/Vimeo embed",
    icon: "▶",
    category: "media",
    capabilities: {
      editableText: false,
      typography: false,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "video",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["container", "media"],
    },
  },
  {
    type: "free.divider",
    version: 1,
    displayName: "Divider",
    description: "Decorative rule and label divider",
    icon: "—",
    category: "decorative",
    capabilities: {
      editableText: true,
      typography: true,
      fillAndBorder: false,
      corners: false,
      shadowAndEffects: false,
      motion: true,
      mediaSource: "none",
      resizable: "width",
      rotatable: true,
      acceptsChildren: false,
    },
  },
  {
    type: "free.icon",
    version: 1,
    displayName: "App Icon",
    description: "Linked social or application icon badge",
    icon: "◎",
    category: "interactive",
    capabilities: {
      editableText: false,
      typography: false,
      fillAndBorder: true,
      corners: true,
      shadowAndEffects: true,
      motion: true,
      mediaSource: "icon",
      resizable: "both",
      rotatable: true,
      acceptsChildren: false,
      subParts: ["container", "icon"],
    },
  },
];

// Preserves the exact Blank drawer quick-pick items (including Blank Hero/Navbar/Footer shortcuts)
const BLANK_DRAWER_EXTRA_ITEMS = [
  { type: "blank-hero", icon: "▯", name: "Blank Hero", desc: "Tall empty hero frame" },
  { type: "blank-navbar", icon: "▭", name: "Blank Navbar", desc: "Minimal empty header bar" },
  { type: "blank-footer", icon: "▬", name: "Blank Footer", desc: "Minimal empty footer bar" },
];

const REGISTRY_MAP = new Map<string, ComponentDefinition>(
  BUILTIN_DEFINITIONS.map((def) => [def.type, def])
);

const DEFAULT_FALLBACK_CAPS: ComponentCapabilities = {
  editableText: true,
  typography: true,
  fillAndBorder: true,
  corners: true,
  shadowAndEffects: true,
  motion: true,
  mediaSource: "none",
  resizable: "both",
  rotatable: true,
  acceptsChildren: false,
};

export const ComponentRegistry = {
  get(type: string): ComponentDefinition | undefined {
    return REGISTRY_MAP.get(type);
  },

  has(type: string): boolean {
    return REGISTRY_MAP.has(type);
  },

  listAll(): ComponentDefinition[] {
    return [...BUILTIN_DEFINITIONS];
  },

  listByCategory(category: ComponentCategory): ComponentDefinition[] {
    return BUILTIN_DEFINITIONS.filter((d) => d.category === category);
  },

  getDisplayName(type: string): string {
    const def = REGISTRY_MAP.get(type);
    if (def) return def.displayName;
    return type
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  },

  getCapabilities(type: string): ComponentCapabilities {
    return REGISTRY_MAP.get(type)?.capabilities ?? DEFAULT_FALLBACK_CAPS;
  },

  /**
   * Computes the shared capability intersection for multi-selection inspectors.
   */
  resolveSharedCapabilities(types: string[]): ComponentCapabilities {
    if (types.length === 0) return DEFAULT_FALLBACK_CAPS;
    const caps = types.map((t) => this.getCapabilities(t));
    const mediaSame = caps.every((c) => c.mediaSource === caps[0].mediaSource)
      ? caps[0].mediaSource
      : "none";
    const resizeShared = caps.every((c) => c.resizable === "both")
      ? "both"
      : caps.every((c) => c.resizable !== "none")
        ? "width"
        : "none";

    return {
      editableText: caps.every((c) => c.editableText),
      typography: caps.every((c) => c.typography),
      fillAndBorder: caps.every((c) => c.fillAndBorder),
      corners: caps.every((c) => c.corners),
      shadowAndEffects: caps.every((c) => c.shadowAndEffects),
      motion: caps.every((c) => c.motion),
      mediaSource: mediaSame,
      resizable: resizeShared,
      rotatable: caps.every((c) => c.rotatable),
      acceptsChildren: caps.every((c) => c.acceptsChildren),
    };
  },

  /**
   * Generates the Studio Left Drawer section catalog directly from the canonical registry
   * so section IDs can never drift between drawer UI, factory, and renderer.
   */
  listSectionDrawerCategories(): SectionDrawerCategory[] {
    return DRAWER_GROUPS.map((grp) => {
      const items = BUILTIN_DEFINITIONS.filter(
        (d) => d.category === "section" && d.drawerGroup === grp.id
      ).map((d) => ({
        type: d.type,
        icon: d.icon,
        name: d.displayName,
        desc: d.description,
        ...(d.splitPreset ? { splitPreset: d.splitPreset } : {}),
      }));

      // Preserve existing Blank drawer quick-access entries verbatim
      if (grp.id === "blank") {
        const filteredBlank = items.filter((i) => i.type === "blank-full");
        return {
          ...grp,
          items: [...filteredBlank, ...BLANK_DRAWER_EXTRA_ITEMS],
        };
      }

      return { ...grp, items };
    });
  },
};
