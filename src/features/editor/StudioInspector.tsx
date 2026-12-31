import { lazy, Suspense, useEffect, useRef, useState } from "react";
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
import { CornersInspectorSection } from "@/features/editor/CornersInspectorSection";
import {
  getOwningSectionIdFromElementId,
  getSectionDisplayName,
  getSectionTypeLabel,
  isSectionHiddenForDevice,
  readSectionAdvanced,
  readSectionAppearance,
  readSectionLayout,
  useSectionManager,
} from "@/features/editor/sectionManager";
import { getResolvedFonts } from "@/features/editor/themeUtils";
import { MeyuAssistantPanel } from "@/features/meyu/MeyuAssistantPanel";
import { FONT_CATALOG } from "@/features/portfolios/palettes";
import {
  extractVideoPosterWebp,
  parseAllowlistedVideoEmbed,
  validateDirectVideoFile,
} from "@/engines/media/videoUtils";
import { isR2AssetEngineEnabled, uploadFileToAssetEngine } from "@/services/assets/assetClient";
import { isAtomicSaveRpcEnabled } from "@/services/supabase/portfolios";
import { useEditorStore } from "@/stores/editorStore";
import type {
  SectionContentAlign,
  SectionDesktopMaxWidth,
  SectionMobilePaddingMode,
} from "@/types/editor";

const MotionInspectorSection = lazy(
  () => import("@/features/editor/motion/MotionInspectorSection")
);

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

