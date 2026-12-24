import { useState } from "react";
import {
  GRADIENT_SWATCHES,
  QUICK_COLOR_SWATCHES,
} from "@/engines/canvas/overrideEngine";
import { useEditorStore } from "@/stores/editorStore";

type PopoverKind =
  | null
  | "color-bg"
  | "color-text"
  | "color-border"
  | "border"
  | "radius"
  | "flip"
  | "opacity"
  | "position";

export function SelectionFloatBar() {
  const editMode = useEditorStore((s) => s.editMode);
  const device = useEditorStore((s) => s.device);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const freeElements = useEditorStore((s) => s.freeElements);
  const groups = useEditorStore((s) => s.groups);

  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const clearElementOverrides = useEditorStore((s) => s.clearElementOverrides);
  const addFreeElement = useEditorStore((s) => s.addFreeElement);
  const deleteFreeElement = useEditorStore((s) => s.deleteFreeElement);
  const selectElements = useEditorStore((s) => s.selectElements);
  const setGroups = useEditorStore((s) => s.setGroups);
  const setActiveDrawerPanel = useEditorStore((s) => s.setActiveDrawerPanel);

  const [pop, setPop] = useState<PopoverKind>(null);

  if (editMode !== "edit" || selectedElementIds.length === 0) return null;

  const activeOverrides = elementOverrides[device] ?? {};
  const primaryId = selectedElementIds[0];
  const primaryOv = activeOverrides[primaryId] ?? {};
  const anyLocked = selectedElementIds.some((id) => activeOverrides[id]?.locked);

  const applyPatch = (patch: Record<string, unknown>) => {
    selectedElementIds.forEach((id, idx) => {
      setElementOverride(id, patch, idx === selectedElementIds.length - 1);
    });
  };

  const togglePop = (next: PopoverKind) => setPop((cur) => (cur === next ? null : next));

  const shiftLayer = (delta: number) => {
    selectedElementIds.forEach((id, idx) => {
      const curZ = activeOverrides[id]?.z ?? 10;
      setElementOverride(id, { z: Math.max(0, curZ + delta) }, idx === selectedElementIds.length - 1);
    });
  };

  const duplicateSelected = () => {
    selectedElementIds.forEach((id) => {
      const free = freeElements.find((f) => f.id === id);
      if (free) {
        addFreeElement({
          ...free,
          id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          x: free.x + 24,
          y: free.y + 24,
        });
      }
    });
    setPop(null);
  };

  const toggleGroup = () => {
    if (selectedElementIds.length < 2) return;
    const idx = groups.findIndex((g) => selectedElementIds.every((id) => g.memberIds.includes(id)));
    if (idx >= 0) {
      setGroups(groups.filter((_, i) => i !== idx));
    } else {
      setGroups([...groups, { id: `grp-${Date.now()}`, memberIds: [...selectedElementIds] }]);
    }
  };

  const deleteSelected = () => {
    selectedElementIds.forEach((id) => {
      if (freeElements.some((f) => f.id === id)) {
        deleteFreeElement(id);
      } else {
        setElementOverride(id, { hidden: true }, true);
      }
    });
    selectElements([]);
    setPop(null);
  };

  const colorProp =
    pop === "color-bg" ? "bg" : pop === "color-text" ? "color" : pop === "color-border" ? "border" : null;

  return (
    <div
      className="selection-float-bar"
      id="selectionFloatBar"
      role="toolbar"
      aria-label="Selected component options"
    >
      <div className="sfb-pill">
        {selectedElementIds.length > 1 && (
          <span className="sel-count-pill">{selectedElementIds.length} selected</span>
        )}

        <button
          type="button"
          className="sfb-btn sfb-text-btn"
          title="Edit selected component"
          onClick={() => setPop(null)}
        >
          <span>Edit</span>
        </button>

        <span className="sfb-sep" />

        {/* Color Swatch Dots (Fill, Text, Border) */}
        <div className="sfb-colors" role="group" aria-label="Component colors">
          <button
            type="button"
            className={`sfb-color-dot ${pop === "color-bg" ? "is-open" : ""}`}
            title="Background fill color"
            onClick={() => togglePop("color-bg")}
          >
            <span
              className="sfb-dot-swatch"
              style={{ background: primaryOv.bg || "#E8E2D5" }}
            />
          </button>
          <button
            type="button"
            className={`sfb-color-dot sfb-color-text-btn ${pop === "color-text" ? "is-open" : ""}`}
            title="Text color"
            onClick={() => togglePop("color-text")}
          >
            <span className="sfb-text-a">A</span>
            <span
              className="sfb-text-bar"
              style={{ background: primaryOv.color || "#1E2226" }}
            />
          </button>
          <button
            type="button"
            className={`sfb-color-dot sfb-color-border-btn ${pop === "color-border" ? "is-open" : ""}`}
            title="Border color"
            onClick={() => togglePop("color-border")}
          >
            <span
              className="sfb-border-ring"
              style={{ borderColor: primaryOv.border || "#1E2226" }}
            />
          </button>
        </div>

        {/* Border / Stroke Weight */}
        <button
          type="button"
          className={`sfb-btn sfb-icon-btn ${pop === "border" ? "is-open" : ""}`}
          title="Border style & weight"
          aria-label="Border style"
          onClick={() => togglePop("border")}
        >
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="3" width="14" height="1.5" rx="0.75" fill="currentColor" />
            <rect x="2" y="7.2" width="14" height="2.6" rx="1" fill="currentColor" />
            <rect x="2" y="12.2" width="14" height="3.8" rx="1" fill="currentColor" />
          </svg>
        </button>

        {/* Corner Rounding */}
        <button
          type="button"
          className={`sfb-btn sfb-icon-btn ${pop === "radius" ? "is-open" : ""}`}
          title="Corner rounding"
          aria-label="Corner rounding"
          onClick={() => togglePop("radius")}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <path d="M4 14V10a6 6 0 0 1 6-6h4" />
          </svg>
        </button>

        {/* Flip */}
        <button
          type="button"
          className={`sfb-btn sfb-text-btn ${pop === "flip" ? "is-open" : ""}`}
          title="Flip horizontally or vertically"
          onClick={() => togglePop("flip")}
        >
          <span>Flip</span>
        </button>

        {/* Transparency / Opacity */}
        <button
          type="button"
          className={`sfb-btn sfb-icon-btn ${pop === "opacity" ? "is-open" : ""}`}
          title="Transparency"
          aria-label="Transparency"
          onClick={() => togglePop("opacity")}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <rect x="1" y="1" width="3.5" height="3.5" rx="0.5" />
            <rect x="8" y="1" width="3.5" height="3.5" rx="0.5" opacity="0.5" />
            <rect x="4.5" y="4.5" width="3.5" height="3.5" rx="0.5" opacity="0.75" />
            <rect x="11.5" y="4.5" width="3.5" height="3.5" rx="0.5" opacity="0.25" />
            <rect x="1" y="8" width="3.5" height="3.5" rx="0.5" opacity="0.75" />
            <rect x="8" y="8" width="3.5" height="3.5" rx="0.5" opacity="0.35" />
            <rect x="4.5" y="11.5" width="3.5" height="3.5" rx="0.5" opacity="0.5" />
            <rect x="11.5" y="11.5" width="3.5" height="3.5" rx="0.5" opacity="0.15" />
          </svg>
        </button>

        <span className="sfb-sep" />

        {/* Animate */}
        <button
          type="button"
          className="sfb-btn sfb-text-btn sfb-animate-btn"
          title="Add or change animation"
          onClick={() => {
            setPop(null);
            setActiveDrawerPanel("animate");
          }}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="15" cy="12" r="5" />
            <path d="M3 12h4" />
            <path d="M5 7h3" />
            <path d="M5 17h3" />
          </svg>
          <span>{primaryOv.anim?.name && primaryOv.anim.name !== "none" ? primaryOv.anim.name : "Animate"}</span>
        </button>

        {/* Position & Layering */}
        <button
          type="button"
          className={`sfb-btn sfb-text-btn ${pop === "position" ? "is-open" : ""}`}
          title="Position, layer order & alignment"
          onClick={() => togglePop("position")}
        >
          <span>Position</span>
        </button>
      </div>

      {/* Popover Panels */}
      {pop && (
        <div className="sfb-popover" id="sfbPopover">
          {colorProp && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>
                  {colorProp === "bg"
                    ? "Fill Color"
                    : colorProp === "color"
                      ? "Text Color"
                      : "Border Color"}
                </strong>
                <button
                  type="button"
                  className="btn-tiny"
                  onClick={() => applyPatch({ [colorProp]: undefined })}
                >
                  Clear
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                {QUICK_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() =>
                      applyPatch({ [colorProp]: sw === "transparent" ? undefined : sw })
                    }
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 999,
                      border: "1px solid rgba(0,0,0,0.2)",
                      background:
                        sw === "transparent"
                          ? "repeating-conic-gradient(#ccc 0 25%, #fff 0 50%) 50% / 8px 8px"
                          : sw,
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
              {colorProp === "bg" && (
                <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                  {GRADIENT_SWATCHES.map((g) => (
                    <button
                      key={g.name}
                      type="button"
                      title={g.name}
                      onClick={() => applyPatch({ bg: g.value })}
                      style={{
                        width: 28,
                        height: 20,
                        borderRadius: 6,
                        border: "1px solid rgba(0,0,0,0.2)",
                        background: g.value,
                        cursor: "pointer",
                      }}
                    />
                  ))}
                </div>
              )}
              <input
                type="color"
                value={
                  typeof primaryOv[colorProp] === "string" &&
                  String(primaryOv[colorProp]).startsWith("#")
                    ? String(primaryOv[colorProp])
                    : "#4E7276"
                }
                onChange={(e) => applyPatch({ [colorProp]: e.target.value })}
              />
            </div>
          )}

          {pop === "border" && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>Border Weight</strong>
                <strong>{primaryOv.borderWidth ?? 0}px</strong>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                value={primaryOv.borderWidth ?? 0}
                onChange={(e) =>
                  applyPatch({
                    borderWidth: Number(e.target.value),
                    border: primaryOv.border || "#1E2226",
                  })
                }
              />
              <div className="segmented-row" style={{ marginTop: 8 }}>
                {(["solid", "dashed", "dotted"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`seg-btn ${primaryOv.borderStyle === st ? "active" : ""}`}
                    onClick={() => applyPatch({ borderStyle: st })}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pop === "radius" && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>Corner Rounding</strong>
                <strong>{primaryOv.radius ?? 0}px</strong>
              </div>
              <input
                type="range"
                min={0}
                max={48}
                value={primaryOv.radius ?? 0}
                onChange={(e) => applyPatch({ radius: Number(e.target.value) })}
              />
            </div>
          )}

          {pop === "flip" && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>Flip Component</strong>
              </div>
              <div className="segmented-row">
                <button
                  type="button"
                  className={`seg-btn ${primaryOv.flipX ? "active" : ""}`}
                  onClick={() => applyPatch({ flipX: !primaryOv.flipX })}
                >
                  ⇆ Flip Horizontal
                </button>
                <button
                  type="button"
                  className={`seg-btn ${primaryOv.flipY ? "active" : ""}`}
                  onClick={() => applyPatch({ flipY: !primaryOv.flipY })}
                >
                  ⇅ Flip Vertical
                </button>
              </div>
            </div>
          )}

          {pop === "opacity" && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>Transparency</strong>
                <strong>{primaryOv.opacity ?? 100}%</strong>
              </div>
              <input
                type="range"
                min={15}
                max={100}
                value={primaryOv.opacity ?? 100}
                onChange={(e) => applyPatch({ opacity: Number(e.target.value) })}
              />
            </div>
          )}

          {pop === "position" && (
            <div className="sfb-pop-body">
              <div className="sfb-pop-head">
                <strong>Position &amp; Layers</strong>
              </div>
              <div className="sfb-pos-grid" style={{ marginBottom: 8 }}>
                <button type="button" className="seg-btn" onClick={() => shiftLayer(2)}>
                  ↑ Forward
                </button>
                <button type="button" className="seg-btn" onClick={() => shiftLayer(-2)}>
                  ↓ Backward
                </button>
                <button type="button" className="seg-btn" onClick={duplicateSelected}>
                  ⧉ Duplicate
                </button>
                <button
                  type="button"
                  className="seg-btn"
                  onClick={() => applyPatch({ locked: !anyLocked })}
                >
                  {anyLocked ? "🔒 Unlock" : "🔓 Lock"}
                </button>
              </div>
              {selectedElementIds.length > 1 && (
                <button
                  type="button"
                  className="seg-btn"
                  style={{ width: "100%", marginBottom: 8 }}
                  onClick={toggleGroup}
                >
                  ⊞ Group / Ungroup Selection
                </button>
              )}
              <div className="segmented-row">
                <button
                  type="button"
                  className="seg-btn"
                  onClick={() => {
                    selectedElementIds.forEach((id) => clearElementOverrides(id));
                    setPop(null);
                  }}
                >
                  ↺ Reset
                </button>
                <button type="button" className="seg-btn danger-text" onClick={deleteSelected}>
                  ✕ Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
