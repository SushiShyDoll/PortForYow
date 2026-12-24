import {
  GRADIENT_SWATCHES,
  QUICK_COLOR_SWATCHES,
} from "@/engines/canvas/overrideEngine";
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

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;
  const primaryElId = selectedElementIds[0] ?? null;
  const primaryOv = primaryElId ? (elementOverrides[device]?.[primaryElId] ?? {}) : {};

  const applyToSelectedEls = (patch: Record<string, unknown>) => {
    selectedElementIds.forEach((id, idx) => {
      setElementOverride(id, patch, idx === selectedElementIds.length - 1);
    });
  };

  if (selectedElementIds.length > 0 && primaryElId) {
    return (
      <aside className="right-panel" aria-label="Element Inspector">
        <div className="insp-section">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 className="insp-title" style={{ margin: 0 }}>
              Element ({selectedElementIds.length}) · {device.toUpperCase()}
            </h3>
            <button
              type="button"
              className="btn-topbar"
              onClick={() => selectElements([])}
            >
              ← Page
            </button>
          </div>

          <div className="color-pick-grid">
            <label className="insp-field">
              <span>Offset X</span>
              <input
                type="number"
                className="insp-input"
                value={primaryOv.x ?? 0}
                onChange={(e) => applyToSelectedEls({ x: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="insp-field">
              <span>Offset Y</span>
              <input
                type="number"
                className="insp-input"
                value={primaryOv.y ?? 0}
                onChange={(e) => applyToSelectedEls({ y: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="insp-field">
              <span>Rotate °</span>
              <input
                type="number"
                className="insp-input"
                value={primaryOv.rot ?? 0}
                onChange={(e) => applyToSelectedEls({ rot: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="insp-field">
              <span>Scale %</span>
              <input
                type="number"
                className="insp-input"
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

          <label className="insp-field" style={{ marginTop: 10 }}>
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

        <div className="insp-section">
          <h3 className="insp-title">Colors &amp; Gradients</h3>
          <div className="color-pick-grid">
            <label className="insp-field">
              <span>Text</span>
              <input
                type="color"
                value={primaryOv.color || "#111111"}
                onChange={(e) => applyToSelectedEls({ color: e.target.value })}
              />
            </label>
            <label className="insp-field">
              <span>Fill</span>
              <input
                type="color"
                value={
                  primaryOv.bg && primaryOv.bg.startsWith("#") ? primaryOv.bg : "#FFFFFF"
                }
                onChange={(e) => applyToSelectedEls({ bg: e.target.value })}
              />
            </label>
            <label className="insp-field">
              <span>Border</span>
              <input
                type="color"
                value={primaryOv.border || "#4E7276"}
                onChange={(e) => applyToSelectedEls({ border: e.target.value })}
              />
            </label>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 10 }}>
            {QUICK_COLOR_SWATCHES.map((sw) => (
              <button
                key={sw}
                type="button"
                title={`Set text color ${sw}`}
                onClick={() => applyToSelectedEls({ color: sw === "transparent" ? undefined : sw })}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 999,
                  border: "1px solid rgba(128,128,128,0.4)",
                  background: sw === "transparent" ? "repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 50% / 8px 8px" : sw,
                  cursor: "pointer",
                }}
              />
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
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

        <div className="insp-section">
          <h3 className="insp-title">Element Typography</h3>
          <label className="insp-field">
            <span>Font Family</span>
            <select
              className="insp-select"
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
          </label>

          <div className="color-pick-grid" style={{ marginTop: 8 }}>
            <label className="insp-field">
              <span>Size (px)</span>
              <input
                type="number"
                className="insp-input"
                min={10}
                max={120}
                value={primaryOv.fontSize ?? ""}
                placeholder="Auto"
                onChange={(e) =>
                  applyToSelectedEls({
                    fontSize: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
              />
            </label>
            <label className="insp-field">
              <span>Radius (px)</span>
              <input
                type="number"
                className="insp-input"
                min={0}
                max={999}
                value={primaryOv.radius ?? ""}
                placeholder="Auto"
                onChange={(e) =>
                  applyToSelectedEls({
                    radius: e.target.value !== "" ? Number(e.target.value) : undefined,
                  })
                }
              />
            </label>
          </div>

          <button
            type="button"
            className="btn-topbar"
            style={{ width: "100%", justifyContent: "center", marginTop: 12 }}
            onClick={() => selectedElementIds.forEach((id) => clearElementOverrides(id))}
          >
            Reset Element Overrides ({device})
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="right-panel" aria-label="Portfolio Inspector">
      <div className="insp-section">
        <h3 className="insp-title">Page Settings</h3>
        <label className="insp-field">
          <span>Document Title</span>
          <input
            type="text"
            className="insp-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className="insp-field" style={{ marginTop: 10 }}>
          <span>Page Shell</span>
          <div className="seg-group">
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
      </div>

      <div className="insp-section">
        <h3 className="insp-title">Sections ({sections.length})</h3>
        {sections.length === 0 ? (
          <p style={{ fontSize: "0.82rem", opacity: 0.7, margin: 0 }}>
            No sections yet. Add sections from the left drawer or load a template.
          </p>
        ) : (
          <div className="layers-list">
            {sections.map((sec) => {
              const span = Number(sec.data.colSpan || 12);
              const active = sec.id === selectedSectionId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  className={`layer-row ${active ? "active" : ""}`}
                  onClick={() => selectSection(sec.id)}
                >
                  <span>
                    {sec.type.toUpperCase()}
                    {span < 12 ? ` (${span}/12)` : ""}
                  </span>
                  <span>→</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedSection && (
        <div className="insp-section">
          <h3 className="insp-title">Selected: {selectedSection.type.toUpperCase()}</h3>

          <div className="insp-field" style={{ marginBottom: 10 }}>
            <span>Column Width</span>
            <div className="seg-group">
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

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              className="btn-topbar"
              style={{ flex: 1, justifyContent: "center" }}
              onClick={() => moveSection(selectedSection.id, -1)}
            >
              ↑ Up
            </button>
            <button
              type="button"
              className="btn-topbar"
              style={{ flex: 1, justifyContent: "center" }}
              onClick={() => moveSection(selectedSection.id, 1)}
            >
              ↓ Down
            </button>
            <button
              type="button"
              className="btn-topbar"
              style={{ flex: 1, justifyContent: "center", color: "#ef4444" }}
              onClick={() => deleteSection(selectedSection.id)}
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
