import { useEffect, useState } from "react";
import { getResolvedFonts } from "@/features/editor/themeUtils";
import { FONT_CATALOG } from "@/features/portfolios/palettes";
import { useEditorStore, type SubPartKind } from "@/stores/editorStore";

type PopoverKind = null | "border" | "radius" | "opacity" | "effects" | "position";
type ToolbarMode = "text" | "visual";

interface TargetOption {
  id: string;
  part: SubPartKind | "parent";
  label: string;
  nodeId: string;
  targetElId: string;
}

const ALL_CATALOG_FONTS = FONT_CATALOG.flatMap((g) => g.fonts);

const EFFECT_PRESETS = [
  { id: "none", label: "None", shadow: "" },
  { id: "soft", label: "Soft Shadow", shadow: "0 10px 28px -8px rgba(15, 23, 42, 0.22)" },
  { id: "lift", label: "Elevated Lift", shadow: "0 20px 44px -12px rgba(15, 23, 42, 0.32)" },
  { id: "brutal", label: "Hard Offset", shadow: "5px 5px 0px #1E2226" },
  { id: "glow", label: "Accent Glow", shadow: "0 0 0 4px rgba(78, 114, 118, 0.28)" },
];

function detectSelectionInfo(
  elId: string,
  freeKind: string | null,
  selectedSubPart: { part: SubPartKind } | null,
  fallbackBodyFont: string
): {
  mode: ToolbarMode;
  targets: TargetOption[];
  activeTargetPart: SubPartKind | "self";
  computedFontValue: string;
  computedFontName: string;
  computedFontSize: number;
  computedBg: string;
  computedColor: string;
} {
  const canvas =
    document.getElementById("portfolioCanvas") ?? document.querySelector<HTMLElement>(".pf-canvas");
  const node = canvas?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(elId)}"]`);

  const tag = node?.tagName.toLowerCase() || "";
  const cls = typeof node?.className === "string" ? node.className : "";
  const cs = node ? window.getComputedStyle(node) : null;

  const rawFont = cs?.fontFamily || fallbackBodyFont;
  const primaryFontName = (rawFont.split(",")[0] || "Montserrat").trim().replace(/^["']|["']$/g, "");
  const matchedFont = ALL_CATALOG_FONTS.find(
    (f) => f.name.toLowerCase() === primaryFontName.toLowerCase()
  );

  const computedFontSize = Math.round(parseFloat(cs?.fontSize || "16") || 16);
  const computedBg =
    cs?.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)"
      ? cs.backgroundColor
      : "#E8E2D5";
  const computedColor = cs?.color || "#1E2226";

  // Detect element archetype: pure text vs composite (button/link/card/logo) vs pure visual (img/svg/webp/icon/divider)
  const isPureImageOrSvg =
    freeKind === "image" ||
    freeKind === "divider" ||
    tag === "img" ||
    tag === "svg" ||
    tag === "picture" ||
    tag === "figure" ||
    cls.includes("pf-portrait-box") ||
    cls.includes("pf-about-photo") ||
    cls.includes("pf-aside-avatar") ||
    Boolean(node?.querySelector("img[src$='.webp'], img, svg") && !(node?.textContent || "").trim());

  const isIconEl =
    freeKind === "icon" || cls.includes("pf-monogram") || cls.includes("pf-pill-brand");

  const isPureText =
    freeKind === "text" ||
    /^h[1-6]$/.test(tag) ||
    tag === "p" ||
    tag === "span" ||
    cls.includes("pf-hero-eyebrow") ||
    cls.includes("pf-hero-role") ||
    cls.includes("pf-hero-quote") ||
    cls.includes("pf-sec-title");

  const isCompositeButtonOrCard =
    !isPureImageOrSvg &&
    !isIconEl &&
    !isPureText &&
    (freeKind === "button" ||
      freeKind === "card" ||
      freeKind === "badge" ||
      tag === "button" ||
      tag === "a" ||
      cls.includes("btn") ||
      cls.includes("cta") ||
      cls.includes("pill") ||
      cls.includes("card") ||
      cls.includes("tile") ||
      cls.includes("badge") ||
      cls.includes("social-circle"));

  const targets: TargetOption[] = [];

  if (isIconEl) {
    targets.push(
      {
        id: "icon",
        part: "icon",
        label: "Icon",
        nodeId: freeKind === "icon" ? `${elId}__part-glyph` : `${elId}__part-icon`,
        targetElId: elId,
      },
      {
        id: "container",
        part: "container",
        label: "Container",
        nodeId: freeKind === "icon" ? `${elId}__part-badge` : `${elId}__part-box`,
        targetElId: elId,
      }
    );
  } else if (isCompositeButtonOrCard) {
    targets.push(
      {
        id: "text",
        part: "text",
        label: "Text",
        nodeId: freeKind === "card" ? `${elId}__part-title` : `${elId}__part-text`,
        targetElId: elId,
      },
      {
        id: "container",
        part: "container",
        label: "Container",
        nodeId: `${elId}__part-box`,
        targetElId: elId,
      }
    );
  }

  // If nested inside another clickable component, allow 1-click jump to parent component
  const parentComp = node?.parentElement?.closest<HTMLElement>("[data-el-id]");
  if (parentComp?.dataset.elId && parentComp.dataset.elId !== elId) {
    targets.push({
      id: "parent",
      part: "parent",
      label: parentComp.dataset.elLabel || "Parent",
      nodeId: parentComp.dataset.elId,
      targetElId: parentComp.dataset.elId,
    });
  }

  // Decide Text vs Visual (Container/SVG/WebP) toolbar mode
  let mode: ToolbarMode = "visual";
  if (selectedSubPart) {
    mode =
      selectedSubPart.part === "text" ||
      selectedSubPart.part === "heading" ||
      selectedSubPart.part === "body"
        ? "text"
        : "visual";
  } else if (isPureText) {
    mode = "text";
  } else {
    mode = "visual";
  }

  return {
    mode,
    targets,
    activeTargetPart: selectedSubPart?.part ?? "self",
    computedFontValue: matchedFont?.value ?? "",
    computedFontName: matchedFont?.name ?? primaryFontName,
    computedFontSize,
    computedBg,
    computedColor,
  };
}

