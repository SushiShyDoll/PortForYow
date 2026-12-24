import { useState, type DragEvent } from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import {
  ANIMATION_PRESETS,
  APP_ICON_LIST,
  resolveAppIconVisual,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import { buildTemplateMiniGraphic } from "@/features/editor/templatePreviewGraphic";
import { getResolvedFonts } from "@/features/editor/themeUtils";
import { FONT_CATALOG, PALETTES } from "@/features/portfolios/palettes";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore, type DrawerPanel } from "@/stores/editorStore";
import type { PaletteKey, PortfolioTemplate } from "@/types/template";

interface SectionCatalogItem {
  type: string;
  icon: string;
  name: string;
  desc: string;
  splitPreset?: [string, string, number, number];
}

interface SectionCategory {
  id: string;
  dot: string;
  label: string;
  defaultOpen?: boolean;
  items: SectionCatalogItem[];
}

const SECTION_CATEGORIES: SectionCategory[] = [
  {
    id: "navbar",
    dot: "☰",
    label: "Navbar",
    defaultOpen: true,
    items: [
      { type: "navbar", icon: "☰", name: "Box Navbar", desc: "Full-width bar, monogram, links & theme switch" },
      { type: "pill-nav", icon: "⬭", name: "Floating Pill Navbar", desc: "Centered avatar pill nav & raised contact CTA" },
      { type: "blank-navbar", icon: "▭", name: "Blank Navbar", desc: "Minimal empty top bar — customize brand, links & CTA" },
    ],
  },
  {
    id: "heroes",
    dot: "✦",
    label: "Heroes & Headers",
    items: [
      { type: "blank-hero", icon: "□", name: "Blank Hero Canvas", desc: "Empty tall hero wireframe — add text, photos & buttons" },
      { type: "terminal-hero", icon: ">_", name: "Terminal CLI Shell", desc: "Interactive Unix prompt, phosphor tabs & bio" },
      { type: "brutal-hero", icon: "■", name: "Neo-Brutalist Zine Hero", desc: "Chunky sticker ribbon, bold offset cards & portrait" },
      { type: "zen-hero", icon: "間", name: "Wabi-Sabi Zen Spread", desc: "Vertical marginalia, hanko stamp & light studies" },
      { type: "cyber-hero", icon: "◈", name: "Cyber-Grid Telemetry HUD", desc: "Coordinate brackets, vector specs & dossier" },
      { type: "deck-hero", icon: "⧉", name: "Card-Deck Gallery Hero", desc: "Split intro, tilted photo deck & logo strip" },
      { type: "bento", icon: "⊞", name: "Bento Grid Dashboard", desc: "Modular asymmetric profile & stat tiles" },
      { type: "dual-hero", icon: "◧", name: "50/50 Dual Split Hero", desc: "Contrast two crafts (e.g. Design + Code)" },
      { type: "broadsheet-hero", icon: "📰", name: "Broadsheet Masthead", desc: "Newspaper masthead & editorial columns" },
      { type: "hero", icon: "✦", name: "Portrait Hero", desc: "Centered/split portrait & typewriter pill" },
    ],
  },
  {
    id: "projects",
    dot: "▣",
    label: "Projects & Galleries",
    items: [
      { type: "polaroid-board", icon: "◫", name: "Polaroid Scrapbook Desk", desc: "Tilted photo prints, masking tape & handwritten notes" },
      { type: "projects", icon: "▣", name: "Project Showcase Cards", desc: "Case study grid with status badges & tags" },
      { type: "masonry", icon: "▦", name: "Masonry Visual Wall", desc: "Staggered gallery for design, 3D & photography" },
      { type: "index-table", icon: "▤", name: "Swiss Archive Directory", desc: "Filterable typographic project index table" },
      { type: "os-desktop", icon: "❖", name: "Retro OS Desktop", desc: "Classic menu bar & windowed portfolio folders" },
    ],
  },
  {
    id: "about",
    dot: "●",
    label: "About & Experience",
    items: [
      { type: "about", icon: "●", name: "About & Story", desc: "Editorial portrait, narrative bio & pull quote" },
      { type: "experience", icon: "⏱", name: "Experience Timeline", desc: "Career history milestones, roles & tags" },
      { type: "services", icon: "◈", name: "Services & Toolbox Split", desc: "Two-column offering breakdown & tool badges" },
    ],
  },
  {
    id: "skills",
    dot: "★",
    label: "Skills & Credentials",
    items: [
      { type: "skills", icon: "★", name: "Skills Index", desc: "Clean numbered or pill capability index" },
      { type: "technologies", icon: "⚙", name: "Technologies Grid", desc: "Stack glyph tiles & proficiency highlights" },
      { type: "certifications", icon: "✓", name: "Certifications", desc: "Awards, licenses & credential cards" },
    ],
  },
  {
    id: "contact",
    dot: "✉",
    label: "Contact, FAQ & Footers",
    items: [
      { type: "faq-split", icon: "?", name: "Interactive FAQ Split", desc: "Expandable accordion Q&A with intro column" },
      { type: "contact", icon: "✉", name: "Contact Section", desc: "Email, location, availability & inquiry CTA" },
      { type: "statement-footer", icon: "▬", name: "Bold Statement Footer", desc: "High-contrast closing band & social links" },
      { type: "blank-footer", icon: "▭", name: "Blank Footer", desc: "Minimal editable bottom bar" },
    ],
  },
  {
    id: "blank",
    dot: "□",
    label: "Blank Sections",
    items: [
      { type: "blank-section", icon: "□", name: "Blank Full Section", desc: "Empty full-width container for free composition" },
      { type: "blank-hero", icon: "▯", name: "Blank Hero", desc: "Tall empty hero frame" },
      { type: "blank-navbar", icon: "▭", name: "Blank Navbar", desc: "Minimal empty header bar" },
      { type: "blank-footer", icon: "▬", name: "Blank Footer", desc: "Minimal empty footer bar" },
    ],
  },
  {
    id: "split",
    dot: "◫",
    label: "Split Rows (Side-by-Side)",
    items: [
      { type: "split-work-about", icon: "◫", name: "Work (60%) + About (40%)", desc: "Two-column projects & bio split row", splitPreset: ["projects", "about", 7, 5] },
      { type: "split-about-skills", icon: "◫", name: "About (50%) + Skills (50%)", desc: "Balanced story & capability columns", splitPreset: ["about", "skills", 6, 6] },
      { type: "split-exp-tech", icon: "◫", name: "Experience (60%) + Tech (40%)", desc: "Timeline paired with stack grid", splitPreset: ["experience", "technologies", 7, 5] },
      { type: "split-faq-contact", icon: "◫", name: "FAQ (50%) + Contact (50%)", desc: "Questions alongside contact card", splitPreset: ["faq-split", "contact", 6, 6] },
    ],
  },
];

