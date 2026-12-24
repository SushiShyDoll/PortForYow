import { MeyuMascot } from "@/components/common/MeyuMascot";
import {
  GRADIENT_SWATCHES,
  QUICK_COLOR_SWATCHES,
} from "@/engines/canvas/overrideEngine";
import { MeyuAssistantPanel } from "@/features/meyu/MeyuAssistantPanel";
import { FONT_CATALOG } from "@/features/portfolios/palettes";
import { useEditorStore } from "@/stores/editorStore";

export function StudioInspector() {
  const title = useEditorStore((s) => s.title);
  const setTitle = useEditorStore((s) => s.setTitle);
  const theme = useEditorStore((s) => s.theme);
  const updateTheme = useEditorStore((s) => s.updateTheme);
  const sections = useEditorStore((s) => s.sections);
  const device = useEditorStore((s) => s.device);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);
  const moveSection = useEditorStore((s) => s.moveSection);
  const deleteSection = useEditorStore((s) => s.deleteSection);
  const setSectionSpan = useEditorStore((s) => s.setSectionSpan);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const clearElementOverrides = useEditorStore((s) => s.clearElementOverrides);
  const startFromBlank = useEditorStore((s) => s.startFromBlank);
  const openLauncher = useEditorStore((s) => s.openLauncher);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;
  const primaryElId = selectedElementIds[0] ?? null;
  const primaryOv = primaryElId ? (elementOverrides[device]?.[primaryElId] ?? {}) : {};

  const applyToSelectedEls = (patch: Record<string, unknown>) => {
    selectedElementIds.forEach((id, idx) => {
      setElementOverride(id, patch, idx === selectedElementIds.length - 1);
    });
  };

  const resetAllOffsets = () => {
    useEditorStore.setState({ elementOverrides: { desktop: {}, mobile: {} } });
    useEditorStore.getState().recordHistory();
  };

  return (
    <aside className="right-panel" id="rightPanel" aria-label="Inspector">
      <div className="right-panel-scroll">
        {/* 1. Element Inspector */}
        {selectedElementIds.length > 0 && primaryElId ? (
          <div id="elementInspector">
            <div className="inspector-header">
              <span className="insp-badge">
                {selectedElementIds.length > 1
                  ? `${selectedElementIds.length} Elements`
                  : "Element"}
              </span>
              <button
                type="button"
                className="btn-tiny"
                onClick={() => selectElements([])}
              >
                Overview ↗
              </button>
            </div>

            <div className="device-context-pill">
              Editing: {device === "mobile" ? "Mobile" : "Desktop"} Layout
            </div>

            <div className="control-group">
              <label className="control-label">Position &amp; Transform</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <label className="select-field">
                  <span>Offset X</span>
                  <input
                    type="number"
                    className="text-input"
                    value={primaryOv.x ?? 0}
                    onChange={(e) => applyToSelectedEls({ x: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="select-field">
                  <span>Offset Y</span>
                  <input
                    type="number"
                    className="text-input"
                    value={primaryOv.y ?? 0}
                    onChange={(e) => applyToSelectedEls({ y: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="select-field">
                  <span>Rotate °</span>
                  <input
                    type="number"
                    className="text-input"
                    value={primaryOv.rot ?? 0}
                    onChange={(e) => applyToSelectedEls({ rot: Number(e.target.value) || 0 })}
                  />
                </label>
                <label className="select-field">
                  <span>Scale %</span>
                  <input
                    type="number"
                    className="text-input"
                    min={40}
                    max={220}
                    value={Math.round((primaryOv.scale ?? 1) * 100)}
                    onChange={(e) =>
                      applyToSelectedEls({
                        scale: Math.min(2.2, Math.max(0.4, (Number(e.target.value) || 100) / 100)),
                      })
                    }
                  />
                </label>
              </div>
              <label className="select-field" style={{ marginTop: 8 }}>
                <span>Opacity ({primaryOv.opacity ?? 100}%)</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={primaryOv.opacity ?? 100}
                  onChange={(e) => applyToSelectedEls({ opacity: Number(e.target.value) })}
                />
              </label>
            </div>

            <div className="control-group">
              <label className="control-label">Colors &amp; Gradients</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                <label className="select-field">
                  <span>Text</span>
                  <input
                    type="color"
                    value={primaryOv.color || "#111111"}
                    onChange={(e) => applyToSelectedEls({ color: e.target.value })}
                  />
                </label>
                <label className="select-field">
                  <span>Fill</span>
                  <input
                    type="color"
                    value={
                      primaryOv.bg && primaryOv.bg.startsWith("#") ? primaryOv.bg : "#FFFFFF"
                    }
                    onChange={(e) => applyToSelectedEls({ bg: e.target.value })}
                  />
                </label>
                <label className="select-field">
                  <span>Border</span>
                  <input
                    type="color"
                    value={primaryOv.border || "#4E7276"}
                    onChange={(e) => applyToSelectedEls({ border: e.target.value })}
                  />
                </label>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 8 }}>
                {QUICK_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    title={`Text color: ${sw}`}
                    onClick={() =>
                      applyToSelectedEls({ color: sw === "transparent" ? undefined : sw })
                    }
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 999,
                      border: "1px solid rgba(128,128,128,0.4)",
                      background:
                        sw === "transparent"
                          ? "repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 50% / 8px 8px"
                          : sw,
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {GRADIENT_SWATCHES.map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    title={`Background gradient: ${g.name}`}
                    onClick={() => applyToSelectedEls({ bg: g.value })}
                    style={{
                      width: 28,
                      height: 20,
                      borderRadius: 6,
                      border: "1px solid rgba(128,128,128,0.35)",
                      background: g.value,
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Typography</label>
              <select
                className="studio-select"
                value={primaryOv.fontFamily || ""}
                onChange={(e) => applyToSelectedEls({ fontFamily: e.target.value || undefined })}
              >
                <option value="">Inherit Theme</option>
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
            </div>

            <button
              type="button"
              className="btn-secondary-full"
              onClick={() => selectedElementIds.forEach((id) => clearElementOverrides(id))}
            >
              ↺ Reset Element Overrides ({device})
            </button>
          </div>
        ) : selectedSection ? (
          /* 2. Section Inspector */
          <div id="sectionInspector">
            <div className="inspector-header">
              <span className="insp-badge">{selectedSection.type.toUpperCase()}</span>
              <div className="insp-order-btns">
                <button
                  type="button"
                  className="insp-mini-btn"
                  title="Move section up"
                  onClick={() => moveSection(selectedSection.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="insp-mini-btn"
                  title="Move section down"
                  onClick={() => moveSection(selectedSection.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="insp-delete"
                  title="Remove section"
                  onClick={() => deleteSection(selectedSection.id)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Column Width</label>
              <div className="segmented-row">
                {[
                  { label: "Full", span: 12 },
                  { label: "60%", span: 7 },
                  { label: "50%", span: 6 },
                  { label: "40%", span: 5 },
                ].map((opt) => (
                  <button
                    key={opt.span}
                    type="button"
                    className={`seg-btn ${
                      Number(selectedSection.data.colSpan || 12) === opt.span ? "active" : ""
                    }`}
                    onClick={() => setSectionSpan(selectedSection.id, opt.span)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-secondary-full"
              onClick={() => selectSection(null)}
            >
              ← Back to Portfolio Overview
            </button>
          </div>
        ) : (
          /* 3. Portfolio Overview Inspector (matches legacy Image 3) */
          <div id="pageInspector">
            <div className="inspector-header">
              <span className="insp-badge">Portfolio Overview</span>
            </div>

            <div className="control-group">
              <label className="control-label" htmlFor="pageTitleInput">
                Site Title
              </label>
              <input
                type="text"
                className="text-input"
                id="pageTitleInput"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="control-group">
              <label className="control-label">Active Sections ({sections.length})</label>
              <div className="layers-list">
                {sections.length === 0 ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px dashed rgba(30,34,38,0.16)",
                      background: "rgba(30,34,38,0.02)",
                      fontSize: "0.78rem",
                      color: "#6b7280",
                    }}
                  >
                    <MeyuMascot pose="sleeping" width={40} height={40} decorative />
                    <span>No sections yet — Meyu is resting until you add one.</span>
                  </div>
                ) : (
                  sections.map((sec) => {
                    const span = Number(sec.data.colSpan || 12);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        className="layer-item"
                        onClick={() => selectSection(sec.id)}
                      >
                        <span>
                          {sec.type.toUpperCase()}
                          {span < 12 ? ` (${span}/12)` : ""}
                        </span>
                        <span>→</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Page Shell</label>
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
              <label className="control-label">Layout Controls</label>
              <div className="segmented-col">
                <button type="button" className="seg-btn" onClick={resetAllOffsets}>
                  ↺ Reset All Dragged Positions
                </button>
                <button type="button" className="seg-btn" onClick={startFromBlank}>
                  Clear Page to Blank
                </button>
              </div>
            </div>

            <div className="control-group">
              <label className="control-label">Start Over</label>
              <div className="segmented-col">
                <button type="button" className="seg-btn" onClick={startFromBlank}>
                  Start from Blank Page
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={() => openLauncher("templates")}
                >
                  Browse Ready-Made Templates
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={() => openLauncher("surprise")}
                >
                  Run &quot;Surprise Me&quot; Wizard ✦
                </button>
              </div>
            </div>

            <p className="inspector-tip">
              Drag any text, card, button, or photo to reshape your layout on Desktop &amp; Mobile
              independently.
            </p>
          </div>
        )}
      </div>

      {/* Pinned Bottom-Right Meyu Cutout Stage (matches legacy Image 3) */}
      <MeyuAssistantPanel />
    </aside>
  );
}