export function SelectionFloatBar() {
  const editMode = useEditorStore((s) => s.editMode);
  const device = useEditorStore((s) => s.device);
  const theme = useEditorStore((s) => s.theme);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const freeElements = useEditorStore((s) => s.freeElements);
  const copiedStyle = useEditorStore((s) => s.copiedStyle);

  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const clearElementOverrides = useEditorStore((s) => s.clearElementOverrides);
  const selectElements = useEditorStore((s) => s.selectElements);
  const selectSubPart = useEditorStore((s) => s.selectSubPart);
  const deleteSelectedElements = useEditorStore((s) => s.deleteSelectedElements);
  const duplicateSelectedElements = useEditorStore((s) => s.duplicateSelectedElements);
  const toggleLockSelectedElements = useEditorStore((s) => s.toggleLockSelectedElements);
  const toggleGroupSelectedElements = useEditorStore((s) => s.toggleGroupSelectedElements);
  const focusInspectorSection = useEditorStore((s) => s.focusInspectorSection);
  const setCopiedStyle = useEditorStore((s) => s.setCopiedStyle);
  const setActiveDrawerPanel = useEditorStore((s) => s.setActiveDrawerPanel);
  const showToast = useEditorStore((s) => s.showToast);

  const [pop, setPop] = useState<PopoverKind>(null);
  const [, setTick] = useState(0);

  // Re-evaluate DOM-computed styles whenever selection or overrides change
  useEffect(() => {
    setPop(null);
    const raf = window.requestAnimationFrame(() => setTick((t) => t + 1));
    return () => window.cancelAnimationFrame(raf);
  }, [selectedElementIds, selectedSubPart, elementOverrides, device]);

  if (editMode !== "edit" || selectedElementIds.length === 0) return null;

  const activeOverrides = elementOverrides[device] ?? {};
  const primaryId = selectedElementIds[0];
  const primaryOv = activeOverrides[primaryId] ?? {};
  const primaryFree = freeElements.find((f) => f.id === primaryId) ?? null;
  const anyLocked = selectedElementIds.some((id) => activeOverrides[id]?.locked);

  const resolvedThemeFonts = getResolvedFonts(theme);
  const info = detectSelectionInfo(
    primaryId,
    primaryFree?.kind ?? null,
    selectedSubPart,
    resolvedThemeFonts.body
  );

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

  const handleCopyOrApplyStyle = () => {
    if (copiedStyle) {
      applyPatch(copiedStyle);
      setCopiedStyle(null);
      showToast({
        pose: "celebrating",
        tone: "success",
        title: "Style applied",
        message: "Copied visual styling was applied to the selected component.",
        duration: 2000,
      });
      return;
    }
    setCopiedStyle({
      bg: primaryOv.bg,
      color: primaryOv.color,
      border: primaryOv.border,
      borderWidth: primaryOv.borderWidth,
      borderStyle: primaryOv.borderStyle,
      radius: primaryOv.radius,
      shadow: primaryOv.shadow,
      opacity: primaryOv.opacity,
      fontFamily: primaryOv.fontFamily,
      fontSize: primaryOv.fontSize,
      italic: primaryOv.italic,
      uppercase: primaryOv.uppercase,
    });
    showToast({
      pose: "encouraging",
      tone: "info",
      title: "Style copied",
      message: "Select another component and click the Paint Roller again to apply.",
      duration: 2200,
    });
  };

  const cycleAlignment = () => {
    const order: Array<"left" | "center" | "right"> = ["left", "center", "right"];
    const curIdx = order.indexOf((primaryOv.align as "left" | "center" | "right") || "left");
    applyPatch({ align: order[(curIdx + 1) % order.length] });
  };

  const currentFontSize = primaryOv.fontSize ?? info.computedFontSize;

  return (
    <div
      className="selection-float-bar"
      id="selectionFloatBar"
      role="toolbar"
      aria-label="Component formatting"
      style={{
        position: "sticky",
        top: 8,
        zIndex: 90,
        height: 0,
        flex: "0 0 0",
        overflow: "visible",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
        width: "100%",
      }}
    >
      {/* Compact Canva-style Centered Top Pill */}
      <div
        className="sfb-pill"
        style={{
          pointerEvents: "auto",
          display: "inline-flex",
          alignItems: "center",
          gap: 3,
          padding: "4px 8px",
          minHeight: 38,
          borderRadius: 999,
          background: "#FFFFFF",
          border: "1px solid rgba(30, 34, 38, 0.11)",
          boxShadow: "0 6px 22px -6px rgba(15, 23, 42, 0.16)",
        }}
      >
        {selectedElementIds.length > 1 && (
          <>
            <span
              style={{
                fontSize: "0.7rem",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: 999,
                background: "rgba(78, 114, 118, 0.12)",
                color: "#1E2226",
              }}
            >
              {selectedElementIds.length} selected
            </span>
            <span className="sfb-sep" style={{ height: 16, margin: "0 2px" }} />
          </>
        )}

        {/* Target Switcher: Select Text vs Container vs Icon vs Parent Component */}
        {selectedElementIds.length === 1 && info.targets.length > 0 && (
          <>
            <div
              role="group"
              aria-label="Select target part"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                padding: 2,
                borderRadius: 999,
                background: "#F1F5F9",
              }}
            >
              {info.targets.map((t) => {
                const isActive =
                  t.part !== "parent" &&
                  (info.activeTargetPart === t.part ||
                    (info.activeTargetPart === "self" &&
                      ((info.mode === "text" && t.part === "text") ||
                        (info.mode === "visual" && t.part === "container"))));
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setPop(null);
                      if (t.part === "parent") {
                        selectElements([t.targetElId]);
                      } else {
                        selectSubPart({
                          nodeId: t.nodeId,
                          elId: t.targetElId,
                          part: t.part,
                          label: t.label,
                        });
                      }
                    }}
                    style={{
                      border: "none",
                      borderRadius: 999,
                      padding: "3px 8px",
                      fontSize: "0.69rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      background: isActive ? "#1E2226" : "transparent",
                      color: isActive ? "#FFFFFF" : "#475569",
                      transition: "all 0.12s ease",
                    }}
                  >
                    {t.part === "parent" ? `↑ ${t.label}` : t.label}
                  </button>
                );
              })}
            </div>
            <span className="sfb-sep" style={{ height: 16, margin: "0 2px" }} />
          </>
        )}

        {/* MODE A: TEXT TOOLBAR (when Text or Text sub-component is selected) */}
        {info.mode === "text" ? (
          <>
            <select
              aria-label="Font Family"
              value={primaryOv.fontFamily || info.computedFontValue}
              onChange={(e) => applyPatch({ fontFamily: e.target.value || undefined })}
              style={{
                height: 28,
                maxWidth: 132,
                borderRadius: 7,
                border: "1px solid rgba(30,34,38,0.14)",
                background: "#F8FAFC",
                color: "#1E2226",
                fontSize: "0.73rem",
                fontWeight: 600,
                padding: "0 6px",
                cursor: "pointer",
              }}
            >
              {!info.computedFontValue && !primaryOv.fontFamily && (
                <option value="">{info.computedFontName}</option>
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

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                border: "1px solid rgba(30,34,38,0.14)",
                borderRadius: 7,
                height: 28,
                overflow: "hidden",
              }}
            >
              <button
                type="button"
                title="Decrease font size"
                onClick={() => applyPatch({ fontSize: Math.max(10, currentFontSize - 2) })}
                style={{
                  border: "none",
                  background: "transparent",
                  width: 22,
                  height: "100%",
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1E2226",
                }}
              >
                −
              </button>
              <span
                style={{
                  minWidth: 26,
                  textAlign: "center",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  color: "#1E2226",
                }}
              >
                {currentFontSize}
              </span>
              <button
                type="button"
                title="Increase font size"
                onClick={() => applyPatch({ fontSize: Math.min(96, currentFontSize + 2) })}
                style={{
                  border: "none",
                  background: "transparent",
                  width: 22,
                  height: "100%",
                  cursor: "pointer",
                  fontWeight: 700,
                  color: "#1E2226",
                }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="sfb-color-dot sfb-color-text-btn"
              title="Edit text color in Inspector"
              style={{ width: 28, height: 28 }}
              onClick={() => {
                setPop(null);
                focusInspectorSection("colors");
              }}
            >
              <span className="sfb-text-a" style={{ fontSize: "0.76rem" }}>A</span>
              <span
                className="sfb-text-bar"
                style={{ background: primaryOv.color || info.computedColor }}
              />
            </button>

            <button
              type="button"
              className={`sfb-btn sfb-icon-btn ${primaryOv.italic ? "is-open" : ""}`}
              title="Italic"
              style={{ width: 28, height: 28 }}
              onClick={() => applyPatch({ italic: !primaryOv.italic })}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="19" y1="4" x2="10" y2="4" />
                <line x1="14" y1="20" x2="5" y2="20" />
                <line x1="15" y1="4" x2="9" y2="20" />
              </svg>
            </button>

            <button
              type="button"
              className={`sfb-btn sfb-icon-btn ${primaryOv.uppercase ? "is-open" : ""}`}
              title="Uppercase"
              style={{ width: 28, height: 28, fontSize: "0.7rem", fontWeight: 700 }}
              onClick={() => applyPatch({ uppercase: !primaryOv.uppercase })}
            >
              AA
            </button>

            <button
              type="button"
              className="sfb-btn sfb-icon-btn"
              title={`Alignment: ${primaryOv.align || "left"} (click to cycle)`}
              style={{ width: 28, height: 28 }}
              onClick={cycleAlignment}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line
                  x1={primaryOv.align === "right" ? "9" : primaryOv.align === "center" ? "6" : "3"}
                  y1="12"
                  x2={primaryOv.align === "right" ? "21" : primaryOv.align === "center" ? "18" : "15"}
                  y2="12"
                />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>

            <span className="sfb-sep" style={{ height: 16, margin: "0 2px" }} />

            <button
              type="button"
              className={`sfb-btn sfb-text-btn ${pop === "effects" ? "is-open" : ""}`}
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => togglePop("effects")}
            >
              Effects
            </button>
            <button
              type="button"
              className="sfb-btn sfb-text-btn"
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => {
                setPop(null);
                setActiveDrawerPanel("animate");
              }}
            >
              Animate
            </button>
            <button
              type="button"
              className={`sfb-btn sfb-text-btn ${pop === "position" ? "is-open" : ""}`}
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => togglePop("position")}
            >
              Position
            </button>
          </>
        ) : (
          /* MODE B: CONTAINER / SVG / IMAGE (WEBP) TOOLBAR — Matches Canva Image 4 */
          <>
            <button
              type="button"
              className="sfb-btn sfb-text-btn"
              title="Edit component properties"
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem", fontWeight: 600 }}
              onClick={() => {
                setPop(null);
                focusInspectorSection(primaryFree?.kind === "icon" ? "icon" : "colors");
              }}
            >
              Edit
            </button>

            {/* Color Circle (Focuses Right Inspector Colors — NO Fill Color Popup) */}
            <button
              type="button"
              className="sfb-color-dot"
              title="Edit color in Inspector"
              style={{ width: 28, height: 28 }}
              onClick={() => {
                setPop(null);
                focusInspectorSection("colors");
              }}
            >
              <span
                className="sfb-dot-swatch"
                style={{
                  width: 18,
                  height: 18,
                  background: primaryOv.bg || info.computedBg,
                }}
              />
            </button>

            {/* Border Weight */}
            <button
              type="button"
              className={`sfb-btn sfb-icon-btn ${pop === "border" ? "is-open" : ""}`}
              title="Border style & weight"
              aria-label="Border style"
              style={{ width: 28, height: 28 }}
              onClick={() => togglePop("border")}
            >
              <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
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
              style={{ width: 28, height: 28 }}
              onClick={() => togglePop("radius")}
            >
              <svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <path d="M4 14V10a6 6 0 0 1 6-6h4" />
                <circle cx="4" cy="14" r="1.3" fill="currentColor" />
                <circle cx="14" cy="4" r="1.3" fill="currentColor" />
              </svg>
            </button>

            {/* Opacity */}
            <button
              type="button"
              className={`sfb-btn sfb-icon-btn ${pop === "opacity" ? "is-open" : ""}`}
              title="Transparency"
              aria-label="Transparency"
              style={{ width: 28, height: 28 }}
              onClick={() => togglePop("opacity")}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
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

            {/* Effects */}
            <button
              type="button"
              className={`sfb-btn sfb-text-btn ${pop === "effects" ? "is-open" : ""}`}
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => togglePop("effects")}
            >
              Effects
            </button>

            {/* Animate */}
            <button
              type="button"
              className="sfb-btn sfb-text-btn"
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => {
                setPop(null);
                setActiveDrawerPanel("animate");
              }}
            >
              Animate
            </button>

            {/* Position */}
            <button
              type="button"
              className={`sfb-btn sfb-text-btn ${pop === "position" ? "is-open" : ""}`}
              style={{ height: 28, padding: "0 8px", fontSize: "0.75rem" }}
              onClick={() => togglePop("position")}
            >
              Position
            </button>

            <span className="sfb-sep" style={{ height: 16, margin: "0 2px" }} />

            {/* Copy / Apply Style (Canva Paint Roller) */}
            <button
              type="button"
              className={`sfb-btn sfb-icon-btn ${copiedStyle ? "is-open" : ""}`}
              title={copiedStyle ? "Apply copied style to selected" : "Copy style"}
              aria-label="Copy style"
              style={{ width: 28, height: 28 }}
              onClick={handleCopyOrApplyStyle}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="16" height="6" rx="1.5" />
                <path d="M18 6h2a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-8a1 1 0 0 0-1 1v2" />
                <rect x="9" y="14" width="4" height="7" rx="1" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* Compact Secondary Popover (Centered directly under the top pill, NO Fill Color popup) */}
      {pop && (
        <div
          className="sfb-popover"
          id="sfbPopover"
          style={{
            pointerEvents: "auto",
            marginTop: 6,
            width: 224,
            padding: "10px 12px",
            borderRadius: 12,
            background: "#FFFFFF",
            border: "1px solid rgba(30, 34, 38, 0.12)",
            boxShadow: "0 12px 28px -8px rgba(15, 23, 42, 0.18)",
          }}
        >
          {pop === "border" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.74rem", fontWeight: 700 }}>
                <span>Border</span>
                <span>{primaryOv.borderWidth ?? 0}px</span>
              </div>
              <div className="segmented-row">
                {(["solid", "dashed", "dotted"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`seg-btn ${(primaryOv.borderStyle || "solid") === st ? "active" : ""}`}
                    style={{ padding: "4px 6px", fontSize: "0.7rem" }}
                    onClick={() =>
                      applyPatch({
                        borderStyle: st,
                        border: primaryOv.border || "#1E2226",
                        borderWidth: primaryOv.borderWidth || 1.5,
                      })
                    }
                  >
                    {st}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={primaryOv.borderWidth ?? 0}
                onChange={(e) => {
                  const w = Number(e.target.value);
                  applyPatch({
                    borderWidth: w,
                    border: w > 0 ? primaryOv.border || "#1E2226" : undefined,
                  });
                }}
              />
            </div>
          )}

          {pop === "radius" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.74rem", fontWeight: 700 }}>
                <span>Corner Rounding</span>
                <span>{primaryOv.radius ?? 0}px</span>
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

          {pop === "opacity" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.74rem", fontWeight: 700 }}>
                <span>Transparency</span>
                <span>{primaryOv.opacity ?? 100}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={primaryOv.opacity ?? 100}
                onChange={(e) => applyPatch({ opacity: Number(e.target.value) })}
              />
            </div>
          )}

          {pop === "effects" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: "0.74rem", fontWeight: 700, marginBottom: 2 }}>Effects &amp; Flip</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                {EFFECT_PRESETS.map((ef) => (
                  <button
                    key={ef.id}
                    type="button"
                    className={`seg-btn ${(primaryOv.shadow || "") === ef.shadow ? "active" : ""}`}
                    style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                    onClick={() => applyPatch({ shadow: ef.shadow || undefined })}
                  >
                    {ef.label}
                  </button>
                ))}
              </div>
              <div className="segmented-row" style={{ marginTop: 2 }}>
                <button
                  type="button"
                  className={`seg-btn ${primaryOv.flipX ? "active" : ""}`}
                  style={{ padding: "5px 6px", fontSize: "0.7rem" }}
                  onClick={() => applyPatch({ flipX: !primaryOv.flipX })}
                >
                  Flip H
                </button>
                <button
                  type="button"
                  className={`seg-btn ${primaryOv.flipY ? "active" : ""}`}
                  style={{ padding: "5px 6px", fontSize: "0.7rem" }}
                  onClick={() => applyPatch({ flipY: !primaryOv.flipY })}
                >
                  Flip V
                </button>
              </div>
            </div>
          )}

          {pop === "position" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
              <button type="button" className="seg-btn" style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }} onClick={() => shiftLayer(1)}>
                Forward ↑
              </button>
              <button type="button" className="seg-btn" style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }} onClick={() => shiftLayer(-1)}>
                Backward ↓
              </button>
              <button
                type="button"
                className="seg-btn"
                style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                onClick={() => {
                  duplicateSelectedElements();
                  setPop(null);
                }}
              >
                Duplicate
              </button>
              <button
                type="button"
                className="seg-btn"
                style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                onClick={() => toggleLockSelectedElements()}
              >
                {anyLocked ? "Unlock" : "Lock"}
              </button>
              {selectedElementIds.length > 1 && (
                <button
                  type="button"
                  className="seg-btn"
                  style={{ gridColumn: "1 / -1", padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                  onClick={() => toggleGroupSelectedElements()}
                >
                  Group / Ungroup
                </button>
              )}
              <button
                type="button"
                className="seg-btn"
                style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                onClick={() => {
                  selectedElementIds.forEach((id) => clearElementOverrides(id));
                  setPop(null);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="seg-btn"
                style={{ padding: "5px 6px", fontSize: "0.7rem", textAlign: "center" }}
                onClick={() => {
                  deleteSelectedElements();
                  setPop(null);
                }}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
