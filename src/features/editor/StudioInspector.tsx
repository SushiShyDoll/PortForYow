import { useEffect, useRef, useState } from "react";
import { MeyuMascot } from "@/components/common/MeyuMascot";
import {
  APP_ICON_LIST,
  getAppIconMeta,
  GRADIENT_SWATCHES,
  QUICK_COLOR_SWATCHES,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import { ComponentHierarchyTree } from "@/features/editor/ComponentHierarchyTree";
import { getResolvedFonts } from "@/features/editor/themeUtils";
import { MeyuAssistantPanel } from "@/features/meyu/MeyuAssistantPanel";
import { FONT_CATALOG } from "@/features/portfolios/palettes";
import { useEditorStore } from "@/stores/editorStore";

interface LiveMetrics {
  x: number;
  y: number;
  w: number;
  h: number;
  computedFontName: string;
  matchedCatalogValue: string;
  computedFontSize: number;
}

const ALL_CATALOG_FONTS = FONT_CATALOG.flatMap((g) => g.fonts);

function cleanPrimaryFontName(raw: string): string {
  const first = raw.split(",")[0]?.trim() || "";
  return first.replace(/^["']|["']$/g, "");
}

function matchCatalogFont(fontFamilyRaw: string): { name: string; value: string } {
  const primary = cleanPrimaryFontName(fontFamilyRaw);
  const found = ALL_CATALOG_FONTS.find(
    (f) => f.name.toLowerCase() === primary.toLowerCase()
  );
  if (found) return { name: found.name, value: found.value };
  return { name: primary || "Montserrat", value: "" };
}

export function StudioInspector() {
  const title = useEditorStore((s) => s.title);
  const setTitle = useEditorStore((s) => s.setTitle);
  const theme = useEditorStore((s) => s.theme);
  const updateTheme = useEditorStore((s) => s.updateTheme);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const device = useEditorStore((s) => s.device);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const inspectorFocusTarget = useEditorStore((s) => s.inspectorFocusTarget);

  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);
  const selectSubPart = useEditorStore((s) => s.selectSubPart);
  const moveSection = useEditorStore((s) => s.moveSection);
  const deleteSection = useEditorStore((s) => s.deleteSection);
  const setSectionSpan = useEditorStore((s) => s.setSectionSpan);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const clearElementOverrides = useEditorStore((s) => s.clearElementOverrides);
  const updateFreeElement = useEditorStore((s) => s.updateFreeElement);
  const deleteSelectedElements = useEditorStore((s) => s.deleteSelectedElements);
  const duplicateSelectedElements = useEditorStore((s) => s.duplicateSelectedElements);
  const toggleLockSelectedElements = useEditorStore((s) => s.toggleLockSelectedElements);
  const startFromBlank = useEditorStore((s) => s.startFromBlank);
  const openLauncher = useEditorStore((s) => s.openLauncher);

  const iconPropsRef = useRef<HTMLDivElement | null>(null);
  const textPropsRef = useRef<HTMLDivElement | null>(null);
  const stylePropsRef = useRef<HTMLDivElement | null>(null);
  const posPropsRef = useRef<HTMLDivElement | null>(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;
  const primaryElId = selectedElementIds[0] ?? null;
  const primaryOv = primaryElId ? (elementOverrides[device]?.[primaryElId] ?? {}) : {};
  const primaryFree =
    selectedElementIds.length === 1
      ? (freeElements.find((f) => f.id === primaryElId) ?? null)
      : null;
  const selectedIcon = primaryFree?.kind === "icon" ? primaryFree : null;
  const anyLocked = selectedElementIds.some((id) => elementOverrides[device]?.[id]?.locked);

  const resolvedThemeFonts = getResolvedFonts(theme);
  const fallbackThemeFont = matchCatalogFont(resolvedThemeFonts.body);

  const [metrics, setMetrics] = useState<LiveMetrics>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    computedFontName: fallbackThemeFont.name,
    matchedCatalogValue: fallbackThemeFont.value,
    computedFontSize: 16,
  });

  // Measure real canvas (X, Y), pixel (W, H), and actual rendered Font Family of the selected component
  useEffect(() => {
    if (!primaryElId) return;
    const raf = window.requestAnimationFrame(() => {
      const canvas = document.getElementById("portfolioCanvas") ?? document.querySelector<HTMLElement>(".pf-canvas");
      const node = canvas?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(primaryElId)}"]`);
      if (!canvas || !node) return;
      const scale = Number(canvas.dataset.canvasScale || "1") || 1;
      const cRect = canvas.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      const cs = window.getComputedStyle(node);
      const matched = matchCatalogFont(primaryOv.fontFamily || cs.fontFamily || resolvedThemeFonts.body);
      setMetrics({
        x: Math.round((r.left - cRect.left) / scale + canvas.scrollLeft),
        y: Math.round((r.top - cRect.top) / scale + canvas.scrollTop),
        w: Math.max(1, Math.round(r.width / scale)),
        h: Math.max(1, Math.round(r.height / scale)),
        computedFontName: matched.name,
        matchedCatalogValue: primaryOv.fontFamily || matched.value,
        computedFontSize: Math.round(parseFloat(cs.fontSize) || 16),
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    primaryElId,
    elementOverrides,
    freeElements,
    sections,
    device,
    theme,
    primaryOv.fontFamily,
    resolvedThemeFonts.body,
  ]);

  // Auto-scroll right inspector to the relevant property section when a sub-component or topbar button is clicked
  useEffect(() => {
    if (!selectedSubPart) return;
    const targetRef =
      selectedSubPart.part === "icon"
        ? iconPropsRef.current || stylePropsRef.current
        : selectedSubPart.part === "container"
          ? stylePropsRef.current || posPropsRef.current
          : textPropsRef.current;
    targetRef?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedSubPart]);

  useEffect(() => {
    if (!inspectorFocusTarget) return;
    const targetRef =
      inspectorFocusTarget.section === "icon"
        ? iconPropsRef.current || stylePropsRef.current
        : inspectorFocusTarget.section === "colors"
          ? stylePropsRef.current
          : inspectorFocusTarget.section === "position"
            ? posPropsRef.current
            : textPropsRef.current;
    targetRef?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [inspectorFocusTarget]);

  const setExactCanvasPosition = (axis: "x" | "y", targetPx: number) => {
    if (!primaryElId) return;
    const cleanPx = Math.round(targetPx);
    if (primaryFree) {
      const canvas = document.getElementById("portfolioCanvas") ?? document.querySelector<HTMLElement>(".pf-canvas");
      const halfW = canvas ? canvas.offsetWidth / 2 : 640;
      if (axis === "x") {
        updateFreeElement(primaryFree.id, { x: cleanPx, cx: Math.round(cleanPx - halfW) }, true);
      } else {
        updateFreeElement(primaryFree.id, { y: cleanPx }, true);
      }
      return;
    }
    const currentVisual = axis === "x" ? metrics.x : metrics.y;
    const delta = cleanPx - currentVisual;
    selectedElementIds.forEach((id, idx) => {
      const curOv = elementOverrides[device]?.[id] ?? {};
      const nextVal = Math.round((curOv[axis] ?? 0) + delta);
      setElementOverride(id, { [axis]: nextVal }, idx === selectedElementIds.length - 1);
    });
  };

  const setExactPixelSize = (axis: "w" | "h", targetPx: number) => {
    if (!primaryElId) return;
    const cleanPx = Math.max(16, Math.min(2400, Math.round(targetPx)));
    if (selectedIcon) {
      updateFreeElement(selectedIcon.id, { iconSize: Math.max(24, Math.min(160, cleanPx)) }, true);
      return;
    }
    if (primaryFree) {
      updateFreeElement(primaryFree.id, axis === "w" ? { width: cleanPx } : { height: cleanPx }, true);
      return;
    }
    applyToSelectedEls(axis === "w" ? { width: cleanPx } : { height: cleanPx });
  };

  const applyToSelectedEls = (patch: Record<string, unknown>) => {
    selectedElementIds.forEach((id, idx) => {
      setElementOverride(id, patch, idx === selectedElementIds.length - 1);
    });
  };

  const handleDuplicateSelected = () => duplicateSelectedElements();
  const handleDeleteSelected = () => deleteSelectedElements();

  const resetAllOffsets = () => {
    useEditorStore.setState({ elementOverrides: { desktop: {}, mobile: {} } });
    useEditorStore.getState().recordHistory();
  };

  const elementBadgeLabel =
    selectedElementIds.length > 1
      ? `${selectedElementIds.length} Elements`
      : primaryFree
        ? `Free ${primaryFree.kind.toUpperCase()}`
        : "Element";

  return (
    <aside className="right-panel" id="rightPanel" aria-label="Inspector">
      <div className="right-panel-scroll">
        {/* Live Section -> Component Hierarchy Tree */}
        <ComponentHierarchyTree />

        {/* 1. Element / Multi-Selection Inspector (Matches Image 10) */}
        {selectedElementIds.length > 0 && primaryElId ? (
          <div id="elementInspector">
            <div className="inspector-header">
              <span className="insp-badge">{elementBadgeLabel}</span>
              <button
                type="button"
                className="btn-tiny"
                onClick={() => selectElements([])}
              >
                Section ↗
              </button>
            </div>

            <div className="device-context-pill" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              {device === "mobile" ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="6" y="2" width="12" height="20" rx="2" />
                  <line x1="12" y1="18" x2="12.01" y2="18" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="3" width="20" height="14" rx="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              )}
              <span>{device === "mobile" ? "Mobile Layout" : "Desktop Layout"}</span>
            </div>

            {/* Active Sub-Component Indicator Pill */}
            {selectedSubPart && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  padding: "6px 10px",
                  marginBottom: 10,
                  borderRadius: 8,
                  background: "rgba(78, 114, 118, 0.12)",
                  border: "1px solid rgba(78, 114, 118, 0.28)",
                  fontSize: "0.72rem",
                  color: "#1E2226",
                }}
              >
                <span>
                  Editing: <strong>{selectedSubPart.label}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => selectSubPart(null)}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#4E7276",
                    fontWeight: 700,
                    fontSize: "0.68rem",
                    cursor: "pointer",
                    padding: "2px 4px",
                  }}
                >
                  Parent ↑
                </button>
              </div>
            )}

            {/* 4-Column Monochrome Quick Actions Strip */}
            <div className="insp-quick-actions" role="group" aria-label="Quick element actions">
              <button
                type="button"
                className="insp-qa-btn"
                title="Duplicate (Ctrl+D)"
                style={{ color: "#1E2226" }}
                onClick={handleDuplicateSelected}
              >
                <span className="insp-qa-ico" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </span>
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                className="insp-qa-btn"
                title="Lock / Unlock (Ctrl+L)"
                style={{ color: "#1E2226" }}
                onClick={() => toggleLockSelectedElements()}
              >
                <span className="insp-qa-ico" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d={anyLocked ? "M7 11V7a5 5 0 0 1 10 0v4" : "M7 11V7a5 5 0 0 1 9.9-1"} />
                  </svg>
                </span>
                <span>{anyLocked ? "Unlock" : "Lock"}</span>
              </button>
              <button
                type="button"
                className="insp-qa-btn"
                title="Reset Overrides"
                style={{ color: "#1E2226" }}
                onClick={() => selectedElementIds.forEach((id) => clearElementOverrides(id))}
              >
                <span className="insp-qa-ico" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </span>
                <span>Reset</span>
              </button>
              <button
                type="button"
                className="insp-qa-btn"
                title="Delete (Del)"
                style={{ color: "#1E2226" }}
                onClick={handleDeleteSelected}
              >
                <span className="insp-qa-ico" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </span>
                <span>Delete</span>
              </button>
            </div>

            {/* Dedicated Icon Properties Card when an App/UI Icon is selected */}
            {selectedIcon && (
              <div
                ref={iconPropsRef}
                className="control-group icon-props-card"
                style={
                  selectedSubPart?.part === "icon"
                    ? { outline: "1.5px solid #4E7276", outlineOffset: 2 }
                    : undefined
                }
              >
                <label className="control-label">Icon Properties</label>

                <label className="select-field" style={{ marginBottom: 8 }}>
                  <span>App Icon</span>
                  <select
                    className="studio-select"
                    value={String(selectedIcon.appKey || "website")}
                    onChange={(e) => {
                      const nextMeta = getAppIconMeta(e.target.value);
                      updateFreeElement(
                        selectedIcon.id,
                        { appKey: nextMeta.key, label: nextMeta.name, iconBg: undefined, iconFg: undefined },
                        true
                      );
                    }}
                  >
                    {APP_ICON_LIST.map((ic) => (
                      <option key={ic.key} value={ic.key}>
                        {ic.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="select-field" style={{ marginBottom: 8 }}>
                  <span>Destination Link URL</span>
                  <input
                    type="text"
                    className="text-input"
                    value={String(selectedIcon.href || "")}
                    placeholder={getAppIconMeta(String(selectedIcon.appKey)).placeholder}
                    onChange={(e) =>
                      updateFreeElement(selectedIcon.id, { href: e.target.value }, false)
                    }
                  />
                </label>

                <div className="segmented-row" style={{ marginBottom: 8 }}>
                  {(
                    [
                      { id: "circle", label: "Circle" },
                      { id: "rounded", label: "Square" },
                      { id: "pill", label: "Pill" },
                      { id: "bare", label: "Bare" },
                    ] as { id: IconShape; label: string }[]
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      className={`seg-btn ${(selectedIcon.iconShape || "circle") === sh.id ? "active" : ""}`}
                      style={{ padding: "6px 2px", fontSize: "0.7rem" }}
                      onClick={() => updateFreeElement(selectedIcon.id, { iconShape: sh.id }, true)}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>

                <div className="segmented-row" style={{ marginBottom: 8 }}>
                  {(
                    [
                      { id: "brand", label: "Natural Color" },
                      { id: "mono", label: "Monochrome" },
                    ] as { id: IconColorMode; label: string }[]
                  ).map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      className={`seg-btn ${(selectedIcon.iconColorMode || "brand") === cm.id ? "active" : ""}`}
                      onClick={() =>
                        updateFreeElement(
                          selectedIcon.id,
                          { iconColorMode: cm.id, iconBg: undefined, iconFg: undefined },
                          true
                        )
                      }
                    >
                      {cm.label}
                    </button>
                  ))}
                </div>

                <label className="select-field">
                  <span>Icon Size ({Number(selectedIcon.iconSize) || 48}px)</span>
                  <input
                    type="range"
                    min={28}
                    max={92}
                    value={Number(selectedIcon.iconSize) || 48}
                    onChange={(e) =>
                      updateFreeElement(selectedIcon.id, { iconSize: Number(e.target.value) }, true)
                    }
                  />
                </label>
              </div>
            )}

            {/* Text Section (Actual Rendered Font + Monochrome Align Icons) */}
            <div
              ref={textPropsRef}
              className="control-group"
              style={
                selectedSubPart &&
                (selectedSubPart.part === "text" ||
                  selectedSubPart.part === "heading" ||
                  selectedSubPart.part === "body")
                  ? {
                      padding: 10,
                      borderRadius: 10,
                      background: "rgba(78, 114, 118, 0.06)",
                      border: "1px solid rgba(78, 114, 118, 0.3)",
                    }
                  : undefined
              }
            >
              <label className="control-label">Text</label>
              <label className="select-field" style={{ marginBottom: 8 }}>
                <span>Font Family</span>
                <select
                  className="studio-select"
                  value={primaryOv.fontFamily || metrics.matchedCatalogValue}
                  onChange={(e) => applyToSelectedEls({ fontFamily: e.target.value || undefined })}
                >
                  {!metrics.matchedCatalogValue && !primaryOv.fontFamily && (
                    <option value="">{metrics.computedFontName}</option>
                  )}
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

              <div
                className="segmented-row"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                  gap: 4,
                  marginBottom: 8,
                }}
              >
                <button
                  type="button"
                  title="Italic"
                  className={`seg-btn ${primaryOv.italic ? "active" : ""}`}
                  style={{ padding: "6px 0", display: "grid", placeItems: "center" }}
                  onClick={() => applyToSelectedEls({ italic: !primaryOv.italic })}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="4" x2="10" y2="4" />
                    <line x1="14" y1="20" x2="5" y2="20" />
                    <line x1="15" y1="4" x2="9" y2="20" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Uppercase"
                  className={`seg-btn ${primaryOv.uppercase ? "active" : ""}`}
                  style={{ padding: "6px 0", fontSize: "0.7rem", fontWeight: 700 }}
                  onClick={() => applyToSelectedEls({ uppercase: !primaryOv.uppercase })}
                >
                  AA
                </button>
                <button
                  type="button"
                  title="Align Left"
                  className={`seg-btn ${primaryOv.align === "left" ? "active" : ""}`}
                  style={{ padding: "6px 0", display: "grid", placeItems: "center" }}
                  onClick={() => applyToSelectedEls({ align: "left" })}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="15" y2="12" />
                    <line x1="3" y1="18" x2="18" y2="18" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Align Center"
                  className={`seg-btn ${primaryOv.align === "center" ? "active" : ""}`}
                  style={{ padding: "6px 0", display: "grid", placeItems: "center" }}
                  onClick={() => applyToSelectedEls({ align: "center" })}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="6" y1="12" x2="18" y2="12" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Align Right"
                  className={`seg-btn ${primaryOv.align === "right" ? "active" : ""}`}
                  style={{ padding: "6px 0", display: "grid", placeItems: "center" }}
                  onClick={() => applyToSelectedEls({ align: "right" })}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="9" y1="12" x2="21" y2="12" />
                    <line x1="6" y1="18" x2="21" y2="18" />
                  </svg>
                </button>
              </div>

              <label className="select-field" style={{ marginBottom: 6 }}>
                <span>Font Size: {primaryOv.fontSize ?? metrics.computedFontSize}px</span>
                <input
                  type="range"
                  min={10}
                  max={96}
                  value={primaryOv.fontSize ?? metrics.computedFontSize}
                  onChange={(e) => applyToSelectedEls({ fontSize: Number(e.target.value) })}
                />
              </label>

              <label className="select-field">
                <span>
                  Letter Spacing:{" "}
                  {primaryOv.letterSpacing != null ? `${primaryOv.letterSpacing}` : "0"}
                </span>
                <input
                  type="range"
                  min={-6}
                  max={24}
                  value={primaryOv.letterSpacing ?? 0}
                  onChange={(e) => applyToSelectedEls({ letterSpacing: Number(e.target.value) })}
                />
              </label>
            </div>

            {/* Style & Colors Section */}
            <div
              ref={stylePropsRef}
              className="control-group"
              style={
                selectedSubPart?.part === "container"
                  ? {
                      padding: 10,
                      borderRadius: 10,
                      background: "rgba(78, 114, 118, 0.06)",
                      border: "1px solid rgba(78, 114, 118, 0.3)",
                    }
                  : undefined
              }
            >
              <label className="control-label">Style &amp; Colors</label>
              <div className="color-pickers-row" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
                <label className="color-field">
                  <span>Text</span>
                  <input
                    type="color"
                    value={primaryOv.color || "#111111"}
                    onChange={(e) => applyToSelectedEls({ color: e.target.value })}
                  />
                </label>
                <label className="color-field">
                  <span>Fill</span>
                  <input
                    type="color"
                    value={
                      primaryOv.bg && primaryOv.bg.startsWith("#") ? primaryOv.bg : "#FFFFFF"
                    }
                    onChange={(e) => applyToSelectedEls({ bg: e.target.value })}
                  />
                </label>
                <label className="color-field">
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

            {/* Position & Pixel Size (Real Canvas X/Y & Actual W/H in px) */}
            <div ref={posPropsRef} className="control-group">
              <label className="control-label">Position &amp; Size</label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <label className="select-field">
                  <span>X (px)</span>
                  <input
                    type="number"
                    className="text-input"
                    value={metrics.x}
                    onChange={(e) => setExactCanvasPosition("x", Number(e.target.value) || 0)}
                  />
                </label>
                <label className="select-field">
                  <span>Y (px)</span>
                  <input
                    type="number"
                    className="text-input"
                    value={metrics.y}
                    onChange={(e) => setExactCanvasPosition("y", Number(e.target.value) || 0)}
                  />
                </label>
                <label className="select-field">
                  <span>W (px)</span>
                  <input
                    type="number"
                    className="text-input"
                    min={16}
                    max={2400}
                    value={selectedIcon ? Number(selectedIcon.iconSize) || 48 : metrics.w}
                    onChange={(e) => setExactPixelSize("w", Number(e.target.value) || metrics.w)}
                  />
                </label>
                <label className="select-field">
                  <span>H (px)</span>
                  <input
                    type="number"
                    className="text-input"
                    min={16}
                    max={2400}
                    value={selectedIcon ? Number(selectedIcon.iconSize) || 48 : metrics.h}
                    onChange={(e) => setExactPixelSize("h", Number(e.target.value) || metrics.h)}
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
                  <span>Opacity %</span>
                  <input
                    type="number"
                    className="text-input"
                    min={0}
                    max={100}
                    value={primaryOv.opacity ?? 100}
                    onChange={(e) =>
                      applyToSelectedEls({
                        opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                      })
                    }
                  />
                </label>
              </div>
            </div>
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
          /* 3. Portfolio Overview Inspector */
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

      <MeyuAssistantPanel />
    </aside>
  );
}