export function StudioInspector({
  onOpenVersionHistory,
  onOpenAssetLibrary,
}: {
  onOpenVersionHistory?: () => void;
  onOpenAssetLibrary?: () => void;
} = {}) {
  const title = useEditorStore((s) => s.title);
  const activePortfolioId = useEditorStore((s) => s.activePortfolioId);
  const setTitle = useEditorStore((s) => s.setTitle);
  const theme = useEditorStore((s) => s.theme);
  const updateTheme = useEditorStore((s) => s.updateTheme);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const device = useEditorStore((s) => s.device);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const motions = useEditorStore((s) => s.motions);
  const pendingMotionConflict = useEditorStore((s) => s.pendingMotionConflict);
  const copiedMotions = useEditorStore((s) => s.copiedMotions);
  const pasteMotionsToTarget = useEditorStore((s) => s.pasteMotionsToTarget);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const inspectorFocusTarget = useEditorStore((s) => s.inspectorFocusTarget);

  const selectSubPart = useEditorStore((s) => s.selectSubPart);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const setDevice = useEditorStore((s) => s.setDevice);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const clearElementOverrides = useEditorStore((s) => s.clearElementOverrides);
  const updateFreeElement = useEditorStore((s) => s.updateFreeElement);
  const deleteSelectedElements = useEditorStore((s) => s.deleteSelectedElements);
  const duplicateSelectedElements = useEditorStore((s) => s.duplicateSelectedElements);
  const toggleLockSelectedElements = useEditorStore((s) => s.toggleLockSelectedElements);
  const startFromBlank = useEditorStore((s) => s.startFromBlank);
  const openLauncher = useEditorStore((s) => s.openLauncher);
  const setActiveDrawerPanel = useEditorStore((s) => s.setActiveDrawerPanel);
  const setMotionLibraryTargetFilter = useEditorStore((s) => s.setMotionLibraryTargetFilter);

  const sectionMgr = useSectionManager();
  const [confirmDeleteSecId, setConfirmDeleteSecId] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDeleteSecId(null);
  }, [selectedSectionId]);

  const iconPropsRef = useRef<HTMLDivElement | null>(null);
  const textPropsRef = useRef<HTMLDivElement | null>(null);
  const stylePropsRef = useRef<HTMLDivElement | null>(null);
  const cornersPropsRef = useRef<HTMLDivElement | null>(null);
  const posPropsRef = useRef<HTMLDivElement | null>(null);
  const motionPropsRef = useRef<HTMLDivElement | null>(null);

  const selectedSection = sections.find((s) => s.id === selectedSectionId) ?? null;
  const selectedSectionIndex = selectedSection ? sectionMgr.getSectionIndex(selectedSection.id) : -1;
  const primaryElId = selectedElementIds[0] ?? null;
  const owningSectionId = getOwningSectionIdFromElementId(primaryElId, sections);
  const primaryOv = primaryElId ? (elementOverrides[device]?.[primaryElId] ?? {}) : {};
  const primaryFree =
    selectedElementIds.length === 1
      ? (freeElements.find((f) => f.id === primaryElId) ?? null)
      : null;
  const selectedIcon = primaryFree?.kind === "icon" ? primaryFree : null;
  const selectedVideo = primaryFree?.kind === "video" ? primaryFree : null;
  const anyLocked = selectedElementIds.some((id) => elementOverrides[device]?.[id]?.locked);

  const [videoEmbedInput, setVideoEmbedInput] = useState("");
  const [videoStatusMsg, setVideoStatusMsg] = useState<string | null>(null);
  const [videoErrorMsg, setVideoErrorMsg] = useState<string | null>(null);
  const [videoUploading, setVideoUploading] = useState(false);

  useEffect(() => {
    setVideoEmbedInput(selectedVideo?.embedUrl ? String(selectedVideo.embedUrl) : "");
  }, [selectedVideo?.id, selectedVideo?.embedUrl]);

  useEffect(() => {
    setVideoStatusMsg(null);
    setVideoErrorMsg(null);
  }, [selectedVideo?.id]);

  const handleApplyVideoEmbed = () => {
    if (!selectedVideo) return;
    setVideoErrorMsg(null);
    setVideoStatusMsg(null);
    const parsed = parseAllowlistedVideoEmbed(videoEmbedInput);
    if (!parsed) {
      setVideoErrorMsg("Only valid YouTube and Vimeo URLs are allowed.");
      return;
    }
    updateFreeElement(
      selectedVideo.id,
      {
        videoSource: "embed",
        embedUrl: parsed.embedUrl,
        embedProvider: parsed.provider,
        poster: parsed.posterUrl ?? selectedVideo.poster,
        src: undefined,
      },
      true
    );
    setVideoEmbedInput(parsed.embedUrl);
    setVideoStatusMsg(
      `${parsed.provider === "vimeo" ? "Vimeo" : "YouTube"} embed linked (requires internet to play).`
    );
  };

  const handleDirectVideoFileChange = async (file: File | null) => {
    if (!file || !selectedVideo) return;
    setVideoErrorMsg(null);
    setVideoStatusMsg(null);
    const check = validateDirectVideoFile(file);
    if (!check.ok) {
      setVideoErrorMsg(check.message);
      return;
    }
    setVideoUploading(true);
    try {
      const posterFile = await extractVideoPosterWebp(file);
      if (isR2AssetEngineEnabled()) {
        const uploadedVideo = await uploadFileToAssetEngine(file, "video");
        let posterRef: string | undefined;
        if (posterFile) {
          try {
            const uploadedPoster = await uploadFileToAssetEngine(posterFile, "thumbnail");
            posterRef = uploadedPoster.assetRef;
          } catch {
            // Video still succeeds even if optional poster thumbnail fails quota or network
          }
        }
        updateFreeElement(
          selectedVideo.id,
          {
            videoSource: "direct",
            src: uploadedVideo.assetRef,
            poster: posterRef ?? selectedVideo.poster,
            embedUrl: undefined,
            embedProvider: undefined,
          },
          true
        );
        setVideoStatusMsg(
          posterRef
            ? "Video & WebP poster uploaded to R2 (packaged in offline ZIP exports)."
            : "Video uploaded to R2 (packaged in offline ZIP exports)."
        );
      } else {
        if (file.size > 4 * 1024 * 1024) {
          setVideoErrorMsg(
            "Local Data URL preview is capped at 4 MB. Enable R2 Asset Engine for up to 20 MB direct videos or use a YouTube/Vimeo embed."
          );
          return;
        }
        const readAsDataUrl = (f: File) =>
          new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.onerror = () => reject(new Error("Could not read file."));
            r.readAsDataURL(f);
          });
        const videoDataUrl = await readAsDataUrl(file);
        const posterDataUrl = posterFile ? await readAsDataUrl(posterFile) : undefined;
        updateFreeElement(
          selectedVideo.id,
          {
            videoSource: "direct",
            src: videoDataUrl,
            poster: posterDataUrl ?? selectedVideo.poster,
            embedUrl: undefined,
            embedProvider: undefined,
          },
          true
        );
        setVideoStatusMsg("Direct video attached (packaged into offline ZIP exports).");
      }
    } catch (err) {
      setVideoErrorMsg(err instanceof Error ? err.message : "Video upload failed.");
    } finally {
      setVideoUploading(false);
    }
  };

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
      inspectorFocusTarget.section === "motion"
        ? motionPropsRef.current
        : inspectorFocusTarget.section === "icon"
          ? iconPropsRef.current || stylePropsRef.current
          : inspectorFocusTarget.section === "corners"
            ? cornersPropsRef.current || stylePropsRef.current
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

  const applyToSelectedEls = (patch: Record<string, unknown>, record = true) => {
    selectedElementIds.forEach((id, idx) => {
      setElementOverride(id, patch, record && idx === selectedElementIds.length - 1);
    });
  };

  const rangeTxProps = (label: string) => ({
    onPointerDown: () => useEditorStore.getState().beginTransaction(label, "inspector"),
    onPointerUp: () => useEditorStore.getState().commitTransaction(label, "inspector"),
    onBlur: () => useEditorStore.getState().commitTransaction(label, "inspector"),
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Escape") {
        e.preventDefault();
        useEditorStore.getState().cancelTransaction();
      }
    },
  });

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
                onClick={() => {
                  if (owningSectionId) {
                    sectionMgr.selectSection(owningSectionId);
                  } else {
                    clearSelection();
                  }
                }}
              >
                {owningSectionId ? "Section ↗" : "Overview ↗"}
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
                    {...rangeTxProps("Resize Icon")}
                    onChange={(e) =>
                      updateFreeElement(selectedIcon.id, { iconSize: Number(e.target.value) }, false)
                    }
                  />
                </label>
              </div>
            )}

            {/* Video Source Panel (Direct MP4/WebM + Allowlisted YouTube/Vimeo Embeds) */}
            {selectedVideo && (
              <div className="control-group" id="videoPropsSection">
                <label className="control-label">Video Source</label>

                <label className="select-field" style={{ marginBottom: 8 }}>
                  <span>Accessible Title</span>
                  <input
                    type="text"
                    className="text-input"
                    aria-label="Video accessible title"
                    value={String(selectedVideo.title || "")}
                    placeholder="Product walkthrough demo"
                    onChange={(e) =>
                      updateFreeElement(selectedVideo.id, { title: e.target.value }, false)
                    }
                    onBlur={() => useEditorStore.getState().recordHistory()}
                  />
                </label>

                <div style={{ marginBottom: 10 }}>
                  <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, marginBottom: 4 }}>
                    Direct Upload (MP4 / WebM · ≤ 20 MB)
                  </span>
                  <label
                    className="btn-secondary"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      padding: "6px 10px",
                      fontSize: "0.76rem",
                      cursor: videoUploading ? "wait" : "pointer",
                      opacity: videoUploading ? 0.65 : 1,
                    }}
                  >
                    {videoUploading
                      ? "Uploading & generating poster..."
                      : selectedVideo.videoSource === "direct" && selectedVideo.src
                        ? "Replace Direct Video"
                        : "Upload MP4 / WebM Video"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      disabled={videoUploading}
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        e.currentTarget.value = "";
                        void handleDirectVideoFileChange(f);
                      }}
                    />
                  </label>
                  <p style={{ margin: "4px 0 0", fontSize: "0.68rem", color: "var(--ui-soft)" }}>
                    Direct uploads &amp; generated WebP posters count toward storage quota and bundle into offline ZIP exports.
                  </p>
                </div>

                <div>
                  <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, marginBottom: 4 }}>
                    Or Embed (YouTube / Vimeo)
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      type="url"
                      className="text-input"
                      aria-label="YouTube or Vimeo URL"
                      placeholder="https://youtu.be/... or vimeo.com/..."
                      value={videoEmbedInput}
                      onChange={(e) => setVideoEmbedInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyVideoEmbed();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-tiny"
                      style={{ whiteSpace: "nowrap", padding: "0 10px" }}
                      onClick={handleApplyVideoEmbed}
                    >
                      Apply
                    </button>
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: "0.68rem", color: "var(--ui-soft)" }}>
                    External YouTube/Vimeo embeds require an internet connection when viewed or exported.
                  </p>
                </div>

                {videoErrorMsg && (
                  <p
                    role="alert"
                    style={{
                      margin: "8px 0 0",
                      padding: "6px 8px",
                      borderRadius: 6,
                      background: "rgba(180,35,24,0.08)",
                      color: "#b42318",
                      fontSize: "0.72rem",
                    }}
                  >
                    {videoErrorMsg}
                  </p>
                )}
                {videoStatusMsg && (
                  <p
                    style={{
                      margin: "8px 0 0",
                      padding: "6px 8px",
                      borderRadius: 6,
                      background: "rgba(21,128,61,0.08)",
                      color: "#15803d",
                      fontSize: "0.72rem",
                    }}
                  >
                    {videoStatusMsg}
                  </p>
                )}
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
                  {...rangeTxProps("Adjust Font Size")}
                  onChange={(e) => applyToSelectedEls({ fontSize: Number(e.target.value) }, false)}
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
                  {...rangeTxProps("Adjust Letter Spacing")}
                  onChange={(e) => applyToSelectedEls({ letterSpacing: Number(e.target.value) }, false)}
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

            {/* Corners Property Group (Reusable capability for images, cards, buttons, containers) */}
            <CornersInspectorSection ref={cornersPropsRef} />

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

            {/* Contextual Basic Motion Inspector (Lazy-loaded when active or requested) */}
            {(() => {
              const hasMotion =
                motions.bindings.some((b) => b.targetId === primaryElId) ||
                Boolean(primaryOv.anim?.name && primaryOv.anim.name !== "none") ||
                pendingMotionConflict?.targetId === primaryElId ||
                inspectorFocusTarget?.section === "motion";
              return (
                <div ref={motionPropsRef} className="control-group">
                  {hasMotion ? (
                    <Suspense
                      fallback={
                        <div style={{ fontSize: "0.72rem", color: "#64748b", padding: "6px 0" }}>
                          Loading Motion Inspector...
                        </div>
                      }
                    >
                      <MotionInspectorSection
                        targetId={primaryElId}
                        targetType="component"
                        locked={anyLocked}
                      />
                    </Suspense>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <label className="control-label" style={{ margin: 0 }}>
                        Motion
                      </label>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        {copiedMotions && copiedMotions.length > 0 && (
                          <button
                            type="button"
                            className="btn-tiny"
                            aria-label="Paste motions"
                            disabled={anyLocked}
                            onClick={() =>
                              pasteMotionsToTarget({
                                targetId: primaryElId,
                                targetType: "component",
                                targetLabel: primaryElId,
                              })
                            }
                          >
                            Paste ({copiedMotions.length})
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-tiny"
                          disabled={anyLocked}
                          onClick={() => {
                            setMotionLibraryTargetFilter("component");
                            setActiveDrawerPanel("animate");
                          }}
                        >
                          + Add Animation
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        ) : selectedSection ? (
          /* 2. Section Inspector */
          (() => {
            const secId = selectedSection.id;
            const secDisplayName = getSectionDisplayName(selectedSection);
            const secApp = readSectionAppearance(selectedSection);
            const secLayout = readSectionLayout(selectedSection);
            const secAdv = readSectionAdvanced(selectedSection);
            const secHiddenNow = isSectionHiddenForDevice(selectedSection, device);
            const canUp = sectionMgr.canMoveUp(secId);
            const canDown = sectionMgr.canMoveDown(secId);
            const isConfirmingDelete = confirmDeleteSecId === secId;
            const sectionBgSwatches = [
              { label: "Theme Default", value: "" },
              { label: "Theme Surface", value: theme.surface },
              { label: "Pure White", value: "#FFFFFF" },
              { label: "Warm Paper", value: "#FAF8F4" },
              { label: "Noir Charcoal", value: "#111111" },
              { label: "Midnight Slate", value: "#0B0F19" },
            ];

            return (
              <div id="sectionInspector">
                <div className="inspector-header">
                  <span className="insp-badge">{selectedSection.type.toUpperCase()}</span>
                  <span
                    style={{
                      fontSize: "0.68rem",
                      fontWeight: 600,
                      color: "#64748B",
                    }}
                  >
                    #{selectedSectionIndex + 1} of {sections.length}
                  </span>
                </div>

                {/* Section Information */}
                <div className="control-group">
                  <label className="control-label" htmlFor="secRenameInput">
                    Section Information
                  </label>
                  <label className="select-field" style={{ marginBottom: 8 }}>
                    <span>Section Name</span>
                    <input
                      id="secRenameInput"
                      type="text"
                      className="text-input"
                      value={selectedSection.name ?? ""}
                      placeholder={getSectionTypeLabel(selectedSection.type)}
                      onChange={(e) => sectionMgr.renameSection(secId, e.target.value, false)}
                      onBlur={(e) => sectionMgr.renameSection(secId, e.target.value, true)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                    />
                  </label>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                      fontSize: "0.72rem",
                      color: "#475569",
                      padding: "6px 9px",
                      borderRadius: 8,
                      background: "var(--ui-panel-alt)",
                      border: "1px solid var(--ui-border)",
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={getSectionTypeLabel(selectedSection.type)}
                    >
                      Type: <strong>{getSectionTypeLabel(selectedSection.type)}</strong>
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                      <span
                        style={{
                          fontSize: "0.64rem",
                          fontWeight: 700,
                          color: secAdv.locked ? "#B45309" : secHiddenNow ? "#475569" : "#4E7276",
                          background: secAdv.locked
                            ? "rgba(217, 119, 6, 0.14)"
                            : secHiddenNow
                              ? "rgba(100, 116, 139, 0.16)"
                              : "rgba(78, 114, 118, 0.14)",
                          padding: "2px 6px",
                          borderRadius: 999,
                        }}
                      >
                        {secAdv.locked ? "Locked" : secHiddenNow ? "Hidden" : "Selected"}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Section Actions */}
                <div className="control-group">
                  <label className="control-label">Section Actions</label>
                  <div
                    className="insp-quick-actions"
                    role="group"
                    aria-label="Section management actions"
                  >
                    <button
                      type="button"
                      className="insp-qa-btn"
                      title={
                        secAdv.locked
                          ? "Unlock section to reorder"
                          : canUp
                            ? "Move section up"
                            : "Already first section"
                      }
                      disabled={!canUp}
                      style={{ color: "#1E2226", opacity: canUp ? 1 : 0.4 }}
                      onClick={() => sectionMgr.moveSectionUp(secId)}
                    >
                      <span className="insp-qa-ico" aria-hidden="true">
                        ↑
                      </span>
                      <span>Move Up</span>
                    </button>
                    <button
                      type="button"
                      className="insp-qa-btn"
                      title={
                        secAdv.locked
                          ? "Unlock section to reorder"
                          : canDown
                            ? "Move section down"
                            : "Already last section"
                      }
                      disabled={!canDown}
                      style={{ color: "#1E2226", opacity: canDown ? 1 : 0.4 }}
                      onClick={() => sectionMgr.moveSectionDown(secId)}
                    >
                      <span className="insp-qa-ico" aria-hidden="true">
                        ↓
                      </span>
                      <span>Move Down</span>
                    </button>
                    <button
                      type="button"
                      className="insp-qa-btn"
                      title="Duplicate section (Ctrl+D)"
                      style={{ color: "#1E2226" }}
                      onClick={() => sectionMgr.duplicateSection(secId)}
                    >
                      <span className="insp-qa-ico" aria-hidden="true">
                        ⧉
                      </span>
                      <span>Duplicate</span>
                    </button>
                    <button
                      type="button"
                      className="insp-qa-btn"
                      title={secAdv.locked ? "Unlock section to delete" : "Delete section"}
                      disabled={Boolean(secAdv.locked)}
                      style={{
                        color: "#DC2626",
                        opacity: secAdv.locked ? 0.4 : 1,
                      }}
                      onClick={() => setConfirmDeleteSecId(isConfirmingDelete ? null : secId)}
                    >
                      <span className="insp-qa-ico" aria-hidden="true">
                        ✕
                      </span>
                      <span>Delete</span>
                    </button>
                  </div>

                  {isConfirmingDelete && !secAdv.locked && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm section deletion"
                      style={{
                        marginTop: 8,
                        padding: "9px 10px",
                        borderRadius: 8,
                        background: "rgba(220, 38, 38, 0.08)",
                        border: "1px solid rgba(220, 38, 38, 0.28)",
                        fontSize: "0.74rem",
                        color: "#7F1D1D",
                      }}
                    >
                      <div style={{ marginBottom: 7, fontWeight: 600 }}>
                        Delete &ldquo;{secDisplayName}&rdquo; and its elements?
                      </div>
                      <div className="segmented-row">
                        <button
                          type="button"
                          className="seg-btn"
                          style={{
                            background: "#DC2626",
                            color: "#FFFFFF",
                            borderColor: "#DC2626",
                          }}
                          onClick={() => {
                            setConfirmDeleteSecId(null);
                            sectionMgr.deleteSection(secId);
                          }}
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="seg-btn"
                          onClick={() => setConfirmDeleteSecId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section Appearance */}
                <div className="control-group">
                  <label className="control-label">Section Appearance</label>
                  <div
                    className="color-pickers-row"
                    style={{ gridTemplateColumns: "1fr auto", alignItems: "center", marginBottom: 8 }}
                  >
                    <label className="color-field">
                      <span>Background</span>
                      <input
                        type="color"
                        aria-label="Section background color"
                        value={
                          secApp.bgColor && secApp.bgColor.startsWith("#")
                            ? secApp.bgColor
                            : theme.bg.startsWith("#")
                              ? theme.bg
                              : "#FFFFFF"
                        }
                        onChange={(e) =>
                          sectionMgr.updateSectionData(secId, { bgColor: e.target.value }, true)
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className="btn-tiny"
                      disabled={!secApp.bgColor}
                      style={{ opacity: secApp.bgColor ? 1 : 0.45 }}
                      onClick={() =>
                        sectionMgr.updateSectionData(
                          secId,
                          { bgColor: undefined, sectionBg: undefined },
                          true
                        )
                      }
                    >
                      Reset
                    </button>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                    {sectionBgSwatches.map((sw) => {
                      const active = (secApp.bgColor || "") === sw.value;
                      return (
                        <button
                          key={sw.label}
                          type="button"
                          title={sw.label}
                          onClick={() =>
                            sectionMgr.updateSectionData(
                              secId,
                              { bgColor: sw.value || undefined, sectionBg: undefined },
                              true
                            )
                          }
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 999,
                            border: active ? "2px solid #4E7276" : "1px solid rgba(128,128,128,0.4)",
                            background:
                              sw.value === ""
                                ? "repeating-conic-gradient(#d4d4d8 0 25%, #fff 0 50%) 50% / 8px 8px"
                                : sw.value,
                            cursor: "pointer",
                          }}
                        />
                      );
                    })}
                  </div>

                  <label className="select-field" style={{ marginBottom: 7 }}>
                    <span>
                      Vertical Padding:{" "}
                      <strong>{secApp.paddingY !== undefined ? `${secApp.paddingY}px` : "Auto"}</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={160}
                      step={4}
                      value={secApp.paddingY ?? 0}
                      {...rangeTxProps("Adjust Section Padding")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        sectionMgr.updateSectionData(secId, { paddingY: v > 0 ? v : undefined }, false);
                      }}
                    />
                  </label>

                  <label className="select-field" style={{ marginBottom: 7 }}>
                    <span>
                      Horizontal Padding:{" "}
                      <strong>{secApp.paddingX !== undefined ? `${secApp.paddingX}px` : "Auto"}</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={120}
                      step={4}
                      value={secApp.paddingX ?? 0}
                      {...rangeTxProps("Adjust Section Padding")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        sectionMgr.updateSectionData(secId, { paddingX: v > 0 ? v : undefined }, false);
                      }}
                    />
                  </label>

                  <label className="select-field" style={{ marginBottom: 9 }}>
                    <span>
                      Bottom Spacing: <strong>{secApp.spacingBottom ?? 0}px</strong>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={160}
                      step={4}
                      value={secApp.spacingBottom ?? 0}
                      {...rangeTxProps("Adjust Section Spacing")}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        sectionMgr.updateSectionData(
                          secId,
                          { spacingBottom: v > 0 ? v : undefined },
                          false
                        );
                      }}
                    />
                  </label>

                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: "0.72rem",
                        color: "#475569",
                        marginBottom: 5,
                      }}
                    >
                      Alignment
                    </span>
                    <div
                      className="segmented-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                        gap: 4,
                      }}
                    >
                      {(
                        [
                          { id: "auto", label: "Auto" },
                          { id: "left", label: "Left" },
                          { id: "center", label: "Center" },
                          { id: "right", label: "Right" },
                        ] as { id: SectionContentAlign; label: string }[]
                      ).map((al) => (
                        <button
                          key={al.id}
                          type="button"
                          className={`seg-btn ${(secApp.contentAlign || "auto") === al.id ? "active" : ""}`}
                          style={{ padding: "6px 2px", fontSize: "0.7rem" }}
                          onClick={() =>
                            sectionMgr.updateSectionData(
                              secId,
                              { contentAlign: al.id === "auto" ? undefined : al.id },
                              true
                            )
                          }
                        >
                          {al.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Section Layout (Column Width + Desktop/Mobile Responsive Controls) */}
                <div className="control-group">
                  <label className="control-label">Section Layout</label>
                  <span
                    style={{
                      display: "block",
                      fontSize: "0.72rem",
                      color: "#475569",
                      marginBottom: 5,
                    }}
                  >
                    Column Width
                  </span>
                  <div className="segmented-row" style={{ flexWrap: "wrap", marginBottom: 10 }}>
                    {[
                      { label: "Full", span: 12 },
                      { label: "2/3", span: 8 },
                      { label: "60%", span: 7 },
                      { label: "50%", span: 6 },
                      { label: "40%", span: 5 },
                      { label: "1/3", span: 4 },
                    ].map((opt) => (
                      <button
                        key={opt.span}
                        type="button"
                        className={`seg-btn ${secLayout.colSpan === opt.span ? "active" : ""}`}
                        onClick={() => sectionMgr.setSectionSpan(secId, opt.span)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Responsive Device Switcher */}
                  <div className="segmented-row" style={{ marginBottom: 9 }}>
                    <button
                      type="button"
                      className={`seg-btn ${device === "desktop" ? "active" : ""}`}
                      onClick={() => setDevice("desktop")}
                    >
                      Desktop Layout
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${device === "mobile" ? "active" : ""}`}
                      onClick={() => setDevice("mobile")}
                    >
                      Mobile Layout
                    </button>
                  </div>

                  {device === "desktop" ? (
                    <div>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          color: "#475569",
                          marginBottom: 5,
                        }}
                      >
                        Desktop Max Width
                      </span>
                      <div
                        className="segmented-row"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                          gap: 4,
                          marginBottom: 8,
                        }}
                      >
                        {(
                          [
                            { id: "full", label: "Full" },
                            { id: "wide", label: "Wide" },
                            { id: "standard", label: "Std" },
                            { id: "narrow", label: "Narrow" },
                          ] as { id: SectionDesktopMaxWidth; label: string }[]
                        ).map((mw) => (
                          <button
                            key={mw.id}
                            type="button"
                            className={`seg-btn ${(secLayout.desktopMaxWidth || "full") === mw.id ? "active" : ""}`}
                            style={{ padding: "6px 2px", fontSize: "0.7rem" }}
                            onClick={() =>
                              sectionMgr.updateSectionData(
                                secId,
                                { desktopMaxWidth: mw.id === "full" ? undefined : mw.id },
                                true
                              )
                            }
                          >
                            {mw.label}
                          </button>
                        ))}
                      </div>
                      <label className="toggle-line" style={{ padding: "6px 9px", fontSize: "0.74rem" }}>
                        <span>Hide on Desktop</span>
                        <input
                          type="checkbox"
                          checked={Boolean(secLayout.hideOnDesktop)}
                          onChange={(e) =>
                            sectionMgr.updateSectionData(
                              secId,
                              { hideOnDesktop: e.target.checked || undefined },
                              true
                            )
                          }
                        />
                      </label>
                    </div>
                  ) : (
                    <div>
                      <span
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          color: "#475569",
                          marginBottom: 5,
                        }}
                      >
                        Mobile Container Width
                      </span>
                      <div className="segmented-row" style={{ marginBottom: 8 }}>
                        <button
                          type="button"
                          className={`seg-btn ${secLayout.mobileWidth === "full" ? "active" : ""}`}
                          onClick={() =>
                            sectionMgr.updateSectionData(secId, { mobileWidth: undefined }, true)
                          }
                        >
                          Full (100%)
                        </button>
                        <button
                          type="button"
                          className={`seg-btn ${secLayout.mobileWidth === "compact" ? "active" : ""}`}
                          onClick={() =>
                            sectionMgr.updateSectionData(secId, { mobileWidth: "compact" }, true)
                          }
                        >
                          Inset (92%)
                        </button>
                      </div>

                      <span
                        style={{
                          display: "block",
                          fontSize: "0.72rem",
                          color: "#475569",
                          marginBottom: 5,
                        }}
                      >
                        Mobile Padding Density
                      </span>
                      <div className="segmented-row" style={{ marginBottom: 8 }}>
                        {(
                          [
                            { id: "auto", label: "Auto" },
                            { id: "compact", label: "Compact" },
                            { id: "roomy", label: "Roomy" },
                          ] as { id: SectionMobilePaddingMode; label: string }[]
                        ).map((mp) => (
                          <button
                            key={mp.id}
                            type="button"
                            className={`seg-btn ${(secLayout.mobilePadding || "auto") === mp.id ? "active" : ""}`}
                            onClick={() =>
                              sectionMgr.updateSectionData(
                                secId,
                                { mobilePadding: mp.id === "auto" ? undefined : mp.id },
                                true
                              )
                            }
                          >
                            {mp.label}
                          </button>
                        ))}
                      </div>

                      <label className="toggle-line" style={{ padding: "6px 9px", fontSize: "0.74rem" }}>
                        <span>Hide on Mobile</span>
                        <input
                          type="checkbox"
                          checked={Boolean(secLayout.hideOnMobile)}
                          onChange={(e) =>
                            sectionMgr.updateSectionData(
                              secId,
                              { hideOnMobile: e.target.checked || undefined },
                              true
                            )
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Advanced Section Settings */}
                <div className="control-group">
                  <label className="control-label">Advanced</label>
                  <label
                    className="toggle-line"
                    style={{ padding: "7px 9px", fontSize: "0.75rem", marginBottom: 6 }}
                  >
                    <span>Visible on Published Site</span>
                    <input
                      type="checkbox"
                      checked={!secAdv.hidden}
                      onChange={(e) =>
                        sectionMgr.updateSectionData(
                          secId,
                          { hidden: e.target.checked ? undefined : true },
                          true
                        )
                      }
                    />
                  </label>
                  <label
                    className="toggle-line"
                    style={{ padding: "7px 9px", fontSize: "0.75rem", marginBottom: 8 }}
                  >
                    <span>Lock Section (Protect Order &amp; Content)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(secAdv.locked)}
                      onChange={(e) =>
                        sectionMgr.updateSectionData(
                          secId,
                          { locked: e.target.checked ? true : undefined },
                          true
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="seg-btn"
                    style={{ width: "100%", textAlign: "center" }}
                    onClick={() => sectionMgr.resetSectionStyles(secId)}
                  >
                    ↺ Reset Section Styles
                  </button>
                </div>

                {/* Contextual Section Motion Inspector (Lazy-loaded when active or requested) */}
                {(() => {
                  const hasSecMotion =
                    motions.bindings.some((b) => b.targetId === secId) ||
                    pendingMotionConflict?.targetId === secId ||
                    inspectorFocusTarget?.section === "motion";
                  return (
                    <div ref={motionPropsRef} className="control-group">
                      {hasSecMotion ? (
                        <Suspense
                          fallback={
                            <div style={{ fontSize: "0.72rem", color: "#64748b", padding: "6px 0" }}>
                              Loading Motion Inspector...
                            </div>
                          }
                        >
                          <MotionInspectorSection
                            targetId={secId}
                            targetType="section"
                            locked={secAdv.locked}
                          />
                        </Suspense>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                          }}
                        >
                          <label className="control-label" style={{ margin: 0 }}>
                            Section Motion
                          </label>
                          <div style={{ display: "inline-flex", gap: 4 }}>
                            {copiedMotions && copiedMotions.length > 0 && (
                              <button
                                type="button"
                                className="btn-tiny"
                                aria-label="Paste motions"
                                disabled={secAdv.locked}
                                onClick={() =>
                                  pasteMotionsToTarget({
                                    targetId: secId,
                                    targetType: "section",
                                    targetLabel: secDisplayName,
                                  })
                                }
                              >
                                Paste ({copiedMotions.length})
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-tiny"
                              disabled={secAdv.locked}
                              onClick={() => {
                                setMotionLibraryTargetFilter("section");
                                setActiveDrawerPanel("animate");
                              }}
                            >
                              + Add Animation
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <button
                  type="button"
                  className="btn-secondary-full"
                  onClick={() => sectionMgr.selectSection(null)}
                >
                  ← Back to Portfolio Overview
                </button>
              </div>
            );
          })()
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
                    const adv = readSectionAdvanced(sec);
                    const hiddenNow = isSectionHiddenForDevice(sec, device);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        className="layer-item"
                        onClick={() => sectionMgr.selectSection(sec.id)}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            opacity: hiddenNow ? 0.55 : 1,
                          }}
                        >
                          {getSectionDisplayName(sec).toUpperCase()}
                          {span < 12 ? ` (${span}/12)` : ""}
                          {adv.locked ? " 🔒" : ""}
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
                {isAtomicSaveRpcEnabled() && activePortfolioId && onOpenVersionHistory && (
                  <button type="button" className="seg-btn" onClick={onOpenVersionHistory}>
                    ⏱ Version History
                  </button>
                )}
                {isR2AssetEngineEnabled() && onOpenAssetLibrary && (
                  <button type="button" className="seg-btn" onClick={onOpenAssetLibrary}>
                    🗂 Asset Library
                  </button>
                )}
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
