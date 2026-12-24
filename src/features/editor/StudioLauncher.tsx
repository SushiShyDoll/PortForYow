import { useState } from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import { PALETTES } from "@/features/portfolios/palettes";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore, type SurpriseInput } from "@/stores/editorStore";
import type { PaletteKey } from "@/types/template";

const CATEGORIES = [
  { id: "all", label: "All Templates" },
  { id: "editorial", label: "Editorial & Minimal" },
  { id: "dev", label: "Engineering & Tech" },
  { id: "creative", label: "Creative & Bold" },
];

const SURPRISE_ROLES = [
  { id: "designer", label: "Designer" },
  { id: "engineer", label: "Software Engineer" },
  { id: "creative", label: "Creative / Visual" },
  { id: "data", label: "Data & AI" },
  { id: "founder", label: "Founder / PM" },
];

const SURPRISE_LAYOUTS = [
  { id: "terminal-cli", label: "Terminal CLI Shell" },
  { id: "brutal-zine", label: "Neo-Brutalist Zine" },
  { id: "zen-minimal", label: "Wabi-Sabi Zen" },
  { id: "polaroid-board", label: "Polaroid Scrapbook" },
  { id: "cyber-hud", label: "Cyber-Grid HUD" },
  { id: "gallery-deck", label: "Kinetic Gallery" },
  { id: "bento", label: "Bento Grid" },
  { id: "retro-os", label: "Retro Desktop OS" },
  { id: "broadsheet", label: "Editorial Broadsheet" },
  { id: "liquid-glass", label: "Liquid Glass Aurora" },
  { id: "sidebar", label: "Sticky Sidebar" },
  { id: "swiss-index", label: "Swiss Index" },
  { id: "masonry", label: "Masonry Visual Wall" },
  { id: "dual-split", label: "Dual 50/50 Split" },
];

const SURPRISE_COLORS: PaletteKey[] = [
  "noir",
  "ivory",
  "midnight",
  "atelier",
  "botanical",
  "crimson",
  "terminal",
  "brutal",
  "wabi",
  "cyber",
];

