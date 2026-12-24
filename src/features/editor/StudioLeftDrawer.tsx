import { ANIMATION_PRESETS, APP_ICON_CATALOG } from "@/engines/canvas/overrideEngine";
import { FONT_CATALOG, PALETTES } from "@/features/portfolios/palettes";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore, type DrawerPanel } from "@/stores/editorStore";
import type { PaletteKey } from "@/types/template";

const SECTION_GROUPS = [
  {
    label: "Navigation",
    items: [
      { type: "navbar", name: "Navigation Bar" },
      { type: "pill-nav", name: "Floating Pill Nav" },
    ],
  },
  {
    label: "Heroes & Headers",
    items: [
      { type: "hero", name: "Hero Identity" },
      { type: "dual-hero", name: "50/50 Dual Split Hero" },
      { type: "deck-hero", name: "Kinetic Card Deck" },
      { type: "terminal-hero", name: "Terminal CLI Shell" },
      { type: "brutal-hero", name: "Neo-Brutalist Zine" },
      { type: "zen-hero", name: "Wabi-Sabi Zen Spread" },
      { type: "cyber-hero", name: "Cyber-Grid HUD" },
      { type: "broadsheet-header", name: "Broadsheet Masthead" },
      { type: "os-desktop", name: "Retro Desktop OS" },
      { type: "aurora-bento", name: "Liquid Glass Aurora" },
    ],
  },
  {
    label: "Projects & Galleries",
    items: [
      { type: "projects", name: "Projects Showcase" },
      { type: "bento", name: "Bento Grid Hub" },
      { type: "masonry", name: "Masonry Visual Wall" },
      { type: "polaroid-board", name: "Polaroid Scrapbook" },
      { type: "index-table", name: "Swiss Project Index" },
    ],
  },
  {
    label: "About, Skills & Contact",
    items: [
      { type: "about", name: "About Me" },
      { type: "experience", name: "Experience Timeline" },
      { type: "skills", name: "Skills Index" },
      { type: "technologies", name: "Technologies Grid" },
      { type: "certifications", name: "Certifications" },
      { type: "faq", name: "FAQ Accordion" },
      { type: "contact", name: "Contact Me" },
      { type: "statement-footer", name: "Statement Footer" },
    ],
  },
];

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
    <aside className="left-panel" aria-label="Studio tools">
      <nav className="tool-rail" aria-label="Tool categories">
        {RAIL_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`rail-btn ${activePanel === item.id ? "active" : ""}`}
            onClick={() => setActivePanel(item.id)}
          >
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="tool-drawer">
        {activePanel === "sections" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>Add Sections</h3>
              <p>Click any section to append it to your portfolio canvas.</p>
            </div>

            <div style={{ marginBottom: 14 }}>
              <button
                type="button"
                className="btn-topbar"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => addSplitRowPreset("projects", "about", 7, 5)}
              >
                + Add Side-by-Side Split Row
              </button>
            </div>

            {SECTION_GROUPS.map((grp) => (
              <div key={grp.label} style={{ marginBottom: 14 }}>
                <h4 className="drawer-cat-title">{grp.label}</h4>
                <div className="drawer-btn-grid">
                  {grp.items.map((sec) => (
                    <button
                      key={sec.type}
                      type="button"
                      className="sec-add-btn"
                      onClick={() => addSection(sec.type)}
                    >
                      <span>+ {sec.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activePanel === "style" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>Theme &amp; Typography</h3>
              <p>Customize palettes, colors, fonts, surfaces, and layout shell.</p>
            </div>

            <h4 className="drawer-cat-title">Curated Palettes</h4>
            <div className="side-palette-grid">
              {(Object.keys(PALETTES) as PaletteKey[]).map((key) => {
                const pal = PALETTES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    className={`palette-chip ${paletteKey === key ? "active" : ""}`}
                    onClick={() => applyPalette(key)}
                  >
                    <span
                      className="pal-dot"
                      style={{ background: pal.bg, borderColor: pal.accent }}
                    />
                    <span>{pal.name}</span>
                  </button>
                );
              })}
            </div>

            <h4 className="drawer-cat-title" style={{ marginTop: 14 }}>
              Custom Colors
            </h4>
            <div className="color-pick-grid">
              <label className="insp-field">
                <span>Page BG</span>
                <input
                  type="color"
                  value={theme.bg}
                  onChange={(e) => updateTheme({ bg: e.target.value }, true)}
                />
              </label>
              <label className="insp-field">
                <span>Surface</span>
                <input
                  type="color"
                  value={theme.surface}
                  onChange={(e) => updateTheme({ surface: e.target.value }, true)}
                />
              </label>
              <label className="insp-field">
                <span>Text</span>
                <input
                  type="color"
                  value={theme.text}
                  onChange={(e) => updateTheme({ text: e.target.value }, true)}
                />
              </label>
              <label className="insp-field">
                <span>Accent</span>
                <input
                  type="color"
                  value={theme.accent}
                  onChange={(e) => updateTheme({ accent: e.target.value }, true)}
                />
              </label>
            </div>

            <h4 className="drawer-cat-title" style={{ marginTop: 14 }}>
              Typography (28 Curated Fonts)
            </h4>
            <label className="insp-field">
              <span>Heading Font</span>
              <select
                className="insp-select"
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

            <label className="insp-field" style={{ marginTop: 8 }}>
              <span>Body Font</span>
              <select
                className="insp-select"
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

            <h4 className="drawer-cat-title" style={{ marginTop: 14 }}>
              Card Surface &amp; Corners
            </h4>
            <div className="seg-group">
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
            <div className="seg-group" style={{ marginTop: 6 }}>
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
        )}

        {activePanel === "templates" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>15 Portfolio Worlds</h3>
              <p>Switch architectures anytime — all sections remain customizable.</p>
            </div>
            <div className="side-tpl-list">
              {TEMPLATE_CATALOG.map((tpl) => {
                const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="side-tpl-btn"
                    onClick={() => applyTemplate(tpl.id)}
                  >
                    <span
                      className="pal-dot"
                      style={{ background: pal.bg, borderColor: pal.accent }}
                    />
                    <span>
                      <strong>{tpl.name}</strong>
                      <small style={{ display: "block", opacity: 0.7 }}>{tpl.styleBadge}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activePanel === "surprise" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>Surprise Me ✦</h3>
              <p>Open the guided builder to remix role, palette, and layout.</p>
            </div>
            <button
              type="button"
              className="btn-deploy"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => openLauncher("surprise")}
            >
              ✦ Open Surprise Wizard
            </button>
          </div>
        )}

        {activePanel === "elements" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>Freeform Elements</h3>
              <p>Drop draggable elements anywhere on your portfolio canvas.</p>
            </div>
            <div className="drawer-btn-grid">
              {[
                { kind: "text", label: "Heading / Text" },
                { kind: "button", label: "CTA Button" },
                { kind: "badge", label: "Status Badge" },
                { kind: "card", label: "Floating Card" },
                { kind: "image", label: "Photo Frame" },
                { kind: "divider", label: "Divider Rule" },
              ].map((el) => (
                <button
                  key={el.kind}
                  type="button"
                  className="sec-add-btn"
                  onClick={() => dropFreeEl(el.kind)}
                >
                  <span>+ {el.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activePanel === "icons" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>App &amp; Social Icons</h3>
              <p>Click an icon to drop a draggable social badge onto the canvas.</p>
            </div>
            <div className="drawer-btn-grid">
              {APP_ICON_CATALOG.map((ic) => (
                <button
                  key={ic.key}
                  type="button"
                  className="sec-add-btn"
                  onClick={() => dropFreeEl("icon", { appKey: ic.key, href: ic.defaultUrl })}
                >
                  <span>
                    {ic.glyph} · {ic.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activePanel === "animate" && (
          <div className="drawer-panel active">
            <div className="drawer-head">
              <h3>Element Animations</h3>
              <p>
                {selectedElementIds.length > 0
                  ? `Applying to ${selectedElementIds.length} selected element(s).`
                  : "Select any element on the canvas first, then pick a motion preset."}
              </p>
            </div>
            <div className="drawer-btn-grid">
              {ANIMATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="sec-add-btn"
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
                  <span>
                    ✦ {preset.name} <small style={{ opacity: 0.65 }}>({preset.category})</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
