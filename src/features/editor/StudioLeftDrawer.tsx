import { ANIMATION_PRESETS, APP_ICON_CATALOG } from "@/engines/canvas/overrideEngine";
import { FONT_CATALOG, PALETTES } from "@/features/portfolios/palettes";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore, type DrawerPanel } from "@/stores/editorStore";
import type { PaletteKey } from "@/types/template";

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
  const addFreeElement = useEditorStore((s) => s.addFreeElement);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const showToast = useEditorStore((s) => s.showToast);

  const dropFreeEl = (kind: string, extra: Record<string, unknown> = {}) => {
    addFreeElement({
      id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      kind,
      x: 64 + Math.floor(Math.random() * 48),
      y: 80 + Math.floor(Math.random() * 64),
      ...extra,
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
            onClick={() => setActivePanel(item.id)}
          >
            <RailIcon id={item.id} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="tool-drawer">
        {activePanel === "sections" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>Add Sections</h3>
              <p>Expand a category and click any section to add it to your portfolio.</p>
            </div>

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
                        onClick={() => {
                          if (item.splitPreset) {
                            addSplitRowPreset(...item.splitPreset);
                          } else {
                            addSection(item.type);
                          }
                        }}
                      >
                        <span className="cat-icon">{item.icon}</span>
                        <div>
                          <strong>{item.name}</strong>
                          <small>{item.desc}</small>
                        </div>
                      </button>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        )}

        {activePanel === "elements" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>Freeform Elements</h3>
              <p>Click any element to drop it freely onto your portfolio canvas.</p>
            </div>
            <div className="sec-cat-items">
              {[
                { kind: "text", icon: "T", name: "Heading / Text", desc: "Freeform draggable heading or note" },
                { kind: "button", icon: "⬭", name: "CTA Button", desc: "Pill call-to-action button" },
                { kind: "badge", icon: "✦", name: "Status Badge", desc: "Floating availability or tag pill" },
                { kind: "card", icon: "▣", name: "Floating Card", desc: "Editable callout or highlight card" },
                { kind: "image", icon: "🖼", name: "Photo Frame", desc: "Upload and position any image freely" },
                { kind: "divider", icon: "▬", name: "Divider Rule", desc: "Clean horizontal visual separator" },
              ].map((el) => (
                <button
                  key={el.kind}
                  type="button"
                  className="catalog-item"
                  onClick={() => dropFreeEl(el.kind)}
                >
                  <span className="cat-icon">{el.icon}</span>
                  <div>
                    <strong>{el.name}</strong>
                    <small>{el.desc}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activePanel === "icons" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>App &amp; Social Icons</h3>
              <p>Click an icon to drop a draggable social badge onto the canvas.</p>
            </div>
            <div className="sec-cat-items">
              {APP_ICON_CATALOG.map((ic) => (
                <button
                  key={ic.key}
                  type="button"
                  className="catalog-item"
                  onClick={() => dropFreeEl("icon", { appKey: ic.key, href: ic.defaultUrl })}
                >
                  <span
                    className="cat-icon"
                    style={{ background: ic.bg, color: ic.fg, fontSize: "0.75rem" }}
                  >
                    {ic.glyph}
                  </span>
                  <div>
                    <strong>{ic.label}</strong>
                    <small>{ic.defaultUrl}</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activePanel === "animate" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>Element Animations</h3>
              <p>
                {selectedElementIds.length > 0
                  ? `Applying to ${selectedElementIds.length} selected element(s).`
                  : "Select any element on the canvas first, then pick a motion preset."}
              </p>
            </div>
            <div className="sec-cat-items">
              {ANIMATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="catalog-item"
                  onClick={() => {
                    if (selectedElementIds.length === 0) {
                      showToast({
                        pose: "encouraging",
                        tone: "info",
                        title: "Select an element first",
                        message: "Click any heading, card, or badge on the canvas to animate it.",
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
                  <span className="cat-icon">✦</span>
                  <div>
                    <strong>{preset.name}</strong>
                    <small>{preset.category} motion preset</small>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {activePanel === "style" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>Theme &amp; Typography</h3>
              <p>Customize palettes, colors, fonts, surfaces, and layout shell.</p>
            </div>

            <div className="control-group">
              <label className="control-label">Curated Palettes</label>
              <div className="sec-cat-items">
                {(Object.keys(PALETTES) as PaletteKey[]).map((key) => {
                  const pal = PALETTES[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`catalog-item ${paletteKey === key ? "active" : ""}`}
                      onClick={() => applyPalette(key)}
                    >
                      <span
                        className="cat-icon"
                        style={{
                          background: pal.bg,
                          border: `2px solid ${pal.accent}`,
                        }}
                      />
                      <div>
                        <strong>{pal.name}</strong>
                        <small>{pal.isDark ? "Dark theme" : "Light theme"}</small>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Custom Colors</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <label className="select-field">
                  <span>Page BG</span>
                  <input
                    type="color"
                    value={theme.bg}
                    onChange={(e) => updateTheme({ bg: e.target.value }, true)}
                  />
                </label>
                <label className="select-field">
                  <span>Surface</span>
                  <input
                    type="color"
                    value={theme.surface}
                    onChange={(e) => updateTheme({ surface: e.target.value }, true)}
                  />
                </label>
                <label className="select-field">
                  <span>Text</span>
                  <input
                    type="color"
                    value={theme.text}
                    onChange={(e) => updateTheme({ text: e.target.value }, true)}
                  />
                </label>
                <label className="select-field">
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
              <label className="control-label">Typography (28 Fonts)</label>
              <label className="select-field" style={{ marginBottom: 8 }}>
                <span>Heading Font</span>
                <select
                  className="studio-select"
                  value={theme.headingFont}
                  onChange={(e) => updateTheme({ headingFont: e.target.value }, true)}
                >
                  <option value="">Theme Default</option>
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
                  <option value="">Theme Default</option>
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

            <div className="control-group">
              <label className="control-label">Card Surface &amp; Corners</label>
              <div className="segmented-row" style={{ marginBottom: 6 }}>
                {(["hairline", "elevated", "brutal"] as const).map((surf) => (
                  <button
                    key={surf}
                    type="button"
                    className={`seg-btn ${theme.surfaceStyle === surf ? "active" : ""}`}
                    onClick={() => updateTheme({ surfaceStyle: surf }, true)}
                  >
                    {surf}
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

        {activePanel === "templates" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>15 Portfolio Worlds</h3>
              <p>Switch architectures anytime — all sections remain customizable.</p>
            </div>
            <div className="sec-cat-items">
              {TEMPLATE_CATALOG.map((tpl) => {
                const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="catalog-item"
                    onClick={() => applyTemplate(tpl.id)}
                  >
                    <span
                      className="cat-icon"
                      style={{
                        background: pal.bg,
                        border: `2px solid ${pal.accent}`,
                      }}
                    />
                    <div>
                      <strong>{tpl.name}</strong>
                      <small>{tpl.styleBadge}</small>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activePanel === "surprise" && (
          <section className="drawer-section active">
            <div className="drawer-header">
              <h3>Surprise Me ✦</h3>
              <p>Open the guided builder to remix role, palette, and layout.</p>
            </div>
            <button
              type="button"
              className="btn-primary-full"
              onClick={() => openLauncher("surprise")}
            >
              ✦ Open Surprise Wizard
            </button>
          </section>
        )}
      </div>
    </aside>
  );
}