export function StudioLauncher() {
  const launcherOpen = useEditorStore((s) => s.launcherOpen);
  const launcherScreen = useEditorStore((s) => s.launcherScreen);
  const openLauncher = useEditorStore((s) => s.openLauncher);
  const closeLauncher = useEditorStore((s) => s.closeLauncher);
  const startFromBlank = useEditorStore((s) => s.startFromBlank);
  const applyTemplate = useEditorStore((s) => s.applyTemplate);
  const generateSurprisePortfolio = useEditorStore((s) => s.generateSurprisePortfolio);

  const [tplCategory, setTplCategory] = useState("all");
  const [firstName, setFirstName] = useState("Alex");
  const [lastName, setLastName] = useState("Rivera");
  const [role, setRole] = useState("designer");
  const [color, setColor] = useState<PaletteKey>("atelier");
  const [layout, setLayout] = useState("gallery-deck");
  const [design, setDesign] = useState("hairline");
  const [style, setStyle] = useState("atelier");

  if (!launcherOpen) return null;

  const filteredTemplates =
    tplCategory === "all"
      ? TEMPLATE_CATALOG
      : TEMPLATE_CATALOG.filter(
          (t) => t.studioCategory === tplCategory || t.disciplines.includes(tplCategory)
        );

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setRole(pick(SURPRISE_ROLES).id);
    setColor(pick(SURPRISE_COLORS));
    setLayout(pick(SURPRISE_LAYOUTS).id);
    setDesign(pick(["hairline", "elevated", "brutal"]));
    setStyle(pick(["editorial", "atelier", "tech"]));
  };

  const handleBuildSurprise = () => {
    const payload: SurpriseInput = {
      firstName,
      lastName,
      role,
      color,
      layout,
      design,
      style,
    };
    generateSurprisePortfolio(payload);
  };

  return (
    <div
      className="modal-backdrop"
      id="launcherModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launcherTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLauncher();
      }}
    >
      <div className="launcher-card">
        <button
          type="button"
          className="modal-close"
          id="closeLauncherBtn"
          aria-label="Close launcher"
          title="Return to studio"
          onClick={closeLauncher}
        >
          ✕
        </button>

        {/* SCREEN 1: THE THREE CHOICES (matches Image 2 pixel-for-pixel) */}
        {launcherScreen === "choices" && (
          <div className="launcher-screen" id="screenChoices">
            <div className="launcher-head launcher-head-editorial">
              <div className="launcher-head-copy">
                <span className="eyebrow-pill">✦ PortForYow Studio · Your Work. Your Way.</span>
                <h1 id="launcherTitle">
                  How do you want to shape your <em>personal portfolio?</em>
                </h1>
                <p>
                  Start with an empty canvas, choose a curated architecture, or let the studio
                  tailor a layout to your preferences.
                </p>
              </div>
              <div className="launcher-mascot-stage" aria-hidden="true">
                <MeyuMascot
                  pose="welcome"
                  width="144px"
                  height="144px"
                  animation="float"
                  shadow="soft"
                  decorative
                />
              </div>
            </div>

            <div className="choices-grid">
              <button
                type="button"
                className="choice-card"
                id="chooseBlankBtn"
                onClick={startFromBlank}
              >
                <div className="choice-art art-blank" aria-hidden="true">
                  <div className="art-grid-box">
                    <span className="art-plus">+</span>
                    <span className="art-caption">Blank Page</span>
                  </div>
                </div>
                <div className="choice-body">
                  <span className="choice-num">01 • Build From Scratch</span>
                  <h2>Start from Blank</h2>
                  <p>
                    Begin with a clean, empty page and stack your own Hero, About, Skills,
                    Projects, Certifications, and Contact sections.
                  </p>
                  <span className="choice-cta">Open Blank Page →</span>
                </div>
              </button>

              <button
                type="button"
                className="choice-card"
                id="chooseTemplatesBtn"
                onClick={() => openLauncher("templates")}
              >
                <div className="choice-art art-templates" aria-hidden="true">
                  <div className="multi-arch-preview">
                    <div className="map-tile t-bento">
                      <span />
                      <i />
                      <i />
                    </div>
                    <div className="map-tile t-side">
                      <b />
                      <div>
                        <i />
                        <i />
                      </div>
                    </div>
                    <div className="map-tile t-split">
                      <span />
                      <em />
                    </div>
                  </div>
                </div>
                <div className="choice-body">
                  <span className="choice-num">02 • 15 Distinct Portfolio Styles</span>
                  <h2>Use a Template</h2>
                  <p>
                    Choose from 15 open-source-inspired portfolio architectures — Terminal CLI,
                    Neo-Brutalist Zine, Wabi-Sabi Zen, Polaroid Desk, Cyber HUD, Bento Grid, Retro
                    OS, Broadsheet, and more.
                  </p>
                  <span className="choice-cta">Browse All 15 Styles →</span>
                </div>
              </button>

              <button
                type="button"
                className="choice-card choice-featured"
                id="chooseSurpriseBtn"
                onClick={() => openLauncher("surprise")}
              >
                <div className="choice-art art-surprise" aria-hidden="true">
                  <div className="surprise-orbs">
                    <span className="s-swatch s1" />
                    <span className="s-swatch s2" />
                    <span className="s-swatch s3" />
                    <span className="s-spark">✦</span>
                  </div>
                  <div className="surprise-chips">
                    <span>Color</span>
                    <span>Layout</span>
                    <span>Design</span>
                    <span>Theme</span>
                    <span>Style</span>
                  </div>
                </div>
                <div className="choice-body">
                  <span className="choice-num">03 • Custom Tailored</span>
                  <h2>Surprise Me ✦</h2>
                  <p>
                    Tell us your preferences for color, layout, design, theme, and style — we&apos;ll
                    assemble your personalized portfolio instantly.
                  </p>
                  <span className="choice-cta">Personalize &amp; Generate →</span>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* SCREEN 2: READY-MADE TEMPLATES PICKER */}
        {launcherScreen === "templates" && (
          <div className="launcher-screen" id="screenTemplates">
            <div className="subscreen-top">
              <button
                type="button"
                className="btn-back"
                onClick={() => openLauncher("choices")}
              >
                ← Back to 3 Choices
              </button>
              <div className="tpl-filters">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`filter-chip ${tplCategory === cat.id ? "active" : ""}`}
                    onClick={() => setTplCategory(cat.id)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="subscreen-head has-mascot">
              <div className="subscreen-head-copy">
                <h2>Choose a Ready-Made Portfolio Template</h2>
                <p>
                  Every template gives you a full, editable multi-section personal portfolio
                  website — swap photos, edit any line, or rearrange sections.
                </p>
              </div>
              <div className="subscreen-mascot-stage" aria-hidden="true">
                <MeyuMascot
                  pose="presenting"
                  width="98px"
                  height="98px"
                  animation="breathe"
                  shadow="soft"
                  decorative
                />
              </div>
            </div>

            <div
              className="templates-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                gap: 14,
                marginTop: 14,
              }}
            >
              {filteredTemplates.map((tpl) => {
                const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="tpl-card"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 14,
                      overflow: "hidden",
                      border: "1px solid rgba(30,34,38,0.12)",
                      background: "#FFFFFF",
                      padding: 0,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                    onClick={() => applyTemplate(tpl.id)}
                  >
                    <div
                      style={{
                        background: pal.bg,
                        color: pal.text,
                        borderBottom: `2px solid ${pal.accent}`,
                        padding: 16,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        minHeight: 112,
                        width: "100%",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <span
                          style={{
                            fontSize: 10,
                            fontFamily: "var(--font-mono)",
                            textTransform: "uppercase",
                            letterSpacing: "0.06em",
                            color: pal.accent,
                          }}
                        >
                          {tpl.styleBadge}
                        </span>
                        <span className="mini-pal-dots">
                          <i style={{ background: pal.bg }} />
                          <i style={{ background: pal.text }} />
                          <i style={{ background: pal.accent }} />
                        </span>
                      </div>
                      <strong style={{ fontSize: "1rem", marginTop: 10 }}>{tpl.name}</strong>
                    </div>
                    <div style={{ padding: "12px 14px", width: "100%" }}>
                      <strong style={{ display: "block", fontSize: "0.9rem", color: "#1E2226" }}>
                        {tpl.persona.firstName} {tpl.persona.lastName}
                      </strong>
                      <small style={{ color: "#6b7280", fontSize: "0.78rem" }}>
                        {tpl.persona.roleTitle} · {tpl.persona.location}
                      </small>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* SCREEN 3: SURPRISE ME WIZARD */}
        {launcherScreen === "surprise" && (
          <div className="launcher-screen" id="screenSurprise">
            <div className="subscreen-top">
              <button
                type="button"
                className="btn-back"
                onClick={() => openLauncher("choices")}
              >
                ← Back to 3 Choices
              </button>
              <button type="button" className="btn-topbar" onClick={handleRandomize}>
                🎲 Randomize
              </button>
            </div>

            <div className="subscreen-head has-mascot">
              <div className="subscreen-head-copy">
                <h2>Surprise Me — Guided Portfolio Builder</h2>
                <p>
                  Pick your name, role, palette, and layout architecture — we&apos;ll assemble a
                  fresh editable portfolio immediately.
                </p>
              </div>
              <div className="subscreen-mascot-stage" aria-hidden="true">
                <MeyuMascot
                  pose="encouraging"
                  width="98px"
                  height="98px"
                  animation="breathe"
                  shadow="soft"
                  decorative
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 16 }}>
              <label className="select-field">
                <span>First Name</span>
                <input
                  type="text"
                  className="text-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </label>
              <label className="select-field">
                <span>Last Name</span>
                <input
                  type="text"
                  className="text-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </label>
              <label className="select-field">
                <span>Role / Discipline</span>
                <select
                  className="studio-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  {SURPRISE_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select-field">
                <span>Layout Architecture</span>
                <select
                  className="studio-select"
                  value={layout}
                  onChange={(e) => setLayout(e.target.value)}
                >
                  {SURPRISE_LAYOUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select-field">
                <span>Color Palette</span>
                <select
                  className="studio-select"
                  value={color}
                  onChange={(e) => setColor(e.target.value as PaletteKey)}
                >
                  {SURPRISE_COLORS.map((key) => (
                    <option key={key} value={key}>
                      {PALETTES[key].name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="select-field">
                <span>Surface &amp; Typography</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    className="studio-select"
                    value={design}
                    onChange={(e) => setDesign(e.target.value)}
                  >
                    <option value="hairline">Hairline</option>
                    <option value="elevated">Elevated</option>
                    <option value="brutal">Brutal</option>
                  </select>
                  <select
                    className="studio-select"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  >
                    <option value="atelier">Atelier Serif</option>
                    <option value="editorial">Editorial</option>
                    <option value="tech">Tech Mono</option>
                  </select>
                </div>
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22 }}>
              <button type="button" className="btn-topbar" onClick={handleRandomize}>
                🎲 Randomize
              </button>
              <button type="button" className="btn-deploy" onClick={handleBuildSurprise}>
                ✦ Build My Portfolio
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
