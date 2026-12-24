import { useState } from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import { PALETTES } from "@/features/portfolios/palettes";
import { TEMPLATE_CATALOG } from "@/features/portfolios/templateRegistry";
import { useEditorStore, type SurpriseInput } from "@/stores/editorStore";
import type { PaletteKey } from "@/types/template";

const CATEGORIES = [
  { id: "all", label: "All (15)" },
  { id: "editorial", label: "Editorial" },
  { id: "dev", label: "Developer" },
  { id: "creative", label: "Creative" },
  { id: "experimental", label: "Experimental" },
];

const SURPRISE_ROLES = [
  { id: "designer", label: "Designer" },
  { id: "engineer", label: "Software Engineer" },
  { id: "creative", label: "Creative / Visual" },
  { id: "data", label: "Data & AI" },
  { id: "founder", label: "Founder / PM" },
];

const SURPRISE_LAYOUTS = [
  { id: "gallery-deck", label: "Kinetic Gallery" },
  { id: "bento", label: "Bento Grid" },
  { id: "editorial", label: "Noir Editorial" },
  { id: "swiss-index", label: "Swiss Index" },
  { id: "sidebar", label: "Sticky Sidebar" },
  { id: "masonry", label: "Masonry Wall" },
  { id: "dual-split", label: "50/50 Dual Split" },
  { id: "terminal-cli", label: "Terminal CLI" },
  { id: "liquid-glass", label: "Liquid Glass" },
  { id: "retro-os", label: "Retro OS" },
];

const SURPRISE_COLORS: PaletteKey[] = [
  "atelier",
  "noir",
  "ivory",
  "midnight",
  "botanical",
  "crimson",
  "aurora",
  "terminal",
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
    const nextRole = pick(SURPRISE_ROLES).id;
    const nextColor = pick(SURPRISE_COLORS);
    const nextLayout = pick(SURPRISE_LAYOUTS).id;
    const nextDesign = pick(["hairline", "elevated", "brutal"]);
    const nextStyle = pick(["editorial", "atelier", "tech"]);
    setRole(nextRole);
    setColor(nextColor);
    setLayout(nextLayout);
    setDesign(nextDesign);
    setStyle(nextStyle);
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
      className="launcher-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Choose how to start your PortForYow"
    >
      <div className="launcher-card">
        <div className="launcher-head">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <MeyuMascot pose="welcome" width={48} height={48} decorative />
            <div>
              <span className="launcher-eyebrow">PortForYow Web Studio</span>
              <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
                {launcherScreen === "choices" && "How would you like to start?"}
                {launcherScreen === "templates" && "Choose a Portfolio World (15 Templates)"}
                {launcherScreen === "surprise" && "Surprise Me — Guided Portfolio Builder"}
              </h2>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {launcherScreen !== "choices" && (
              <button
                type="button"
                className="btn-topbar"
                onClick={() => openLauncher("choices")}
              >
                ← Back
              </button>
            )}
            <button
              type="button"
              className="btn-topbar"
              aria-label="Close launcher"
              onClick={closeLauncher}
            >
              ✕
            </button>
          </div>
        </div>

        {launcherScreen === "choices" && (
          <div className="launcher-choices">
            <button type="button" className="choice-card" onClick={startFromBlank}>
              <span className="choice-num">01</span>
              <h3>Start from Blank</h3>
              <p>Open a clean artboard and drop modular sections or freeform elements anywhere.</p>
            </button>
            <button
              type="button"
              className="choice-card"
              onClick={() => openLauncher("templates")}
            >
              <span className="choice-num">02</span>
              <h3>Use a Template</h3>
              <p>Launch fast with 15 distinct portfolio worlds — every element stays editable.</p>
            </button>
            <button
              type="button"
              className="choice-card"
              onClick={() => openLauncher("surprise")}
            >
              <span className="choice-num">03</span>
              <h3>Surprise Me ✦</h3>
              <p>Pick your role, mood, layout, and typography — or randomize a fresh draft.</p>
            </button>
          </div>
        )}

        {launcherScreen === "templates" && (
          <div className="launcher-templates">
            <div className="tpl-filter-row">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`tpl-cat-btn ${tplCategory === cat.id ? "active" : ""}`}
                  onClick={() => setTplCategory(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="tpl-grid">
              {filteredTemplates.map((tpl) => {
                const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    className="tpl-card"
                    onClick={() => applyTemplate(tpl.id)}
                  >
                    <div
                      className="tpl-preview-box"
                      style={{
                        background: pal.bg,
                        color: pal.text,
                        borderColor: pal.accent,
                      }}
                    >
                      <span className="tpl-badge-chip" style={{ color: pal.accent }}>
                        {tpl.styleBadge}
                      </span>
                      <strong style={{ fontSize: "0.95rem", marginTop: 6 }}>{tpl.name}</strong>
                      <small style={{ opacity: 0.72 }}>
                        {tpl.persona.firstName} {tpl.persona.lastName} · {tpl.persona.roleTitle}
                      </small>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {launcherScreen === "surprise" && (
          <div className="launcher-surprise">
            <div className="surprise-grid">
              <label className="insp-field">
                <span>First Name</span>
                <input
                  type="text"
                  className="insp-input"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </label>
              <label className="insp-field">
                <span>Last Name</span>
                <input
                  type="text"
                  className="insp-input"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </label>
              <label className="insp-field">
                <span>Role / Discipline</span>
                <select
                  className="insp-select"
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
              <label className="insp-field">
                <span>Layout Architecture</span>
                <select
                  className="insp-select"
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
              <label className="insp-field">
                <span>Color Mood</span>
                <select
                  className="insp-select"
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
              <label className="insp-field">
                <span>Surface &amp; Typography</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <select
                    className="insp-select"
                    value={design}
                    onChange={(e) => setDesign(e.target.value)}
                  >
                    <option value="hairline">Hairline</option>
                    <option value="elevated">Elevated</option>
                    <option value="brutal">Brutal</option>
                  </select>
                  <select
                    className="insp-select"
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

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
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