function RailIcon({ id }: { id: DrawerPanel }) {
  switch (id) {
    case "sections":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="6" rx="1.5" />
          <rect x="3" y="12" width="18" height="9" rx="1.5" />
        </svg>
      );
    case "elements":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <circle cx="17.5" cy="6.5" r="3.5" />
          <path d="M14 17.5h7M17.5 14v7" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "icons":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      );
    case "animate":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="15" cy="12" r="5" />
          <path d="M3 12h4" />
          <path d="M5 7h3" />
          <path d="M5 17h3" />
        </svg>
      );
    case "style":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <circle cx="9" cy="10" r="1.5" fill="currentColor" />
          <circle cx="15" cy="10" r="1.5" fill="currentColor" />
          <circle cx="12" cy="15" r="1.5" fill="currentColor" />
        </svg>
      );
    case "templates":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      );
    case "surprise":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3Z" />
        </svg>
      );
  }
}

const RAIL_ITEMS: { id: DrawerPanel; label: string }[] = [
  { id: "sections", label: "Sections" },
  { id: "elements", label: "Elements" },
  { id: "icons", label: "Icons" },
  { id: "animate", label: "Animate" },
  { id: "style", label: "Theme" },
  { id: "templates", label: "Templates" },
  { id: "surprise", label: "Surprise" },
];

const TYPOGRAPHY_PAIRINGS = [
  { id: "editorial", label: "Montserrat + Playfair Serif" },
  { id: "atelier", label: "Instrument Serif + Jakarta" },
  { id: "tech", label: "JetBrains Mono + Modern" },
  { id: "expressive", label: "Syne Display + Inter" },
  { id: "warm", label: "Fraunces Serif + Space Grotesk" },
];

const WILDCARD_LAYOUTS = [
  "terminal-cli",
  "brutal-zine",
  "zen-minimal",
  "polaroid-board",
  "cyber-hud",
  "gallery-deck",
  "bento",
  "retro-os",
  "broadsheet",
  "liquid-glass",
  "sidebar",
  "swiss-index",
  "masonry",
  "dual-split",
];

function startDrawerDrag(e: DragEvent, payload: Record<string, unknown>) {
  e.dataTransfer.setData("application/x-pf-drop", JSON.stringify(payload));
  e.dataTransfer.effectAllowed = "copy";
}

