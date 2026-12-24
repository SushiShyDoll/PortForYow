import { useEditorStore } from "@/stores/editorStore";

export function StudioInspector() {
  const title = useEditorStore((s) => s.title);
  const setTitle = useEditorStore((s) => s.setTitle);
  const theme = useEditorStore((s) => s.theme);
  const updateTheme = useEditorStore((s) => s.updateTheme);
  const sections = useEditorStore((s) => s.sections);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectSection = useEditorStore((s) => s.selectSection);
  const moveSection = useEditorStore((s) => s.moveSection);
  const deleteSection = useEditorStore((s) => s.deleteSection);
  const setSectionSpan = useEditorStore((s) => s.setSectionSpan);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;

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