export function StudioLeftDrawer() {
  const activePanel = useEditorStore((s) => s.activeDrawerPanel);
  const setActivePanel = useEditorStore((s) => s.setActiveDrawerPanel);
  const addSection = useEditorStore((s) => s.addSection);
  const addSplitRowPreset = useEditorStore((s) => s.addSplitRowPreset);
  const paletteKey = useEditorStore((s) => s.paletteKey);
  const applyPalette = useEditorStore((s) => s.applyPalette);
  const theme = useEditorStore((s) => s.theme);
  const updateTheme = useEditorStore((s) => s.updateTheme);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);
  const openLauncher = useEditorStore((s) => s.openLauncher);
  const generateSurprisePortfolio = useEditorStore((s) => s.generateSurprisePortfolio);
  const addFreeElement = useEditorStore((s) => s.addFreeElement);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const showToast = useEditorStore((s) => s.showToast);

  const [sectionQuery, setSectionQuery] = useState("");
  const [tplFilter, setTplFilter] = useState<"all" | "editorial" | "dev" | "creative">("all");
  const [iconQuery, setIconQuery] = useState("");
  const [iconShape, setIconShape] = useState<IconShape>("circle");
  const [hoverPreview, setHoverPreview] = useState<
    | { kind: "palette"; key: PaletteKey; top: number }
    | { kind: "template"; tpl: PortfolioTemplate; top: number }
    | null
  >(null);

  const calcPreviewTop = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    return Math.max(70, Math.min(window.innerHeight - 250, Math.round(rect.top - 16)));
  };
  const [iconColorMode, setIconColorMode] = useState<IconColorMode>("brand");
  const [iconCat, setIconCat] = useState<string>("all");

  const dropFreeEl = (kind: string, extra: Record<string, unknown> = {}) => {
    const jitter = Math.floor(Math.random() * 48) - 24;
    addFreeElement({
      id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind,
      x: 120 + jitter,
      cx: -24 + jitter,
      y: 120 + Math.floor(Math.random() * 64),
      ...extra,
    });
  };

  const resolvedFonts = getResolvedFonts(theme);
  const headingDefaultName =
    resolvedFonts.heading.split(",")[0]?.trim().replace(/^["']|["']$/g, "") || "Montserrat";
  const bodyDefaultName =
    resolvedFonts.body.split(",")[0]?.trim().replace(/^["']|["']$/g, "") || "Montserrat";

  const filteredSections = sectionQuery.trim()
    ? SECTION_CATEGORIES.flatMap((cat) =>
        cat.items
          .filter(
            (item) =>
              item.name.toLowerCase().includes(sectionQuery.trim().toLowerCase()) ||
              item.desc.toLowerCase().includes(sectionQuery.trim().toLowerCase()) ||
              cat.label.toLowerCase().includes(sectionQuery.trim().toLowerCase())
          )
          .map((item) => ({ ...item, catLabel: cat.label }))
      )
    : null;

  const filteredSidebarTemplates =
    tplFilter === "all"
      ? TEMPLATE_CATALOG
      : TEMPLATE_CATALOG.filter((t) => t.studioCategory === tplFilter);

  const filteredIcons = APP_ICON_LIST.filter((ic) => {
    if (iconCat !== "all" && ic.cat !== iconCat) return false;
    if (iconQuery.trim() && !ic.name.toLowerCase().includes(iconQuery.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const triggerInstantWildcard = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const palKeys = Object.keys(PALETTES) as PaletteKey[];
    generateSurprisePortfolio({
      firstName: "Alex",
      lastName: "Rivera",
      role: pick(["designer", "engineer", "creative", "data", "founder"]),
      color: pick(palKeys),
      layout: pick(WILDCARD_LAYOUTS),
      design: pick(["hairline", "elevated", "brutal"]),
      style: pick(["editorial", "atelier", "tech"]),
    });
  };

  return (
    <aside className="left-panel" id="leftPanel" aria-label="Studio tools">
      <nav className="tool-rail" aria-label="Tool categories">
        {RAIL_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`rail-btn ${activePanel === item.id ? "active" : ""}`}
            onClick={() => {
              setHoverPreview(null);
              setActivePanel(item.id);
            }}
          >
            <RailIcon id={item.id} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="tool-drawer">
        {/* 1. SECTIONS */}
        {activePanel === "sections" && (
          <section className="drawer-section active">
            <div className="drawer-header" style={{ marginBottom: 10 }}>
              <h3>Add Sections</h3>
              <p>Click to append or drag directly onto your page.</p>
            </div>

            <div className="control-group" style={{ marginBottom: 12 }}>
              <input
                type="search"
                className="text-input"
                placeholder="Search navbar, hero, bento, contact..."
                aria-label="Search sections"
                value={sectionQuery}
                onChange={(e) => setSectionQuery(e.target.value)}
              />
            </div>

            {filteredSections ? (
              <div className="sec-cat-items">
                {filteredSections.length === 0 ? (
                  <p style={{ fontSize: "0.78rem", color: "var(--ui-soft)", padding: "12px 4px" }}>
                    No sections match &ldquo;{sectionQuery}&rdquo;.
                  </p>
                ) : (
                  filteredSections.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      className="catalog-item"
                      draggable
                      onDragStart={(e) =>
                        startDrawerDrag(
                          e,
                          item.splitPreset
                            ? { dropType: "split", splitPreset: item.splitPreset }
                            : { dropType: "section", sectionType: item.type }
                        )
                      }
                      onClick={() => {
                        if (item.splitPreset) addSplitRowPreset(...item.splitPreset);
                        else addSection(item.type);
                      }}
                    >
                      <span className="cat-icon">{item.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{item.name}</strong>
                        <small>{item.desc}</small>
                      </div>
                      <span aria-hidden="true" style={{ opacity: 0.35, fontSize: "0.8rem" }}>⋮⋮</span>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div className="section-categories">
                {SECTION_CATEGORIES.map((cat) => (
                  <details key={cat.id} className="sec-cat-group" open={cat.defaultOpen}>
                    <summary className="sec-cat-summary">
                      <span className="sec-cat-left">
                        <span className="sec-cat-dot">{cat.dot}</span>
                        <span>{cat.label}</span>
                      </span>
                      <span className="sec-cat-right">
                        <span className="sec-cat-count">{cat.items.length}</span>
                        <span className="sec-cat-chev">▾</span>
                      </span>
                    </summary>
                    <div className="sec-cat-items">
                      {cat.items.map((item) => (
                        <button
                          key={item.type}
                          type="button"
                          className="catalog-item"
                          draggable
                          onDragStart={(e) =>
                            startDrawerDrag(
                              e,
                              item.splitPreset
                                ? { dropType: "split", splitPreset: item.splitPreset }
                                : { dropType: "section", sectionType: item.type }
                            )
                          }
                          onClick={() => {
                            if (item.splitPreset) addSplitRowPreset(...item.splitPreset);
                            else addSection(item.type);
                          }}
                        >
                          <span className="cat-icon">{item.icon}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <strong>{item.name}</strong>
                            <small>{item.desc}</small>
                          </div>
                          <span aria-hidden="true" style={{ opacity: 0.35, fontSize: "0.8rem" }}>⋮⋮</span>
                        </button>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 2. ELEMENTS (Grouped cleanly into Text & Actions vs Blocks & Media with Monochrome SVGs) */}
        {activePanel === "elements" && (
          <section className="drawer-section active">
            <div className="drawer-header" style={{ marginBottom: 12 }}>
              <h3>Elements</h3>
              <p>Click or drag anywhere onto your canvas to place freely.</p>
            </div>

            <div className="control-group" style={{ marginBottom: 14 }}>
              <label className="control-label">Text &amp; Actions</label>
              <div className="sec-cat-items">
                {[
                  {
                    kind: "text",
                    name: "Heading / Text",
                    desc: "Draggable title, subtitle, or short note",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>',
                  },
                  {
                    kind: "button",
                    name: "Action Button",
                    desc: "Pill call-to-action button",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="10" rx="5"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
                  },
                  {
                    kind: "badge",
                    name: "Status Pill",
                    desc: "Availability tag or role label",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="8" width="18" height="8" rx="4"/><circle cx="7.5" cy="12" r="1.5" fill="currentColor"/></svg>',
                  },
                ].map((el) => (
                  <button
                    key={el.kind}
                    type="button"
                    className="catalog-item"
                    draggable
                    onDragStart={(e) => startDrawerDrag(e, { dropType: "free", kind: el.kind })}
                    onClick={() => dropFreeEl(el.kind)}
                  >
                    <span
                      className="cat-icon"
                      style={{ display: "grid", placeItems: "center" }}
                      dangerouslySetInnerHTML={{ __html: el.svg }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{el.name}</strong>
                      <small>{el.desc}</small>
                    </div>
                    <span aria-hidden="true" style={{ opacity: 0.35, fontSize: "0.8rem" }}>⋮⋮</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Blocks &amp; Media</label>
              <div className="sec-cat-items">
                {[
                  {
                    kind: "card",
                    name: "Content Card",
                    desc: "Editable box with heading and description",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="7" y1="9" x2="15" y2="9"/><line x1="7" y1="13" x2="17" y2="13"/></svg>',
                  },
                  {
                    kind: "image",
                    name: "Photo Upload",
                    desc: "Upload and place any PNG, JPG, or SVG",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
                  },
                  {
                    kind: "divider",
                    name: "Divider Line",
                    desc: "Minimal horizontal separator rule",
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="12" x2="21" y2="12"/></svg>',
                  },
                ].map((el) => (
                  <button
                    key={el.kind}
                    type="button"
                    className="catalog-item"
                    draggable
                    onDragStart={(e) => startDrawerDrag(e, { dropType: "free", kind: el.kind })}
                    onClick={() => dropFreeEl(el.kind)}
                  >
                    <span
                      className="cat-icon"
                      style={{ display: "grid", placeItems: "center" }}
                      dangerouslySetInnerHTML={{ __html: el.svg }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{el.name}</strong>
                      <small>{el.desc}</small>
                    </div>
                    <span aria-hidden="true" style={{ opacity: 0.35, fontSize: "0.8rem" }}>⋮⋮</span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 3. ICONS (Brand & Social + UI Vector Icons, Compact Controls) */}
        {activePanel === "icons" && (
          <section className="drawer-section active" id="panel-icons">
            <div className="drawer-header" style={{ marginBottom: 8 }}>
              <h3>Icons</h3>
              <p>Brand, social &amp; UI vector icons — drag or click to place.</p>
            </div>

            <div className="control-group" style={{ marginBottom: 8 }}>
              <input
                type="search"
                className="text-input"
                placeholder="Search GitHub, Figma, Sparkles, Mail..."
                aria-label="Search icons"
                value={iconQuery}
                onChange={(e) => setIconQuery(e.target.value)}
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 6,
                padding: 8,
                borderRadius: 8,
                background: "var(--ui-panel-alt)",
                border: "1px solid var(--ui-border)",
                marginBottom: 10,
              }}
            >
              <div className="segmented-row">
                <button
                  type="button"
                  className={`seg-btn ${iconColorMode === "brand" ? "active" : ""}`}
                  style={{ padding: "5px 8px", fontSize: "0.72rem" }}
                  onClick={() => setIconColorMode("brand")}
                >
                  Natural
                </button>
                <button
                  type="button"
                  className={`seg-btn ${iconColorMode === "mono" ? "active" : ""}`}
                  style={{ padding: "5px 8px", fontSize: "0.72rem" }}
                  onClick={() => setIconColorMode("mono")}
                >
                  Monochrome
                </button>
              </div>
              <div className="segmented-row" id="iconDefaultStyleGroup">
                {(
                  [
                    { id: "circle", label: "Circle" },
                    { id: "rounded", label: "Square" },
                    { id: "pill", label: "Pill" },
                    { id: "bare", label: "Bare" },
                  ] as const
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    className={`seg-btn ${iconShape === sh.id ? "active" : ""}`}
                    onClick={() => setIconShape(sh.id)}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="icon-cat-tabs">
              {[
                { id: "all", label: "All" },
                { id: "ui", label: "UI Icons" },
                { id: "social", label: "Social" },
                { id: "dev", label: "Dev" },
                { id: "creative", label: "Creative" },
                { id: "contact", label: "Contact" },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`icon-cat-chip ${iconCat === c.id ? "active" : ""}`}
                  onClick={() => setIconCat(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="icon-catalog-grid">
              {filteredIcons.map((ic) => {
                const vis = resolveAppIconVisual(ic, iconShape, iconColorMode);
                const dropProps = {
                  appKey: ic.key,
                  href: ic.placeholder,
                  iconShape,
                  iconColorMode,
                  iconSize: 48,
                  label: ic.name,
                };
                return (
                  <button
                    key={ic.key}
                    type="button"
                    className="icon-pick-btn"
                    title={`Drag or click to add ${ic.name}`}
                    draggable
                    onDragStart={(e) =>
                      startDrawerDrag(e, { dropType: "free", kind: "icon", props: dropProps })
                    }
                    onClick={() => dropFreeEl("icon", dropProps)}
                  >
                    <span
                      className="icon-pick-glyph"
                      style={{
                        background: iconShape === "bare" ? "transparent" : vis.bg,
                        color: vis.fg,
                        border: iconShape === "bare" ? "none" : vis.border,
                        borderRadius: iconShape === "circle" ? "50%" : "10px",
                      }}
                      dangerouslySetInnerHTML={{ __html: vis.svg }}
                    />
                    <span>{ic.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. ANIMATE (Grouped cleanly by Entrance vs Emphasis) */}
        {activePanel === "animate" && (
          <section className="drawer-section active" id="panel-animate">
            <div className="drawer-header" style={{ marginBottom: 12 }}>
              <h3>Motion &amp; Animations</h3>
              <p>Click any component on your canvas, then pick a motion preset below.</p>
            </div>

            {(["Entrance", "Emphasis"] as const).map((group) => {
              const items = ANIMATION_PRESETS.filter(
                (p) => p.category === group && p.id !== "none"
              );
              return (
                <div key={group} className="control-group" style={{ marginBottom: 14 }}>
                  <label className="control-label">
                    {group === "Entrance" ? "Entrance Effects" : "Continuous Motion"}
                  </label>
                  <div className="sec-cat-items">
                    {items.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        className="catalog-item"
                        onClick={() => {
                          if (selectedElementIds.length === 0) {
                            showToast({
                              pose: "encouraging",
                              tone: "info",
                              title: "Select a component first",
                              message: "Click any component on the canvas or in the right Component Tree.",
                            });
                            return;
                          }
                          selectedElementIds.forEach((id, idx) => {
                            setElementOverride(
                              id,
                              { anim: { name: preset.id, duration: 0.7, delay: 0 } },
                              idx === selectedElementIds.length - 1
                            );
                          });
                        }}
                      >
                        <span className="cat-icon" style={{ display: "grid", placeItems: "center" }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="15" cy="12" r="5" />
                            <path d="M2 12h6M5 8h3M5 16h3" />
                          </svg>
                        </span>
                        <div>
                          <strong>{preset.name}</strong>
                          <small>{group === "Entrance" ? "Plays on reveal" : "Subtle ambient motion"}</small>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {selectedElementIds.length > 0 && (
              <button
                type="button"
                className="btn-secondary-full"
                onClick={() => {
                  selectedElementIds.forEach((id, idx) => {
                    setElementOverride(id, { anim: { name: "none" } }, idx === selectedElementIds.length - 1);
                  });
                }}
              >
                Remove Animation
              </button>
            )}
          </section>
        )}

        {/* 5. THEME & STYLING (Clear, Readable Sections + Full Palette Names + Actual Fonts) */}
        {activePanel === "style" && (
          <section className="drawer-section active" id="panel-style">
            <div className="drawer-header" style={{ marginBottom: 12 }}>
              <h3>Theme &amp; Styling</h3>
              <p>Customize your site layout, colors, fonts, and card finish.</p>
            </div>

            <div className="control-group">
              <label className="control-label">1. Page Layout</label>
              <div className="segmented-row">
                <button
                  type="button"
                  className={`seg-btn ${theme.shell === "standard" ? "active" : ""}`}
                  onClick={() => updateTheme({ shell: "standard" }, true)}
                >
                  Top-Down
                </button>
                <button
                  type="button"
                  className={`seg-btn ${theme.shell === "sidebar" ? "active" : ""}`}
                  onClick={() => updateTheme({ shell: "sidebar" }, true)}
                >
                  Sticky Sidebar
                </button>
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">2. Color Palettes (Hover to preview)</label>
              <div
                className="mini-swatches"
                onMouseLeave={() => setHoverPreview(null)}
              >
                {(Object.keys(PALETTES) as PaletteKey[]).map((key) => {
                  const pal = PALETTES[key];
                  const isActive = paletteKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`mini-pal-btn ${isActive ? "active" : ""}`}
                      style={
                        isActive
                          ? {
                              borderColor: "#1E2226",
                              background: "#FFFFFF",
                              boxShadow: "0 0 0 1px #1E2226",
                            }
                          : undefined
                      }
                      onMouseEnter={(e) =>
                        setHoverPreview({ kind: "palette", key, top: calcPreviewTop(e.currentTarget) })
                      }
                      onFocus={(e) =>
                        setHoverPreview({ kind: "palette", key, top: calcPreviewTop(e.currentTarget) })
                      }
                      onBlur={() => setHoverPreview(null)}
                      onClick={() => applyPalette(key)}
                    >
                      <span className="mini-pal-dots" style={{ flexShrink: 0 }}>
                        <i style={{ background: pal.bg }} />
                        <i style={{ background: pal.text }} />
                        <i style={{ background: pal.accent }} />
                      </span>
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontSize: "0.71rem",
                        }}
                        title={pal.name}
                      >
                        {pal.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">3. Custom Colors</label>
              <div className="color-pickers-row">
                <label className="color-field">
                  <span>Page</span>
                  <input
                    type="color"
                    value={theme.bg}
                    onChange={(e) => updateTheme({ bg: e.target.value }, true)}
                  />
                </label>
                <label className="color-field">
                  <span>Card</span>
                  <input
                    type="color"
                    value={theme.surface}
                    onChange={(e) => updateTheme({ surface: e.target.value }, true)}
                  />
                </label>
                <label className="color-field">
                  <span>Text</span>
                  <input
                    type="color"
                    value={theme.text}
                    onChange={(e) => updateTheme({ text: e.target.value }, true)}
                  />
                </label>
                <label className="color-field">
                  <span>Accent</span>
                  <input
                    type="color"
                    value={theme.accent}
                    onChange={(e) => updateTheme({ accent: e.target.value }, true)}
                  />
                </label>
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">4. Typography</label>
              <div className="segmented-col" style={{ marginBottom: 10 }}>
                {TYPOGRAPHY_PAIRINGS.map((pair) => (
                  <button
                    key={pair.id}
                    type="button"
                    className={`seg-btn ${theme.font === pair.id ? "active" : ""}`}
                    onClick={() =>
                      updateTheme({ font: pair.id, headingFont: "", bodyFont: "" }, true)
                    }
                  >
                    {pair.label}
                  </button>
                ))}
              </div>
              <div className="font-select-stack">
                <label className="select-field">
                  <span>Heading Font</span>
                  <select
                    className="studio-select"
                    value={theme.headingFont}
                    onChange={(e) => updateTheme({ headingFont: e.target.value }, true)}
                  >
                    <option value="">{headingDefaultName} (Pairing)</option>
                    {FONT_CATALOG.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.fonts.map((f) => (
                          <option key={f.name} value={f.value}>
                            {f.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <label className="select-field">
                  <span>Body Font</span>
                  <select
                    className="studio-select"
                    value={theme.bodyFont}
                    onChange={(e) => updateTheme({ bodyFont: e.target.value }, true)}
                  >
                    <option value="">{bodyDefaultName} (Pairing)</option>
                    {FONT_CATALOG.map((grp) => (
                      <optgroup key={grp.group} label={grp.group}>
                        {grp.fonts.map((f) => (
                          <option key={f.name} value={f.value}>
                            {f.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">5. Card Surface &amp; Corners</label>
              <div className="segmented-col" style={{ marginBottom: 10 }}>
                {[
                  { id: "hairline", label: "Clean Hairline Borders" },
                  { id: "elevated", label: "Soft Drop Shadow Cards" },
                  { id: "glass", label: "Frosted Liquid Glass" },
                  { id: "brutal", label: "Neo-Brutalist Hard Offset" },
                ].map((surf) => (
                  <button
                    key={surf.id}
                    type="button"
                    className={`seg-btn ${theme.surfaceStyle === surf.id ? "active" : ""}`}
                    onClick={() => updateTheme({ surfaceStyle: surf.id }, true)}
                  >
                    {surf.label}
                  </button>
                ))}
              </div>
              <div className="segmented-row">
                {[
                  { label: "Sharp", val: "6px" },
                  { label: "Smooth", val: "20px" },
                  { label: "Soft", val: "32px" },
                ].map((r) => (
                  <button
                    key={r.val}
                    type="button"
                    className={`seg-btn ${theme.radius === r.val ? "active" : ""}`}
                    onClick={() => updateTheme({ radius: r.val }, true)}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 6. READY-MADE TEMPLATES (With Quick Filter + Hover Preview Box) */}
        {activePanel === "templates" && (
          <section className="drawer-section active" id="panel-templates">
            <div className="drawer-header" style={{ marginBottom: 10 }}>
              <h3>Ready-Made Templates</h3>
              <p>Hover any template to preview, or click to load.</p>
            </div>
            <div className="drawer-mascot-banner">
              <MeyuMascot pose="presenting" width="52px" height="52px" shadow="subtle" decorative />
              <span>
                <strong>Meyu&apos;s Picks:</strong> Every starter is fully editable once loaded.
              </span>
            </div>
            <div className="icon-cat-tabs" style={{ marginTop: 10 }}>
              {(
                [
                  { id: "all", label: "All (15)" },
                  { id: "editorial", label: "Editorial" },
                  { id: "dev", label: "Tech" },
                  { id: "creative", label: "Creative" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`icon-cat-chip ${tplFilter === f.id ? "active" : ""}`}
                  onClick={() => setTplFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div
              className="sidebar-templates"
              onMouseLeave={() => setHoverPreview(null)}
            >
              {filteredSidebarTemplates.map((tpl) => {
                const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="side-tpl-card"
                    onMouseEnter={(e) =>
                      setHoverPreview({ kind: "template", tpl, top: calcPreviewTop(e.currentTarget) })
                    }
                    onFocus={(e) =>
                      setHoverPreview({ kind: "template", tpl, top: calcPreviewTop(e.currentTarget) })
                    }
                    onBlur={() => setHoverPreview(null)}
                    onClick={() => applyTemplate(tpl.id)}
                  >
                    <div className="side-tpl-top">
                      <strong>{tpl.name}</strong>
                      <span className="mini-pal-dots">
                        <i style={{ background: pal.bg }} />
                        <i style={{ background: pal.text }} />
                        <i style={{ background: pal.accent }} />
                      </span>
                    </div>
                    <small>{tpl.styleBadge}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. SURPRISE ME (Matches Image 9) */}
        {activePanel === "surprise" && (
          <section className="drawer-section active" id="panel-surprise">
            <div className="drawer-header">
              <h3>Surprise Me ✦</h3>
              <p>Generate a tailored multi-section portfolio from your style preferences.</p>
            </div>
            <div className="surprise-side-card">
              <div className="surprise-side-mascot">
                <MeyuMascot
                  pose="encouraging"
                  width="76px"
                  height="76px"
                  animation="breathe"
                  shadow="subtle"
                  decorative
                />
              </div>
              <p>
                Pick your preferred color mood, layout style, theme, and typography — or trigger an
                instant creative remix.
              </p>
              <button
                type="button"
                className="btn-primary-full"
                onClick={() => openLauncher("surprise")}
              >
                Open Preference Wizard ✦
              </button>
              <button
                type="button"
                className="btn-secondary-full"
                onClick={triggerInstantWildcard}
              >
                Instant Wildcard Portfolio
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Floating Hover Preview Box for Theme Presets & Templates */}
      {hoverPreview && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            left: 344,
            top: hoverPreview.top,
            width: 268,
            background: "#FFFFFF",
            border: "1px solid rgba(30, 34, 38, 0.14)",
            borderRadius: 12,
            padding: 12,
            boxShadow: "0 20px 44px -14px rgba(15, 23, 42, 0.28)",
            pointerEvents: "none",
            zIndex: 260,
          }}
        >
          {hoverPreview.kind === "palette" ? (() => {
            const pal = PALETTES[hoverPreview.key];
            return (
              <div>
                <div
                  style={{
                    background: pal.bg,
                    color: pal.text,
                    borderRadius: 8,
                    padding: 12,
                    border: "1px solid rgba(128,128,128,0.2)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        opacity: 0.72,
                      }}
                    >
                      {pal.isDark ? "DARK PALETTE" : "LIGHT PALETTE"}
                    </span>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: 999,
                        background: pal.accent,
                        color: pal.isDark && pal.accent === "#E5E2DF" ? "#111" : "#FFF",
                      }}
                    >
                      CTA
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 800,
                      lineHeight: 1.15,
                      marginBottom: 4,
                    }}
                  >
                    <span style={{ color: pal.firstName }}>Alex</span> Rivera
                  </div>
                  <div style={{ fontSize: 10, color: pal.muted, marginBottom: 10 }}>
                    Visual portfolio color preview
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <div
                      style={{
                        background: pal.surface,
                        borderRadius: 6,
                        padding: 8,
                        border: "1px solid rgba(128,128,128,0.22)",
                      }}
                    >
                      <div style={{ height: 5, width: "68%", borderRadius: 3, background: pal.text, opacity: 0.85, marginBottom: 4 }} />
                      <div style={{ height: 4, width: "45%", borderRadius: 3, background: pal.muted, opacity: 0.6 }} />
                    </div>
                    <div
                      style={{
                        background: pal.surface,
                        borderRadius: 6,
                        padding: 8,
                        border: "1px solid rgba(128,128,128,0.22)",
                      }}
                    >
                      <div style={{ height: 5, width: "55%", borderRadius: 3, background: pal.accent, marginBottom: 4 }} />
                      <div style={{ height: 4, width: "75%", borderRadius: 3, background: pal.muted, opacity: 0.55 }} />
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: 9,
                  }}
                >
                  <strong style={{ fontSize: 12, color: "#1E2226" }}>{pal.name}</strong>
                  <span style={{ display: "inline-flex", gap: 4 }}>
                    {[pal.bg, pal.surface, pal.text, pal.accent].map((hex, i) => (
                      <i
                        key={i}
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          background: hex,
                          border: "1px solid rgba(30,34,38,0.22)",
                          display: "inline-block",
                        }}
                      />
                    ))}
                  </span>
                </div>
              </div>
            );
          })() : (() => {
            const { tpl } = hoverPreview;
            const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
            return (
              <div>
                <div
                  className="mtpl-preview"
                  style={{
                    background: pal.bg,
                    color: pal.text,
                    height: 132,
                    marginBottom: 10,
                  }}
                >
                  <div className="mtpl-meta">
                    <span>{tpl.styleBadge}</span>
                    <span>{pal.isDark ? "DARK" : "LIGHT"}</span>
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", flex: 1 }}
                    dangerouslySetInnerHTML={{ __html: buildTemplateMiniGraphic(tpl, pal) }}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div>
                    <strong style={{ display: "block", fontSize: 12.5, color: "#1E2226" }}>{tpl.name}</strong>
                    <small style={{ fontSize: 11, color: "#64748B" }}>
                      {tpl.persona.firstName} {tpl.persona.lastName} · {tpl.persona.roleTitle}
                    </small>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </aside>
  );
}
