import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { IconDuplicate, IconLock, IconTrash } from "@/components/common/EditorActionIcons";

const CanvasOriginPickerOverlay = lazy(
  () => import("@/features/editor/motion/CanvasOriginPickerOverlay")
);
import { MeyuMascot } from "@/components/common/MeyuMascot";
import {
  CORNER_KEYS,
  CORNER_LABELS,
  CORNER_SHORT_LABELS,
  computeCornerCss,
  getCornerPixelRadii,
  resolveEffectiveCorners,
  supportsCornerCustomization,
  updateCornersConfig,
} from "@/engines/canvas/cornerEngine";
import { tagCanvasElements } from "@/engines/canvas/elementTargets";
import {
  applyOverrideToDom,
  getAppIconMeta,
  normalizeUserUrl,
  resolveAppIconVisual,
  type IconColorMode,
  type IconShape,
} from "@/engines/canvas/overrideEngine";
import type { RenderContext } from "@/engines/renderer/navHelpers";
import { PortfolioSectionNode } from "@/engines/renderer/PortfolioSectionNode";
import { StickySidebarView } from "@/engines/renderer/StickySidebarView";
import {
  buildSectionStaggerMap,
  getOwningSectionIdFromElementId,
  getSectionDisplayName,
  isSectionHiddenForDevice,
  readSectionAdvanced,
} from "@/features/editor/sectionManager";
import { computeCanvasCssVars, isHexDark } from "@/features/editor/themeUtils";
import { refreshSignedAssetUrls } from "@/services/assets/assetClient";
import {
  assetUrlCache,
  collectAssetIdsFromValue,
  extractAssetId,
  resolveAssetUrlSync,
} from "@/services/assets/assetResolver";
import type { MotionRuntimeController } from "@/engines/motion/runtime/motionRuntime";
import { useEditorStore } from "@/stores/editorStore";
import type { CornerKey, FreeElement, SectionInstance, ThemeConfig } from "@/types/editor";

const SNAP_THRESHOLD = 6;

const EDITABLE_LEAF_SELECTOR =
  "[data-ce-ready='true'], [data-bind], [data-nested], [data-list], [data-nested-list], [data-aside], [data-aside-social]";

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback for restricted clipboard contexts
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function buildSectionImagePatch(
  sec: SectionInstance,
  uploadKind: string,
  idx: number,
  dataUrl: string
): Record<string, unknown> | null {
  switch (uploadKind) {
    case "about-photo":
      return { photo: dataUrl };
    case "hero-portrait":
    case "bento-avatar":
    case "terminal-portrait":
    case "brutal-portrait":
    case "zen-portrait":
    case "polaroid-portrait":
    case "cyber-portrait":
    case "os-portrait":
    case "broadsheet-portrait":
      return { portrait: dataUrl };
    case "zen-study": {
      const studies = Array.isArray(sec.data.studies) ? [...sec.data.studies] : [];
      if (idx < 0 || idx >= studies.length) return null;
      studies[idx] = { ...(studies[idx] as Record<string, unknown>), image: dataUrl };
      return { studies };
    }
    case "polaroid-shot": {
      const polaroids = Array.isArray(sec.data.polaroids) ? [...sec.data.polaroids] : [];
      if (idx < 0 || idx >= polaroids.length) return null;
      polaroids[idx] = { ...(polaroids[idx] as Record<string, unknown>), image: dataUrl };
      return { polaroids };
    }
    case "deck-card": {
      const cards = Array.isArray(sec.data.cards) ? [...sec.data.cards] : [];
      if (idx < 0 || idx >= cards.length) return null;
      cards[idx] = { ...(cards[idx] as Record<string, unknown>), image: dataUrl };
      return { cards };
    }
    case "masonry-shot":
    case "project-cover": {
      const items = Array.isArray(sec.data.items) ? [...sec.data.items] : [];
      if (idx < 0 || idx >= items.length) return null;
      items[idx] = { ...(items[idx] as Record<string, unknown>), image: dataUrl };
      return { items };
    }
    case "blank-block-photo": {
      const blocks = Array.isArray(sec.data.blocks) ? [...sec.data.blocks] : [];
      if (idx < 0 || idx >= blocks.length) return null;
      blocks[idx] = { ...(blocks[idx] as Record<string, unknown>), image: dataUrl };
      return { blocks };
    }
    default:
      return null;
  }
}

function createDefaultBlankBlock(kind: string): Record<string, unknown> {
  switch (kind) {
    case "heading":
      return { kind: "heading", text: "New Subheading" };
    case "photo":
      return { kind: "photo", image: "", caption: "Photo" };
    case "button":
      return { kind: "button", text: "Call to Action →" };
    case "card":
      return {
        kind: "card",
        title: "Highlight Card",
        text: "Double-click to customize this card.",
      };
    default:
      return {
        kind: "text",
        text: "Double-click to write your custom paragraph copy here.",
      };
  }
}

function buildBoundTextPatch(
  sec: SectionInstance,
  node: HTMLElement,
  newText: string
): Record<string, unknown> | null {
  const d = node.dataset;
  if (d.bind) {
    return { [d.bind]: newText };
  }
  if (d.nestedList) {
    const arrKey = d.nestedList;
    const idx = Number(d.idx);
    const field = d.field;
    const subIdx = Number(d.subIdx);
    const list = Array.isArray(sec.data[arrKey]) ? [...(sec.data[arrKey] as unknown[])] : [];
    if (!field || Number.isNaN(idx) || idx < 0 || idx >= list.length) return null;
    const entry = { ...(list[idx] as Record<string, unknown>) };
    const subList = Array.isArray(entry[field]) ? [...(entry[field] as unknown[])] : [];
    if (Number.isNaN(subIdx) || subIdx < 0 || subIdx >= subList.length) return null;
    subList[subIdx] = newText;
    entry[field] = subList;
    list[idx] = entry;
    return { [arrKey]: list };
  }
  if (d.nested) {
    const arrKey = d.nested;
    const idx = Number(d.idx);
    const field = d.field;
    const list = Array.isArray(sec.data[arrKey]) ? [...(sec.data[arrKey] as unknown[])] : [];
    if (!field || Number.isNaN(idx) || idx < 0 || idx >= list.length) return null;
    list[idx] = { ...(list[idx] as Record<string, unknown>), [field]: newText };
    return { [arrKey]: list };
  }
  if (d.list) {
    const arrKey = d.list;
    const idx = Number(d.idx);
    const list = Array.isArray(sec.data[arrKey]) ? [...(sec.data[arrKey] as unknown[])] : [];
    if (Number.isNaN(idx) || idx < 0 || idx >= list.length) return null;
    list[idx] = newText;
    return { [arrKey]: list };
  }
  return null;
}

interface MarqueeBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SelectionRect {
  left: number;
  top: number;
  width: number;
  height: number;
  locked: boolean;
}

interface SectionOverlayRect {
  secId: string;
  label: string;
  left: number;
  top: number;
  width: number;
  height: number;
  locked: boolean;
  hidden: boolean;
}

function groupSectionsIntoRows(sections: SectionInstance[]): SectionInstance[][] {
  const rows: SectionInstance[][] = [];
  let i = 0;
  while (i < sections.length) {
    const cur = sections[i];
    const span = Number(cur.data.colSpan || 12);
    if (span < 12 && i + 1 < sections.length) {
      const next = sections[i + 1];
      const nextSpan = Number(next.data.colSpan || 12);
      if (span + nextSpan <= 12) {
        rows.push([cur, next]);
        i += 2;
        continue;
      }
    }
    rows.push([cur]);
    i += 1;
  }
  return rows;
}

export function PortfolioCanvas({
  canvasRef,
  previewViewportRef,
  onRequestImageUpload,
  canvasScale = 1,
  desktopWidth,
}: {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  previewViewportRef?: React.RefObject<HTMLElement | null>;
  onRequestImageUpload: (callback: (dataUrl: string) => void) => void;
  canvasScale?: number;
  desktopWidth?: number;
}) {
  const theme = useEditorStore((s) => s.theme);
  const sidebarData = useEditorStore((s) => s.sidebarData);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const inlineTextMap = useEditorStore((s) => s.inlineTextMap);
  const groups = useEditorStore((s) => s.groups);
  const motions = useEditorStore((s) => s.motions);
  const continuousMotionPaused = useEditorStore((s) => s.continuousMotionPaused);
  const draggingMotionPreset = useEditorStore((s) => s.draggingMotionPreset);
  const motionPreviewRequest = useEditorStore((s) => s.motionPreviewRequest);
  const motionScrubRequest = useEditorStore((s) => s.motionScrubRequest);
  const pickingMotionOriginBindingId = useEditorStore((s) => s.pickingMotionOriginBindingId);
  const device = useEditorStore((s) => s.device);
  const editMode = useEditorStore((s) => s.editMode);
  const touchSelectMode = useEditorStore((s) => s.touchSelectMode);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const cornerEditMode = useEditorStore((s) => s.cornerEditMode);
  const activeCorner = useEditorStore((s) => s.activeCorner);

  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElements = useEditorStore((s) => s.selectElements);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const setActiveCorner = useEditorStore((s) => s.setActiveCorner);
  const updateFreeElement = useEditorStore((s) => s.updateFreeElement);
  const updateSectionData = useEditorStore((s) => s.updateSectionData);
  const updateSidebarData = useEditorStore((s) => s.updateSidebarData);
  const addFreeElement = useEditorStore((s) => s.addFreeElement);
  const addSection = useEditorStore((s) => s.addSection);
  const deleteSelectedElements = useEditorStore((s) => s.deleteSelectedElements);
  const duplicateSelectedElements = useEditorStore((s) => s.duplicateSelectedElements);
  const toggleLockSelectedElements = useEditorStore((s) => s.toggleLockSelectedElements);
  const commitBatchMove = useEditorStore((s) => s.commitBatchMove);
  const setInlineText = useEditorStore((s) => s.setInlineText);
  const openLauncher = useEditorStore((s) => s.openLauncher);
  const showToast = useEditorStore((s) => s.showToast);
  const setContinuousMotionPaused = useEditorStore((s) => s.setContinuousMotionPaused);
  const setDraggingMotionPreset = useEditorStore((s) => s.setDraggingMotionPreset);
  const clearMotionPreview = useEditorStore((s) => s.clearMotionPreview);
  const clearMotionScrub = useEditorStore((s) => s.clearMotionScrub);
  const setPickingMotionOriginBindingId = useEditorStore((s) => s.setPickingMotionOriginBindingId);

  const [marquee, setMarquee] = useState<MarqueeBox | null>(null);
  const [selRect, setSelRect] = useState<SelectionRect | null>(null);
  const [secSelRect, setSecSelRect] = useState<SectionOverlayRect | null>(null);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const [secHoverRect, setSecHoverRect] = useState<SectionOverlayRect | null>(null);
  const [previewSectionOverrides, setPreviewSectionOverrides] = useState<
    Record<string, Record<string, unknown>>
  >({});
  const [previewThemeInverted, setPreviewThemeInverted] = useState(false);
  const [loadedVideoEmbedIds, setLoadedVideoEmbedIds] = useState<Record<string, boolean>>({});
  const [assetCacheVersion, setAssetCacheVersion] = useState(0);
  const [cornerDragTip, setCornerDragTip] = useState<{
    corner: CornerKey;
    label: string;
    left: number;
    top: number;
  } | null>(null);
  const [motionDropTarget, setMotionDropTarget] = useState<{
    valid: boolean;
    targetType: "component" | "section";
    targetId: string | null;
    left: number;
    top: number;
    width: number;
    height: number;
    label: string;
    reason?: string;
  } | null>(null);
  const hoveredSecIdRef = useRef<string | null>(null);
  const isDraggingRef = useRef(false);
  const selOverlayRef = useRef<HTMLDivElement | null>(null);
  const quickBarRef = useRef<HTMLDivElement | null>(null);
  const rotHandleRef = useRef<HTMLButtonElement | null>(null);
  const guideXRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimersRef = useRef<WeakMap<HTMLElement, number>>(new WeakMap());
  const motionControllerRef = useRef<MotionRuntimeController | null>(null);
  const editTempPreviewCtrlRef = useRef<MotionRuntimeController | null>(null);
  const editScrubCtrlRef = useRef<MotionRuntimeController | null>(null);
  const editScrubKeyRef = useRef<string | null>(null);
  const continuousPausedRef = useRef(continuousMotionPaused);
  continuousPausedRef.current = continuousMotionPaused;

  const isEdit = editMode === "edit";
  const activeOverrides = elementOverrides[device] ?? {};

  const hasLegacyAnims = useMemo(() => {
    const check = (map: Record<string, { anim?: { name?: string } }> | undefined) =>
      Object.values(map ?? {}).some((ov) => Boolean(ov?.anim?.name && ov.anim.name !== "none"));
    return check(elementOverrides.desktop) || check(elementOverrides.mobile);
  }, [elementOverrides]);

  const hasAnyMotions = motions.bindings.length > 0 || hasLegacyAnims;

  const hasContinuousMotion = useMemo(() => {
    if (
      motions.bindings.some(
        (b) => b.enabled && (b.trigger.type === "loop" || b.timing.iterations === "infinite")
      )
    ) {
      return true;
    }
    const loopLegacy = new Set([
      "float-gentle",
      "float",
      "pulse-soft",
      "pulse",
      "breathe",
      "wiggle",
      "glow",
      "spin-slow",
    ]);
    const checkLoop = (map: Record<string, { anim?: { name?: string } }> | undefined) =>
      Object.values(map ?? {}).some((ov) =>
        Boolean(ov?.anim?.name && loopLegacy.has(ov.anim.name.trim().toLowerCase()))
      );
    return checkLoop(elementOverrides.desktop) || checkLoop(elementOverrides.mobile);
  }, [motions, elementOverrides]);

  // Subscribe to runtime signed asset URL cache updates (no-op unless `pf-asset://` refs are present)
  useEffect(() => {
    return assetUrlCache.subscribe(() => {
      setAssetCacheVersion((v) => v + 1);
    });
  }, []);

  // Hydrate or refresh any `pf-asset://<uuid>` references found in the active document
  useEffect(() => {
    const ids = collectAssetIdsFromValue(sections);
    collectAssetIdsFromValue(freeElements, ids);
    collectAssetIdsFromValue(sidebarData, ids);
    if (ids.size === 0) return;
    void refreshSignedAssetUrls(Array.from(ids));
  }, [sections, freeElements, sidebarData, assetCacheVersion]);

  // Auto-recover if an image or direct video backed by a short-lived signed URL fails to load after expiry
  useEffect(() => {
    const root = canvasRef.current;
    if (!root) return;
    const onMediaError = (ev: Event) => {
      const media = ev.target;
      if (!(media instanceof HTMLImageElement) && !(media instanceof HTMLVideoElement)) return;
      const assetId = media.dataset.assetId;
      if (!assetId || media.dataset.assetRetried === "1") return;
      media.dataset.assetRetried = "1";
      assetUrlCache.invalidate(assetId);
      void refreshSignedAssetUrls([assetId], true);
    };
    root.addEventListener("error", onMediaError, true);
    return () => root.removeEventListener("error", onMediaError, true);
  }, [canvasRef]);

  // Reset preview-only local state whenever returning to Edit mode (never mutates saved document or history)
  useEffect(() => {
    if (editMode === "edit") {
      setPreviewSectionOverrides({});
      setPreviewThemeInverted(false);
      setLoadedVideoEmbedIds({});
    }
  }, [editMode]);

  const effectiveTheme = useMemo<ThemeConfig>(() => {
    if (isEdit || !previewThemeInverted) return theme;
    const currentlyDark = isHexDark(theme.bg);
    if (currentlyDark) {
      return {
        ...theme,
        bg: "#F7F5F0",
        surface: "#FFFFFF",
        text: "#181716",
        muted: "#5C5852",
        firstName: "#78736E",
        accent: isHexDark(theme.accent) ? theme.accent : "#181716",
      };
    }
    return {
      ...theme,
      bg: "#111111",
      surface: "#1A1A1A",
      text: "#EDEDEA",
      muted: "#9A9690",
      firstName: "#8F8A85",
      accent: isHexDark(theme.accent) ? "#E8E4DF" : theme.accent,
    };
  }, [theme, isEdit, previewThemeInverted]);

  const effectiveSections = useMemo(() => {
    if (isEdit || Object.keys(previewSectionOverrides).length === 0) return sections;
    return sections.map((sec) => {
      const ov = previewSectionOverrides[sec.id];
      if (!ov) return sec;
      return { ...sec, data: { ...sec.data, ...ov } };
    });
  }, [sections, isEdit, previewSectionOverrides]);

  const effectiveSectionsRef = useRef<SectionInstance[]>(effectiveSections);
  effectiveSectionsRef.current = effectiveSections;

  const renderCtx: RenderContext = useMemo(
    () => ({ sections: effectiveSections, theme: effectiveTheme, sidebarData, isEdit }),
    [effectiveSections, effectiveTheme, sidebarData, isEdit]
  );

  const canvasVars = useMemo(
    () => computeCanvasCssVars(effectiveTheme) as CSSProperties,
    [effectiveTheme]
  );
  const rows = useMemo(() => groupSectionsIntoRows(effectiveSections), [effectiveSections]);

  // Expand selection to include group members
  const expandWithGroups = useCallback(
    (id: string): string[] => {
      const grp = groups.find((g) => g.memberIds.includes(id));
      return grp ? [...grp.memberIds] : [id];
    },
    [groups]
  );

  const scale = canvasScale > 0 ? canvasScale : 1;

  const isElementInLockedSection = useCallback(
    (elId: string): boolean => {
      const ownerId = getOwningSectionIdFromElementId(elId, sections);
      if (!ownerId) return false;
      const owner = sections.find((s) => s.id === ownerId);
      return Boolean(owner?.data?.locked);
    },
    [sections]
  );

  // Measure a section wrapper in unscaled canvas coordinates (editor-only overlay)
  const measureSectionOverlay = useCallback(
    (secId: string | null): SectionOverlayRect | null => {
      const canvasEl = canvasRef.current;
      if (!canvasEl || !isEdit || !secId) return null;
      const sec = sections.find((s) => s.id === secId);
      if (!sec) return null;
      const node = canvasEl.querySelector<HTMLElement>(
        `.pf-section-wrap[data-sec-id="${CSS.escape(secId)}"]`
      );
      if (!node) return null;
      const cRect = canvasEl.getBoundingClientRect();
      const r = node.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      const adv = readSectionAdvanced(sec);
      return {
        secId,
        label: getSectionDisplayName(sec),
        left: (r.left - cRect.left) / scale + canvasEl.scrollLeft,
        top: (r.top - cRect.top) / scale + canvasEl.scrollTop,
        width: r.width / scale,
        height: r.height / scale,
        locked: Boolean(adv.locked),
        hidden: isSectionHiddenForDevice(sec, device),
      };
    },
    [canvasRef, isEdit, sections, scale, device]
  );

  // Compute selection overlay bounding box (in unscaled canvas coordinates)
  const recomputeSelectionBox = useCallback(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit || selectedElementIds.length === 0) {
      setSelRect(null);
      return;
    }
    const cRect = canvasEl.getBoundingClientRect();
    let minL = Infinity;
    let minT = Infinity;
    let maxR = -Infinity;
    let maxB = -Infinity;
    let anyLocked = false;
    let found = 0;

    selectedElementIds.forEach((id) => {
      const node = canvasEl.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
      if (!node || node.style.display === "none") return;
      const r = node.getBoundingClientRect();
      minL = Math.min(minL, (r.left - cRect.left) / scale + canvasEl.scrollLeft);
      minT = Math.min(minT, (r.top - cRect.top) / scale + canvasEl.scrollTop);
      maxR = Math.max(maxR, (r.right - cRect.left) / scale + canvasEl.scrollLeft);
      maxB = Math.max(maxB, (r.bottom - cRect.top) / scale + canvasEl.scrollTop);
      if (activeOverrides[id]?.locked || isElementInLockedSection(id)) anyLocked = true;
      found++;
    });

    if (found === 0) {
      setSelRect(null);
      return;
    }
    setSelRect({
      left: minL,
      top: minT,
      width: Math.max(16, maxR - minL),
      height: Math.max(16, maxB - minT),
      locked: anyLocked,
    });
  }, [canvasRef, isEdit, selectedElementIds, activeOverrides, scale, isElementInLockedSection]);

  // Synchronize editor-only section selection & hover overlays with live DOM boundaries
  useEffect(() => {
    if (!isEdit) {
      setSecSelRect(null);
      setSecHoverRect(null);
      setHoveredSectionId(null);
      hoveredSecIdRef.current = null;
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      const nextSelected =
        selectedSectionId && selectedElementIds.length === 0
          ? measureSectionOverlay(selectedSectionId)
          : null;
      setSecSelRect(nextSelected);
      const nextHovered =
        hoveredSectionId && hoveredSectionId !== selectedSectionId && !marquee
          ? measureSectionOverlay(hoveredSectionId)
          : null;
      setSecHoverRect(nextHovered);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    isEdit,
    selectedSectionId,
    selectedElementIds.length,
    hoveredSectionId,
    marquee,
    sections,
    theme,
    device,
    scale,
    measureSectionOverlay,
  ]);

  // Keep section & element overlays aligned if canvas/section layout resizes
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      recomputeSelectionBox();
      if (selectedSectionId && selectedElementIds.length === 0) {
        setSecSelRect(measureSectionOverlay(selectedSectionId));
      }
      if (hoveredSecIdRef.current && hoveredSecIdRef.current !== selectedSectionId) {
        setSecHoverRect(measureSectionOverlay(hoveredSecIdRef.current));
      }
    });
    ro.observe(canvasEl);
    return () => ro.disconnect();
  }, [
    canvasRef,
    isEdit,
    selectedSectionId,
    selectedElementIds.length,
    recomputeSelectionBox,
    measureSectionOverlay,
  ]);

  // Tag manipulable elements, apply active device overrides, restore inline text, and bind interactive preview widgets
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    // 1. Tag every manipulable element across all sections + sticky sidebar (all 15 templates)
    const taggedNodes = tagCanvasElements(canvasEl);
    taggedNodes.forEach((node) => {
      const elId = node.dataset.elId;
      if (!elId) return;
      const ownerSecId = node.closest<HTMLElement>(".pf-section-wrap")?.dataset.secId;
      const hasPreviewOverride =
        !isEdit && ownerSecId ? Boolean(previewSectionOverrides[ownerSecId]) : false;
      if (
        !hasPreviewOverride &&
        inlineTextMap[elId] !== undefined &&
        node.childElementCount === 0
      ) {
        node.textContent = inlineTextMap[elId];
      }
      applyOverrideToDom(node, activeOverrides[elId]);
      node.classList.toggle("is-el-selected", isEdit && selectedElementIds.includes(elId));
    });

    // Convert static contenteditable="true" in edit mode to double-click activation so
    // single-click dragging is smooth and Edit mode renders identically to Preview mode
    if (isEdit) {
      canvasEl.querySelectorAll<HTMLElement>("[contenteditable='true']").forEach((node) => {
        if (document.activeElement === node) return;
        node.dataset.ceReady = "true";
        node.setAttribute("contenteditable", "false");
      });
    }

    // 2. Apply overrides to freeform elements
    canvasEl.querySelectorAll<HTMLElement>(".free-el").forEach((node) => {
      const elId = node.dataset.elId;
      if (!elId) return;
      applyOverrideToDom(node, activeOverrides[elId]);
      node.classList.toggle("is-el-selected", isEdit && selectedElementIds.includes(elId));
    });

    recomputeSelectionBox();
  }, [
    canvasRef,
    sections,
    freeElements,
    activeOverrides,
    inlineTextMap,
    selectedElementIds,
    isEdit,
    device,
    theme.shell,
    previewSectionOverrides,
    previewThemeInverted,
    recomputeSelectionBox,
  ]);

  // Mount the shared Phase 5 Motion Runtime strictly in Preview mode (lazy-loaded so StudioPage stays lightweight)
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || isEdit || !hasAnyMotions) {
      motionControllerRef.current?.destroy();
      motionControllerRef.current = null;
      return;
    }

    let cancelled = false;
    let mountRafId: number | null = null;
    void Promise.all([
      import("@/domain/motion/legacyBridge"),
      import("@/engines/motion/runtime/motionRuntime"),
    ]).then(([{ mergeLegacyAnimationsWithMotionSlice }, { mountMotionRuntime }]) => {
      if (cancelled || !canvasRef.current) return;
      const mergedBindings = mergeLegacyAnimationsWithMotionSlice(
        motions,
        elementOverrides,
        device
      );
      if (mergedBindings.length === 0) return;

      // Wait one animation frame after Preview layout settles (unscaled 100% viewport & scrollTop=0)
      // so IntersectionObserver measures genuine visitor viewport geometry independently of editor zoom.
      mountRafId = window.requestAnimationFrame(() => {
        if (cancelled || !canvasRef.current) return;
        const scrollRoot = previewViewportRef?.current ?? null;
        motionControllerRef.current?.destroy();
        motionControllerRef.current = mountMotionRuntime(canvasRef.current, mergedBindings, {
          device,
          scrollRoot,
          sectionStaggerBySecId: buildSectionStaggerMap(sections),
          continuousPaused: continuousPausedRef.current,
        });
      });
    });

    return () => {
      cancelled = true;
      if (mountRafId !== null) window.cancelAnimationFrame(mountRafId);
      motionControllerRef.current?.destroy();
      motionControllerRef.current = null;
    };
  }, [
    canvasRef,
    previewViewportRef,
    isEdit,
    hasAnyMotions,
    motions,
    elementOverrides,
    device,
    sections,
    freeElements,
  ]);

  // Clear drag highlight whenever drag ends or leaving Edit mode
  useEffect(() => {
    if (!isEdit || !draggingMotionPreset) {
      setMotionDropTarget(null);
    }
  }, [isEdit, draggingMotionPreset]);

  // Temporary non-destructive Edit-mode one-shot motion preview (zero document/history/autosave mutations)
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit || !motionPreviewRequest) {
      editTempPreviewCtrlRef.current?.destroy();
      editTempPreviewCtrlRef.current = null;
      return;
    }

    let cancelled = false;
    let safetyTimer: number | null = null;

    void Promise.all([
      import("@/domain/motion/legacyBridge"),
      import("@/engines/motion/runtime/motionRuntime"),
    ]).then(([{ mergeLegacyAnimationsWithMotionSlice }, { mountMotionRuntime }]) => {
      if (cancelled || !canvasRef.current) return;
      const storeSnap = useEditorStore.getState();
      const merged = mergeLegacyAnimationsWithMotionSlice(
        storeSnap.motions,
        storeSnap.elementOverrides,
        storeSnap.device
      );
      const targetBindings = merged.filter((b) => {
        if (!b.enabled) return false;
        if (b.targetId !== motionPreviewRequest.targetId) return false;
        if (
          motionPreviewRequest.bindingIds &&
          motionPreviewRequest.bindingIds.length > 0 &&
          !motionPreviewRequest.bindingIds.includes(b.id)
        ) {
          return false;
        }
        return true;
      });
      if (targetBindings.length === 0) {
        clearMotionPreview();
        return;
      }

      // Convert loops/interactive/viewport triggers into bounded one-shot previews so Edit layout is never disturbed
      const oneShotBindings = targetBindings.map((b) => {
        const isLoop = b.trigger.type === "loop" || b.timing.iterations === "infinite";
        return {
          ...b,
          trigger: { type: "onLoad" as const },
          timing: {
            ...b.timing,
            iterations: isLoop ? 1 : Math.min(2, typeof b.timing.iterations === "number" ? b.timing.iterations : 1),
            durationMs: isLoop ? Math.min(1600, b.timing.durationMs) : Math.min(3000, b.timing.durationMs),
            delayMs: Math.min(800, b.timing.delayMs),
          },
        };
      });

      const remaining = new Set(oneShotBindings.map((b) => b.id));
      const maxWindowMs =
        Math.max(
          ...oneShotBindings.map(
            (b) =>
              b.timing.delayMs +
              b.timing.durationMs * (typeof b.timing.iterations === "number" ? b.timing.iterations : 1)
          )
        ) + 260;

      const teardownPreview = () => {
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        editTempPreviewCtrlRef.current?.destroy();
        editTempPreviewCtrlRef.current = null;
        if (!cancelled) {
          clearMotionPreview();
        }
      };

      // Always destroy any active Edit-mode scrub pose BEFORE capturing saved styles for one-shot preview (QA-008)
      editScrubCtrlRef.current?.destroy();
      editScrubCtrlRef.current = null;
      editTempPreviewCtrlRef.current?.destroy();
      editTempPreviewCtrlRef.current = mountMotionRuntime(canvasRef.current, oneShotBindings, {
        device: storeSnap.device,
        onBindingComplete: (doneId) => {
          remaining.delete(doneId);
          if (remaining.size === 0) {
            window.setTimeout(teardownPreview, 120);
          }
        },
      });

      safetyTimer = window.setTimeout(teardownPreview, maxWindowMs);
    });

    return () => {
      cancelled = true;
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
      editTempPreviewCtrlRef.current?.destroy();
      editTempPreviewCtrlRef.current = null;
    };
  }, [canvasRef, isEdit, motionPreviewRequest, clearMotionPreview]);

  // Live non-destructive Edit-mode timeline scrubber (Advanced Motion Inspector; zero document/history mutations)
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit || !motionScrubRequest) {
      editScrubCtrlRef.current?.destroy();
      editScrubCtrlRef.current = null;
      editScrubKeyRef.current = null;
      return;
    }

    let cancelled = false;
    void Promise.all([
      import("@/domain/motion/legacyBridge"),
      import("@/engines/motion/runtime/motionRuntime"),
    ]).then(([{ mergeLegacyAnimationsWithMotionSlice }, { mountMotionRuntime }]) => {
      if (cancelled || !canvasRef.current) return;
      const storeSnap = useEditorStore.getState();
      const merged = mergeLegacyAnimationsWithMotionSlice(
        storeSnap.motions,
        storeSnap.elementOverrides,
        storeSnap.device
      );
      const targetBinding = merged.find(
        (b) => b.id === motionScrubRequest.bindingId && b.targetId === motionScrubRequest.targetId
      );
      if (!targetBinding) {
        editScrubCtrlRef.current?.destroy();
        editScrubCtrlRef.current = null;
        editScrubKeyRef.current = null;
        return;
      }

      const mountKey = `${targetBinding.id}|${targetBinding.targetId}|${storeSnap.device}|${targetBinding.effectSeed ?? 42}|${JSON.stringify(targetBinding.effectParams ?? null)}|${JSON.stringify(targetBinding.tracks)}|${JSON.stringify(targetBinding.timing)}`;
      if (editScrubCtrlRef.current && editScrubKeyRef.current === mountKey) {
        editScrubCtrlRef.current.scrubBinding(targetBinding.id, motionScrubRequest.timeMs);
        return;
      }

      editScrubCtrlRef.current?.destroy();
      const manualBinding = {
        ...targetBinding,
        enabled: true,
        trigger: { type: "manual" as const },
      };
      const ctrl = mountMotionRuntime(canvasRef.current, [manualBinding], {
        device: storeSnap.device,
        reducedMotion: false,
      });
      ctrl.scrubBinding(manualBinding.id, motionScrubRequest.timeMs);
      editScrubCtrlRef.current = ctrl;
      editScrubKeyRef.current = mountKey;
    });

    return () => {
      cancelled = true;
    };
  }, [canvasRef, isEdit, motionScrubRequest, motions, elementOverrides, device]);

  // Auto-exit canvas origin picking when switching to Preview or deselecting target section
  useEffect(() => {
    if (!pickingMotionOriginBindingId) return;
    if (!isEdit) {
      setPickingMotionOriginBindingId(null);
      return;
    }
    const b = motions.bindings.find((item) => item.id === pickingMotionOriginBindingId);
    if (!b || b.targetId !== selectedSectionId) {
      setPickingMotionOriginBindingId(null);
    }
  }, [isEdit, pickingMotionOriginBindingId, motions.bindings, selectedSectionId, setPickingMotionOriginBindingId]);

  useEffect(() => {
    if (!pickingMotionOriginBindingId || !isEdit) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        setPickingMotionOriginBindingId(null);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pickingMotionOriginBindingId, isEdit, setPickingMotionOriginBindingId]);

  // Ensure scrub controller always tears down on unmount
  useEffect(() => {
    return () => {
      editScrubCtrlRef.current?.destroy();
      editScrubCtrlRef.current = null;
      editScrubKeyRef.current = null;
    };
  }, []);

  // Synchronize Pause/Resume Continuous Motion control without restarting entrance animations
  useEffect(() => {
    const ctrl = motionControllerRef.current;
    if (!ctrl) return;
    if (continuousMotionPaused) ctrl.pauseContinuous();
    else ctrl.resumeContinuous();
  }, [continuousMotionPaused]);

  // Typewriter loop animation on hero identity pill
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    let twTimer: number | null = null;
    const wordEl = canvasEl.querySelector<HTMLElement>(".tw-word");
    if (wordEl) {
      const words = (wordEl.dataset.twWords || "Creator").split("|").filter(Boolean);
      if (words.length > 1) {
        let wordIdx = 0;
        let charIdx = words[0].length;
        let deleting = false;
        let pauseTicks = 14;
        twTimer = window.setInterval(() => {
          if (pauseTicks > 0) {
            pauseTicks--;
            return;
          }
          const cur = words[wordIdx];
          if (!deleting) {
            charIdx++;
            wordEl.textContent = cur.slice(0, charIdx);
            if (charIdx >= cur.length) {
              deleting = true;
              pauseTicks = 16;
            }
          } else {
            charIdx--;
            wordEl.textContent = cur.slice(0, charIdx);
            if (charIdx <= 0) {
              deleting = false;
              wordIdx = (wordIdx + 1) % words.length;
              pauseTicks = 4;
            }
          }
        }, 70);
      }
    }

    return () => {
      if (twTimer) window.clearInterval(twTimer);
    };
  }, [canvasRef, sections]);

  // Mode-gated delegated click & submit handlers:
  // - Edit mode: authoring-only controls (image upload, blank block add/remove) work; all runtime buttons/links/forms are gated off.
  // - Preview mode: all portfolio interactive controls work via preview-only local state (never mutating saved document state).
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const scheduleTempText = (el: HTMLElement, nextText: string, durationMs: number) => {
      const prevTimer = feedbackTimersRef.current.get(el);
      if (prevTimer) window.clearTimeout(prevTimer);
      if (el.dataset.origLabel === undefined) {
        el.dataset.origLabel = el.textContent ?? "";
      }
      el.textContent = nextText;
      const timer = window.setTimeout(() => {
        if (el.dataset.origLabel !== undefined) {
          el.textContent = el.dataset.origLabel;
          delete el.dataset.origLabel;
        }
        feedbackTimersRef.current.delete(el);
      }, durationMs);
      feedbackTimersRef.current.set(el, timer);
    };

    const onCanvasSubmit = (e: Event) => {
      const target = e.target as HTMLElement | null;
      const form = target?.closest<HTMLFormElement>("form");
      if (!form || !form.closest(".pf-section-wrap, .pf-sticky-aside")) return;

      e.preventDefault();
      if (isEdit) {
        e.stopPropagation();
        return;
      }

      const action = form.dataset.action;
      if (action === "demo-contact-form" || action === "demo-terminal-contact") {
        const isTerminal = action === "demo-terminal-contact";
        const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
        if (submitBtn) {
          scheduleTempText(submitBtn, isTerminal ? "[DISPATCHED ✓]" : "Sent ✓", 2200);
        }
        const statusEl = form.querySelector<HTMLElement>("[data-term-status]");
        if (statusEl) {
          scheduleTempText(statusEl, "[DISPATCHED ✓] Transmission logged (preview)", 2600);
        }
        form.reset();
        showToast({
          pose: "celebrating",
          tone: "success",
          title: isTerminal ? "Dispatch sent" : "Message sent",
          message: "Preview contact form submission verified.",
          duration: 2200,
        });
      }
    };

    const onCanvasClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          ".pf-sel-overlay, .pf-sec-overlay, .el-quick-bar, .el-rot-float, .blank-state"
        )
      ) {
        return;
      }

      // === EDIT MODE: Only Edit-only authoring controls fire; all runtime actions/links/submits are gated ===
      if (isEdit) {
        const uploadTrigger = target.closest<HTMLElement>("[data-upload]");
        if (uploadTrigger) {
          e.preventDefault();
          e.stopPropagation();
          const secWrap = uploadTrigger.closest<HTMLElement>(".pf-section-wrap");
          const secId = secWrap?.dataset.secId;
          const uploadKind = uploadTrigger.dataset.upload;
          if (!secId || !uploadKind) return;
          const currentSec = useEditorStore.getState().sections.find((s) => s.id === secId);
          if (!currentSec || currentSec.data?.locked) return;
          const idx = Number(uploadTrigger.dataset.idx);
          onRequestImageUpload((dataUrl) => {
            const latestSec = useEditorStore.getState().sections.find((s) => s.id === secId);
            if (!latestSec || latestSec.data?.locked) return;
            const patch = buildSectionImagePatch(latestSec, uploadKind, idx, dataUrl);
            if (patch) {
              updateSectionData(secId, patch, true);
            }
          });
          return;
        }

        const addBlockBtn = target.closest<HTMLElement>('[data-action="add-blank-block"]');
        if (addBlockBtn) {
          e.preventDefault();
          e.stopPropagation();
          const secId = addBlockBtn.closest<HTMLElement>(".pf-section-wrap")?.dataset.secId;
          if (!secId) return;
          const latestSec = useEditorStore.getState().sections.find((s) => s.id === secId);
          if (!latestSec || latestSec.data?.locked) return;
          const blocks = Array.isArray(latestSec.data.blocks) ? [...latestSec.data.blocks] : [];
          blocks.push(createDefaultBlankBlock(addBlockBtn.dataset.kind || "text"));
          updateSectionData(secId, { blocks }, true);
          return;
        }

        const rmBlockBtn = target.closest<HTMLElement>('[data-action="rm-blank-block"]');
        if (rmBlockBtn) {
          e.preventDefault();
          e.stopPropagation();
          const secId = rmBlockBtn.closest<HTMLElement>(".pf-section-wrap")?.dataset.secId;
          const idx = Number(rmBlockBtn.dataset.idx);
          if (!secId || Number.isNaN(idx)) return;
          const latestSec = useEditorStore.getState().sections.find((s) => s.id === secId);
          if (!latestSec || latestSec.data?.locked) return;
          const blocks = Array.isArray(latestSec.data.blocks) ? [...latestSec.data.blocks] : [];
          if (idx < 0 || idx >= blocks.length) return;
          blocks.splice(idx, 1);
          updateSectionData(secId, { blocks }, true);
          return;
        }

        // Prevent all links, submit buttons, and portfolio runtime actions from firing in Edit mode
        if (
          target.closest(".pf-section-wrap, .pf-sticky-aside, .free-layer") &&
          target.closest('a[href], button[type="submit"], [data-action]')
        ) {
          e.preventDefault();
        }
        return;
      }

      // === PREVIEW MODE: Authoring controls ignored; ALL portfolio interactive controls work ===
      if (
        target.closest(
          '[data-upload], .pf-upload-overlay, [data-action="add-blank-block"], [data-action="rm-blank-block"]'
        )
      ) {
        e.preventDefault();
        return;
      }

      const actionEl = target.closest<HTMLElement>("[data-action]");
      if (actionEl && actionEl.tagName !== "FORM") {
        const action = actionEl.dataset.action;
        const secId = actionEl.closest<HTMLElement>(".pf-section-wrap")?.dataset.secId;
        const currentSec = secId
          ? effectiveSectionsRef.current.find((s) => s.id === secId)
          : undefined;

        if (action === "switch-terminal-cmd") {
          e.preventDefault();
          const idx = Number(actionEl.dataset.idx);
          if (secId && !Number.isNaN(idx)) {
            setPreviewSectionOverrides((prev) => ({
              ...prev,
              [secId]: { ...(prev[secId] ?? {}), activeCmd: idx },
            }));
          }
          return;
        }

        if (action === "toggle-faq") {
          e.preventDefault();
          const idx = Number(actionEl.dataset.idx);
          if (secId && !Number.isNaN(idx)) {
            const curOpen =
              typeof currentSec?.data?.openIdx === "number" ? currentSec.data.openIdx : -1;
            const nextOpen = curOpen === idx ? -1 : idx;
            setPreviewSectionOverrides((prev) => ({
              ...prev,
              [secId]: { ...(prev[secId] ?? {}), openIdx: nextOpen },
            }));
          }
          return;
        }

        if (action === "toggle-proj-acc") {
          e.preventDefault();
          const idx = Number(actionEl.dataset.idx);
          if (secId && !Number.isNaN(idx)) {
            const curOpen =
              typeof currentSec?.data?.openIdx === "number" ? currentSec.data.openIdx : 0;
            const nextOpen = curOpen === idx ? -1 : idx;
            setPreviewSectionOverrides((prev) => ({
              ...prev,
              [secId]: { ...(prev[secId] ?? {}), openIdx: nextOpen },
            }));
          }
          return;
        }

        if (action === "filter-index" || action === "filter-cert") {
          e.preventDefault();
          const cat = actionEl.dataset.cat || "All";
          if (secId) {
            setPreviewSectionOverrides((prev) => ({
              ...prev,
              [secId]: { ...(prev[secId] ?? {}), activeCategory: cat },
            }));
          }
          return;
        }

        if (action === "toggle-learn-more") {
          e.preventDefault();
          if (secId) {
            const curExpanded = Boolean(currentSec?.data?.expanded);
            setPreviewSectionOverrides((prev) => ({
              ...prev,
              [secId]: { ...(prev[secId] ?? {}), expanded: !curExpanded },
            }));
          }
          return;
        }

        if (action === "copy-email") {
          e.preventDefault();
          const email = String(
            currentSec?.data?.email || actionEl.dataset.copyEmail || actionEl.textContent || ""
          ).trim();
          void copyTextToClipboard(email);
          scheduleTempText(actionEl, "Copied ✓", 1800);
          showToast({
            pose: "celebrating",
            tone: "success",
            title: "Email copied",
            message: email || "Copied to clipboard",
            duration: 1800,
          });
          return;
        }

        if (action === "toggle-pf-theme") {
          e.preventDefault();
          setPreviewThemeInverted((prev) => !prev);
          return;
        }
      }

      // In-page anchor links scroll smoothly inside preview canvas without breaking Studio router URL
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (anchor) {
        const href = (anchor.getAttribute("href") || "").trim();
        if (href.startsWith("#")) {
          e.preventDefault();
          if (href === "#" || href === "#top") {
            const vp = canvasEl.closest<HTMLElement>(".canvas-viewport");
            vp?.scrollTo({ top: 0, behavior: "smooth" });
            canvasEl.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            const targetId = href.slice(1);
            const dest =
              canvasEl.querySelector<HTMLElement>(`[id="${CSS.escape(targetId)}"]`) ??
              canvasEl.querySelector<HTMLElement>(`[data-sec-id="${CSS.escape(targetId)}"]`);
            dest?.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      }
    };

    canvasEl.addEventListener("click", onCanvasClick);
    canvasEl.addEventListener("submit", onCanvasSubmit);
    return () => {
      canvasEl.removeEventListener("click", onCanvasClick);
      canvasEl.removeEventListener("submit", onCanvasSubmit);
    };
  }, [canvasRef, isEdit, onRequestImageUpload, updateSectionData, showToast]);

  // Dragging selected element(s) with zero-lag RAF GPU transforms + single atomic commit on drop
  const startDragSelected = (e: ReactPointerEvent, idsToDrag: string[]) => {
    const canvasEl = canvasRef.current;
    if (!canvasEl || !isEdit) return;
    const unlocked = idsToDrag.filter(
      (id) => !activeOverrides[id]?.locked && !isElementInLockedSection(id)
    );
    if (unlocked.length === 0) return;
    isDraggingRef.current = true;

    const startX = e.clientX;
    const startY = e.clientY;
    const cRect = canvasEl.getBoundingClientRect();
    const canvasCenterX = canvasEl.offsetWidth / 2;

    const initial = unlocked.map((id) => {
      const ov = activeOverrides[id] ?? {};
      const node = canvasEl.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`);
      const free = freeElements.find((f) => f.id === id);
      const baseCx = free
        ? free.cx !== undefined
          ? free.cx
          : Math.round(free.x - canvasCenterX)
        : 0;
      const rot = ov.rot ?? 0;
      const sc = ov.scale ?? 1;
      const sx = sc * (ov.flipX ? -1 : 1);
      const sy = sc * (ov.flipY ? -1 : 1);
      const suffix =
        rot || sx !== 1 || sy !== 1 ? ` rotate(${rot}deg) scale(${sx}, ${sy})` : "";
      return {
        id,
        node,
        free,
        baseX: free ? free.x : (ov.x ?? 0),
        baseCx,
        baseY: free ? free.y : (ov.y ?? 0),
        suffix,
      };
    });

    // Measure first element center ONCE before drag starts (zero getBoundingClientRect inside pointermove!)
    const firstNode = initial[0]?.node;
    const firstStartCenterX = firstNode
      ? (() => {
          const r = firstNode.getBoundingClientRect();
          return (r.left - cRect.left) / scale + r.width / (2 * scale);
        })()
      : null;

    let moved = false;
    let lastDx = 0;
    let lastDy = 0;
    let pendingClientX = startX;
    let pendingClientY = startY;
    let rafId: number | null = null;

    const flushFrame = () => {
      rafId = null;
      let dx = (pendingClientX - startX) / scale;
      const dy = (pendingClientY - startY) / scale;
      if (!moved) {
        if (Math.hypot(dx, dy) < 3) return;
        moved = true;
        // Disable CSS transitions & promote to GPU composite layer for zero lag on multi-select
        initial.forEach((item) => {
          if (!item.node) return;
          item.node.style.transition = "none";
          item.node.style.willChange = "transform";
          item.node.classList.add("is-el-dragging");
        });
      }

      let snapped = false;
      if (firstStartCenterX !== null) {
        const projectedCenter = firstStartCenterX + dx;
        if (Math.abs(projectedCenter - canvasCenterX) <= SNAP_THRESHOLD) {
          dx = canvasCenterX - firstStartCenterX;
          snapped = true;
        }
      }

      lastDx = Math.round(dx);
      lastDy = Math.round(dy);

      if (guideXRef.current) {
        guideXRef.current.style.display = snapped ? "block" : "none";
        if (snapped) guideXRef.current.style.left = `${canvasCenterX}px`;
      }

      // Pure GPU translate3d on every dragged item — zero React re-renders, zero layout reflow!
      for (let i = 0; i < initial.length; i++) {
        const item = initial[i];
        if (!item.node) continue;
        if (item.free) {
          item.node.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)${item.suffix}`;
        } else {
          const nx = Math.round(item.baseX + lastDx);
          const ny = Math.round(item.baseY + lastDy);
          item.node.style.transform = `translate3d(${nx}px, ${ny}px, 0)${item.suffix}`;
        }
      }

      // Smoothly translate selection overlay & handles directly in DOM without setSelRect
      if (selOverlayRef.current) {
        selOverlayRef.current.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
      if (quickBarRef.current) {
        quickBarRef.current.style.transform = `translate3d(calc(-50% + ${lastDx}px), ${lastDy}px, 0)`;
      }
      if (rotHandleRef.current) {
        rotHandleRef.current.style.transform = `translate3d(${lastDx}px, ${lastDy}px, 0)`;
      }
    };

    let finished = false;
    const onMove = (ev: PointerEvent) => {
      if (finished) return;
      // Never move if primary mouse button is no longer held (prevents stuck drag!)
      if (ev.pointerType === "mouse" && (ev.buttons & 1) === 0) {
        onUp();
        return;
      }
      pendingClientX = ev.clientX;
      pendingClientY = ev.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushFrame);
      }
    };

    const onUp = () => {
      if (finished) return;
      finished = true;
      isDraggingRef.current = false;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
        flushFrame();
      }
      if (guideXRef.current) guideXRef.current.style.display = "none";
      if (selOverlayRef.current) selOverlayRef.current.style.transform = "";
      if (quickBarRef.current) quickBarRef.current.style.transform = "translateX(-50%)";
      if (rotHandleRef.current) rotHandleRef.current.style.transform = "";

      initial.forEach((item) => {
        if (!item.node) return;
        item.node.style.transition = "";
        item.node.style.willChange = "";
        item.node.classList.remove("is-el-dragging");
        if (item.free) {
          item.node.style.transform = item.suffix.trim();
        }
      });

      if (!moved) return;

      // Single atomic commit for ALL moved elements (1 Zustand update, 1 Undo step)
      commitBatchMove(
        initial.map((item) => ({
          id: item.id,
          isFree: Boolean(item.free),
          x: Math.round(item.baseX + lastDx),
          y: Math.round(item.baseY + lastDy),
          ...(item.free ? { cx: Math.round(item.baseCx + lastDx) } : {}),
        }))
      );
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
  };

  // Hover tracking for editor-only section highlight (zero re-renders unless hovered section changes)
  const handleCanvasPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isEdit || isDraggingRef.current || marquee) return;
    const target = e.target as HTMLElement | null;
    const secWrap = target?.closest<HTMLElement>(".pf-section-wrap");
    const nextId = secWrap?.dataset.secId ?? null;
    if (nextId !== hoveredSecIdRef.current) {
      hoveredSecIdRef.current = nextId;
      setHoveredSectionId(nextId);
    }
  };

  const handleCanvasPointerLeave = () => {
    if (hoveredSecIdRef.current !== null) {
      hoveredSecIdRef.current = null;
      setHoveredSectionId(null);
      setSecHoverRect(null);
    }
  };

  // Pointer down on canvas: select element, select section, start drag, or start marquee selection
  const handleCanvasPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isEdit || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (
      target.closest(
        ".pf-sel-overlay, .pf-sec-overlay, .el-quick-bar, .el-rot-float, .selection-float-bar, .pf-float-bar, .pf-upload-overlay, [data-upload], .pf-blank-adder, .pf-blk-rm, [contenteditable='true']:focus"
      )
    ) {
      return;
    }

    const elNode = target.closest<HTMLElement>("[data-el-id]");
    const secWrap = target.closest<HTMLElement>(".pf-section-wrap");

    // 1. Clicking an actual child component selects the child component (never auto-selects parent section)
    if (elNode?.dataset.elId) {
      // Prevent browser native text-selection highlight & HTML5 ghost drag on Shift/Ctrl-click + drag
      e.preventDefault();
      window.getSelection()?.removeAllRanges();

      const clickedId = elNode.dataset.elId;
      const expanded = expandWithGroups(clickedId);
      const additive = e.ctrlKey || e.metaKey || e.shiftKey || touchSelectMode;

      let nextSelection: string[];
      if (additive) {
        const already = selectedElementIds.includes(clickedId);
        nextSelection = already
          ? selectedElementIds.filter((id) => !expanded.includes(id))
          : Array.from(new Set([...selectedElementIds, ...expanded]));
      } else {
        nextSelection = selectedElementIds.includes(clickedId) ? selectedElementIds : expanded;
      }

      selectElements(nextSelection);
      if (nextSelection.length > 0) {
        startDragSelected(e, nextSelection);
      }
      return;
    }

    // 2. Clicked empty space inside a section or blank canvas -> support marquee drag OR section/canvas selection on click
    const clickedSectionId = secWrap?.dataset.secId ?? null;
    e.preventDefault();
    window.getSelection()?.removeAllRanges();
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const cRect = canvasEl.getBoundingClientRect();
    const originX = (e.clientX - cRect.left) / scale + canvasEl.scrollLeft;
    const originY = (e.clientY - cRect.top) / scale + canvasEl.scrollTop;
    let dragged = false;

    const onMove = (ev: PointerEvent) => {
      const curX = (ev.clientX - cRect.left) / scale + canvasEl.scrollLeft;
      const curY = (ev.clientY - cRect.top) / scale + canvasEl.scrollTop;
      const w = Math.abs(curX - originX);
      const h = Math.abs(curY - originY);
      if (!dragged && Math.max(w, h) < 6) return;
      dragged = true;
      setMarquee({
        x: Math.min(originX, curX),
        y: Math.min(originY, curY),
        w,
        h,
      });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!dragged) {
        if (clickedSectionId) {
          selectSection(clickedSectionId);
        } else {
          clearSelection();
        }
        return;
      }
      const curX = (ev.clientX - cRect.left) / scale + canvasEl.scrollLeft;
      const curY = (ev.clientY - cRect.top) / scale + canvasEl.scrollTop;
      const left = Math.min(originX, curX);
      const top = Math.min(originY, curY);
      const right = left + Math.abs(curX - originX);
      const bottom = top + Math.abs(curY - originY);

      const hits: string[] = [];
      canvasEl.querySelectorAll<HTMLElement>("[data-el-id]").forEach((node) => {
        if (node.style.display === "none") return;
        const r = node.getBoundingClientRect();
        const nl = (r.left - cRect.left) / scale + canvasEl.scrollLeft;
        const nt = (r.top - cRect.top) / scale + canvasEl.scrollTop;
        const nr = nl + r.width / scale;
        const nb = nt + r.height / scale;
        if (nl < right && nr > left && nt < bottom && nb > top && node.dataset.elId) {
          hits.push(node.dataset.elId);
        }
      });
      setMarquee(null);
      if (hits.length > 0) {
        selectElements(hits);
      } else if (clickedSectionId) {
        selectSection(clickedSectionId);
      } else {
        clearSelection();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Double-click for universal inline text editing across all 15 templates & freeform elements
  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    const canvasEl = canvasRef.current;
    const target = e.target as HTMLElement | null;
    if (!canvasEl || !target) return;
    if (
      target.closest(
        ".pf-sel-overlay, .pf-sec-overlay, .el-quick-bar, .el-rot-float, .pf-upload-overlay, [data-upload], .pf-blank-adder, .pf-blk-rm, .blank-state"
      ) ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT"
    ) {
      return;
    }

    const freeElNode = target.closest<HTMLElement>(".free-el[data-el-id]");
    if (freeElNode?.dataset.elId) {
      const freeId = freeElNode.dataset.elId;
      if (activeOverrides[freeId]?.locked) return;
      const free = freeElements.find((f) => f.id === freeId);
      if (
        !free ||
        free.kind === "image" ||
        free.kind === "video" ||
        free.kind === "icon" ||
        free.kind === "divider"
      )
        return;

      let editNode: HTMLElement = freeElNode;
      let freeField: "text" | "title" | "body" = "text";
      if (free.kind === "card") {
        const bodyNode = freeElNode.querySelector<HTMLElement>("p");
        const titleNode = freeElNode.querySelector<HTMLElement>("strong");
        if (target.closest("p") && bodyNode) {
          editNode = bodyNode;
          freeField = "body";
        } else if (titleNode) {
          editNode = titleNode;
          freeField = "title";
        }
      }

      const initialText = editNode.textContent ?? "";
      e.preventDefault();
      e.stopPropagation();
      editNode.setAttribute("contenteditable", "true");
      editNode.classList.add("is-inline-editing");
      editNode.focus();

      const finishFreeEdit = () => {
        editNode.setAttribute("contenteditable", "false");
        editNode.classList.remove("is-inline-editing");
        editNode.removeEventListener("blur", finishFreeEdit);
        editNode.removeEventListener("keydown", onFreeEditKey);
        const nextText = editNode.textContent ?? "";
        if (nextText !== initialText) {
          updateFreeElement(freeId, { [freeField]: nextText }, true);
        }
      };
      const onFreeEditKey = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          editNode.blur();
        }
      };
      editNode.addEventListener("blur", finishFreeEdit);
      editNode.addEventListener("keydown", onFreeEditKey);
      return;
    }

    // Locate the exact clicked editable leaf first, falling back to elNode or its first editable leaf
    const directLeaf = target.closest<HTMLElement>(EDITABLE_LEAF_SELECTOR);
    const elNode = target.closest<HTMLElement>("[data-el-id]");

    let editNode: HTMLElement | null = null;
    if (directLeaf && canvasEl.contains(directLeaf) && !directLeaf.querySelector(EDITABLE_LEAF_SELECTOR)) {
      editNode = directLeaf;
    } else if (elNode && canvasEl.contains(elNode) && elNode.tagName !== "IMG") {
      if (elNode.matches(EDITABLE_LEAF_SELECTOR) && !elNode.querySelector(EDITABLE_LEAF_SELECTOR)) {
        editNode = elNode;
      } else {
        const innerLeaves = Array.from(elNode.querySelectorAll<HTMLElement>(EDITABLE_LEAF_SELECTOR));
        const firstLeaf = innerLeaves.find((n) => !n.querySelector(EDITABLE_LEAF_SELECTOR));
        if (firstLeaf) {
          editNode = firstLeaf;
        } else if (elNode.childElementCount === 0) {
          editNode = elNode;
        }
      }
    } else if (directLeaf && canvasEl.contains(directLeaf)) {
      editNode = directLeaf;
    }

    if (!editNode || editNode.tagName === "IMG") return;

    const secWrap = editNode.closest<HTMLElement>(".pf-section-wrap");
    const secId = secWrap?.dataset.secId;
    const asideWrap = editNode.closest<HTMLElement>(".pf-sticky-aside");
    const editElId = editNode.dataset.elId || (editNode === elNode ? elNode?.dataset.elId : undefined);

    if (secId) {
      const ownerSec = sections.find((s) => s.id === secId);
      if (ownerSec?.data?.locked) return;
    }
    if (
      (editElId && (activeOverrides[editElId]?.locked || isElementInLockedSection(editElId))) ||
      (elNode?.dataset.elId &&
        (activeOverrides[elNode.dataset.elId]?.locked || isElementInLockedSection(elNode.dataset.elId)))
    ) {
      return;
    }

    const initialText = editNode.textContent ?? "";
    e.preventDefault();
    e.stopPropagation();
    editNode.setAttribute("contenteditable", "true");
    editNode.classList.add("is-inline-editing");
    editNode.focus();

    const finishEdit = () => {
      editNode.setAttribute("contenteditable", "false");
      editNode.classList.remove("is-inline-editing");
      editNode.removeEventListener("blur", finishEdit);
      editNode.removeEventListener("keydown", onEditKey);

      const newText = editNode.textContent ?? "";
      if (newText === initialText) return;

      const store = useEditorStore.getState();

      // 1. Sync bound section fields directly into sec.data (+ inlineTextMap if tagged)
      if (secId) {
        const latestSec = store.sections.find((s) => s.id === secId);
        if (latestSec) {
          const patch = buildBoundTextPatch(latestSec, editNode, newText);
          if (patch) {
            if (editElId) {
              store.beginTransaction("Edit Text", "manual");
              updateSectionData(secId, patch, false);
              setInlineText(editElId, newText, false);
              store.commitTransaction("Edit Text", "manual");
            } else {
              updateSectionData(secId, patch, true);
            }
            return;
          }
        }
      }

      // 2. Sync sticky sidebar bound fields directly into sidebarData
      if (asideWrap) {
        if (editNode.dataset.aside) {
          updateSidebarData({ [editNode.dataset.aside]: newText });
          return;
        }
        if (editNode.dataset.asideSocial !== undefined) {
          const idx = Number(editNode.dataset.asideSocial);
          const nextSocials = [...(store.sidebarData.socials || [])];
          if (!Number.isNaN(idx) && idx >= 0 && idx < nextSocials.length) {
            nextSocials[idx] = newText;
            updateSidebarData({ socials: nextSocials });
            return;
          }
        }
      }

      // 3. Unbound leaf fallback -> inlineTextMap
      if (editElId) {
        setInlineText(editElId, newText, false);
      }
    };

    const onEditKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        editNode.blur();
      }
    };

    editNode.addEventListener("blur", finishEdit);
    editNode.addEventListener("keydown", onEditKey);
  };

  // Pixel Resize Handle (adjusts actual px width/height or iconSize)
  const handleResizePointerDown = (e: ReactPointerEvent) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const targets = selectedElementIds.filter(
      (id) => !activeOverrides[id]?.locked && !isElementInLockedSection(id)
    );
    if (!targets.length) return;

    const initial = targets.map((id) => {
      const node = canvasRef.current?.querySelector<HTMLElement>(
        `[data-el-id="${CSS.escape(id)}"]`
      );
      const rect = node?.getBoundingClientRect();
      const free = freeElements.find((f) => f.id === id);
      return {
        id,
        node,
        free,
        baseW: rect ? Math.round(rect.width / scale) : (free?.width ?? 120),
        baseH: rect ? Math.round(rect.height / scale) : (free?.height ?? 48),
        baseIconSize: free?.kind === "icon" ? Number(free.iconSize) || 48 : 48,
      };
    });

    const onMove = (ev: PointerEvent) => {
      const dx = Math.round((ev.clientX - startX) / scale);
      const dy = Math.round((ev.clientY - startY) / scale);
      initial.forEach(({ id, node, free, baseW, baseH, baseIconSize }) => {
        if (!node) return;
        if (free?.kind === "icon") {
          const nextSize = Math.max(24, Math.min(160, baseIconSize + Math.round((dx + dy) / 2)));
          const link = node.querySelector<HTMLElement>(".pf-app-icon-link");
          if (link) link.style.setProperty("--icon-box-size", `${nextSize}px`);
        } else {
          const nextW = Math.max(24, baseW + dx);
          const nextH = Math.max(20, baseH + dy);
          if (free) {
            node.style.width = `${nextW}px`;
            if (free.kind !== "divider") node.style.height = `${nextH}px`;
          } else {
            applyOverrideToDom(node, { ...(activeOverrides[id] ?? {}), width: nextW, height: nextH });
          }
        }
      });
      recomputeSelectionBox();
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const dx = Math.round((ev.clientX - startX) / scale);
      const dy = Math.round((ev.clientY - startY) / scale);
      if (Math.hypot(dx, dy) < 2) return;
      initial.forEach(({ id, free, baseW, baseH, baseIconSize }, idx) => {
        const isLast = idx === initial.length - 1;
        if (free?.kind === "icon") {
          const nextSize = Math.max(24, Math.min(160, baseIconSize + Math.round((dx + dy) / 2)));
          updateFreeElement(id, { iconSize: nextSize }, isLast);
        } else if (free) {
          updateFreeElement(
            id,
            {
              width: Math.max(24, baseW + dx),
              ...(free.kind !== "divider" ? { height: Math.max(20, baseH + dy) } : {}),
            },
            isLast
          );
        } else {
          setElementOverride(
            id,
            { width: Math.max(24, baseW + dx), height: Math.max(20, baseH + dy) },
            isLast
          );
        }
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Rotation Handle
  const handleRotatePointerDown = (e: ReactPointerEvent) => {
    e.stopPropagation();
    if (!selRect || !canvasRef.current) return;
    const cRect = canvasRef.current.getBoundingClientRect();
    const cx = cRect.left + (selRect.left + selRect.width / 2 - canvasRef.current.scrollLeft) * scale;
    const cy = cRect.top + (selRect.top + selRect.height / 2 - canvasRef.current.scrollTop) * scale;
    const targets = selectedElementIds.filter(
      (id) => !activeOverrides[id]?.locked && !isElementInLockedSection(id)
    );
    if (!targets.length) return;

    const angleFromEvent = (ev: PointerEvent) =>
      Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);

    const onMove = (ev: PointerEvent) => {
      const deg = angleFromEvent(ev);
      targets.forEach((id) => {
        const node = canvasRef.current?.querySelector<HTMLElement>(
          `[data-el-id="${CSS.escape(id)}"]`
        );
        if (node) applyOverrideToDom(node, { ...(activeOverrides[id] ?? {}), rot: deg });
      });
      recomputeSelectionBox();
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const deg = angleFromEvent(ev);
      targets.forEach((id, idx) => {
        setElementOverride(id, { rot: deg }, idx === targets.length - 1);
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Direct Canvas Corner Handle Drag (respects zoom, rotation, linked/independent mode, and live inspector sync)
  const handleCornerDragPointerDown = (e: ReactPointerEvent, corner: CornerKey) => {
    e.stopPropagation();
    e.preventDefault();
    if (!isEdit || !selRect || selectedElementIds.length !== 1) return;
    const primaryId = selectedElementIds[0];
    const baseOv = activeOverrides[primaryId] ?? {};
    if (baseOv.locked || isElementInLockedSection(primaryId)) return;

    setActiveCorner(corner);
    const startX = e.clientX;
    const startY = e.clientY;
    const primaryNode =
      canvasRef.current?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(primaryId)}"]`) ??
      null;
    const baseCorners = resolveEffectiveCorners(baseOv, primaryNode);
    const cornerBase = baseCorners[corner];
    const rotDeg = baseOv.rot ?? 0;
    const rad = (-rotDeg * Math.PI) / 180;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const inwardX = corner === "topLeft" || corner === "bottomLeft" ? 1 : -1;
    const inwardY = corner === "topLeft" || corner === "topRight" ? 1 : -1;
    const boxW = Math.max(16, selRect.width);
    const boxH = Math.max(16, selRect.height);
    const minDim = Math.min(boxW, boxH);
    const unit = cornerBase.unit;
    const rawBaseVal = cornerBase.style === "square" ? 0 : cornerBase.value;
    const visualMaxPx = Math.round(minDim / 2);
    const baseVal = unit === "px" && rawBaseVal > visualMaxPx ? visualMaxPx : rawBaseVal;
    const baseStyle = cornerBase.style === "beveled" ? "beveled" : "rounded";

    let changed = false;
    let rafId: number | null = null;
    let pendingEv: PointerEvent | null = null;

    const applyAtEvent = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      const localDx = dx * cosR - dy * sinR;
      const localDy = dx * sinR + dy * cosR;
      const inwardDeltaPx = (localDx * inwardX + localDy * inwardY) * 0.72;
      if (!changed && Math.abs(inwardDeltaPx) < 1.5) return;
      changed = true;

      const deltaInUnit =
        unit === "%" ? (inwardDeltaPx / Math.max(1, minDim)) * 100 : inwardDeltaPx;
      const maxVal = unit === "%" ? 50 : Math.min(999, Math.round(minDim / 2));
      const nextVal = Math.max(0, Math.min(maxVal, Math.round(baseVal + deltaInUnit)));
      const nextStyle = nextVal <= 0 ? "square" : baseStyle;

      const nextCorners = updateCornersConfig(baseCorners, corner, {
        value: nextVal,
        style: nextStyle,
        unit,
      });

      const node = canvasRef.current?.querySelector<HTMLElement>(
        `[data-el-id="${CSS.escape(primaryId)}"]`
      );
      if (node) {
        applyOverrideToDom(node, { ...baseOv, corners: nextCorners, radius: undefined });
      }
      setElementOverride(primaryId, { corners: nextCorners, radius: undefined }, false);

      const prefix = nextCorners.linked ? "All" : CORNER_SHORT_LABELS[corner];
      const radii = getCornerPixelRadii(nextCorners, boxW, boxH);
      const inset = Math.max(10, Math.min(Math.max(10, minDim / 2 - 6), Math.max(10, radii[corner])));
      const tipLeft = corner === "topLeft" || corner === "bottomLeft" ? inset : boxW - inset;
      const tipTop = corner === "topLeft" || corner === "topRight" ? inset - 24 : boxH - inset + 12;
      setCornerDragTip({
        corner,
        label: `${prefix} · ${nextVal}${unit}`,
        left: tipLeft,
        top: tipTop,
      });
    };

    const onMove = (ev: PointerEvent) => {
      pendingEv = ev;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          if (pendingEv) applyAtEvent(pendingEv);
        });
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      applyAtEvent(ev);
      setCornerDragTip(null);
      if (changed) {
        useEditorStore.getState().recordHistory();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // Quick Action Bar helpers (atomic single-step undo)
  const toggleLockSelected = () => toggleLockSelectedElements();
  const duplicateSelected = () => duplicateSelectedElements();
  const deleteSelected = () => deleteSelectedElements();

  const renderFreeElement = (el: FreeElement) => {
    const useCenterAnchor = theme.shell !== "sidebar" && el.cx !== undefined;
    const baseStyle: CSSProperties = {
      position: "absolute",
      left: useCenterAnchor ? `calc(50% + ${el.cx}px)` : el.x,
      top: el.y,
      width: el.width,
      height: el.height,
      zIndex: 25,
    };

    if (el.kind === "icon") {
      const meta = getAppIconMeta(String(el.appKey || "website"));
      const shape = (el.iconShape as IconShape) || "circle";
      const colorMode = (String(el.iconColorMode || "brand") as IconColorMode);
      const size = Math.max(24, Math.min(96, Number(el.iconSize) || 48));
      const showLabel = Boolean(el.showLabel) || shape === "pill";
      const labelText = String(el.label || meta.name).trim();
      const vis = resolveAppIconVisual(
        meta,
        shape,
        colorMode,
        el.iconBg ? String(el.iconBg) : undefined,
        el.iconFg ? String(el.iconFg) : undefined
      );
      const safeUrl = normalizeUserUrl(el.href, meta.key);
      const classes = ["pf-app-icon-link"];
      if (shape === "rounded") classes.push("shape-rounded");
      else if (shape === "pill") classes.push("shape-pill");
      else if (shape === "bare") classes.push("shape-bare");
      if (showLabel && labelText) classes.push("has-label");

      return (
        <div
          key={el.id}
          className="free-el free-el-icon"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: "auto",
            cursor: isEdit ? "move" : "pointer",
          }}
        >
          <a
            className={classes.join(" ")}
            href={isEdit ? undefined : safeUrl || undefined}
            target={!isEdit && safeUrl && !safeUrl.startsWith("mailto:") ? "_blank" : undefined}
            rel="noopener noreferrer"
            onClick={(ev) => {
              if (isEdit) ev.preventDefault();
            }}
            title={
              safeUrl
                ? `${meta.name} — ${safeUrl}`
                : `${meta.name} — Select to edit link in Inspector`
            }
            style={
              {
                "--icon-box-size": `${size}px`,
                "--icon-bg": vis.bg,
                "--icon-fg": vis.fg,
                ...(vis.border ? { border: vis.border } : {}),
              } as CSSProperties
            }
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                lineHeight: 0,
              }}
              dangerouslySetInnerHTML={{ __html: vis.svg }}
            />
            {showLabel && labelText && <span className="pf-app-icon-label">{labelText}</span>}
          </a>
        </div>
      );
    }

    const ovForEl = activeOverrides[el.id];
    const freeCornerCss = ovForEl?.corners ? computeCornerCss(ovForEl.corners) : null;
    const getFreeCornerStyle = (defaultRadius: number | string): CSSProperties => {
      if (freeCornerCss) {
        return {
          borderRadius: freeCornerCss.borderRadius,
          clipPath: freeCornerCss.clipPath || undefined,
          overflow: freeCornerCss.needsOverflowClip ? "hidden" : undefined,
        };
      }
      if (ovForEl?.radius != null) {
        return { borderRadius: ovForEl.radius };
      }
      return { borderRadius: defaultRadius };
    };

    if (el.kind === "image") {
      const freeAssetId = extractAssetId(el.src);
      const resolvedFreeSrc = el.src ? resolveAssetUrlSync(el.src) : "";
      return (
        <div
          key={el.id}
          className="free-el free-el-image"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 220,
            overflow: "hidden",
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
            ...getFreeCornerStyle(12),
          }}
        >
          {resolvedFreeSrc ? (
            <img
              src={resolvedFreeSrc}
              data-asset-id={freeAssetId ?? undefined}
              alt={el.title || "Uploaded"}
              draggable={false}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          ) : (
            <button
              type="button"
              style={{
                width: "100%",
                padding: "32px 16px",
                background: "transparent",
                color: "var(--pf-text)",
                border: "none",
                cursor: "pointer",
              }}
              onClick={(ev) => {
                ev.stopPropagation();
                onRequestImageUpload((dataUrl) => {
                  updateFreeElement(el.id, { src: dataUrl }, true);
                });
              }}
            >
              + Click to Upload Image
            </button>
          )}
        </div>
      );
    }

    if (el.kind === "video") {
      const videoAssetId = extractAssetId(el.src);
      const resolvedVideoSrc = el.src ? resolveAssetUrlSync(el.src) : "";
      const posterAssetId = extractAssetId(el.poster);
      const resolvedPosterSrc = el.poster ? resolveAssetUrlSync(el.poster) : "";
      const videoTitle = String(el.title || "Portfolio Video");
      const videoMode = el.videoSource === "direct" ? "direct" : "embed";
      const safeEmbedUrl =
        typeof el.embedUrl === "string" &&
        (el.embedUrl.startsWith("https://www.youtube-nocookie.com/embed/") ||
          el.embedUrl.startsWith("https://player.vimeo.com/video/"))
          ? el.embedUrl
          : "";
      const providerLabel =
        el.embedProvider === "vimeo" || safeEmbedUrl.includes("vimeo.com")
          ? "Vimeo"
          : "YouTube";
      const isEmbedLoaded = !isEdit && Boolean(loadedVideoEmbedIds[el.id]);

      return (
        <div
          key={el.id}
          className="free-el free-el-video"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 360,
            height: el.height ?? 204,
            overflow: "hidden",
            border: "1px solid var(--pf-border)",
            background: "#0f1115",
            cursor: isEdit ? "move" : "default",
            ...getFreeCornerStyle(12),
          }}
        >
          {isEdit ? (
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                color: "#fff",
                textAlign: "center",
                padding: 14,
                background:
                  "radial-gradient(circle at 30% 20%, rgba(78,114,118,0.38), rgba(15,17,21,0.94))",
                userSelect: "none",
              }}
            >
              {resolvedPosterSrc && (
                <img
                  src={resolvedPosterSrc}
                  data-asset-id={posterAssetId ?? undefined}
                  alt={videoTitle}
                  draggable={false}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    opacity: 0.48,
                    pointerEvents: "none",
                  }}
                />
              )}
              <span
                aria-hidden="true"
                style={{
                  position: "relative",
                  zIndex: 1,
                  width: 42,
                  height: 42,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.92)",
                  color: "#111",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 15,
                  pointerEvents: "none",
                }}
              >
                ▶
              </span>
              <strong
                style={{
                  position: "relative",
                  zIndex: 1,
                  fontSize: 13,
                  lineHeight: 1.25,
                  pointerEvents: "none",
                }}
              >
                {videoTitle}
              </strong>
              <span
                style={{
                  position: "relative",
                  zIndex: 1,
                  fontSize: 11,
                  opacity: 0.85,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: "rgba(15,17,21,0.7)",
                  pointerEvents: "none",
                }}
              >
                {videoMode === "direct" && el.src
                  ? "Direct Video · Preview to play"
                  : safeEmbedUrl
                    ? `${providerLabel} Embed · Requires internet`
                    : "Select to upload MP4/WebM or paste YouTube/Vimeo URL"}
              </span>
            </div>
          ) : videoMode === "direct" && resolvedVideoSrc ? (
            <video
              src={resolvedVideoSrc}
              poster={resolvedPosterSrc || undefined}
              data-asset-id={videoAssetId ?? undefined}
              controls
              playsInline
              preload="metadata"
              aria-label={videoTitle}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
                background: "#0f1115",
              }}
            />
          ) : safeEmbedUrl ? (
            isEmbedLoaded ? (
              <iframe
                src={safeEmbedUrl}
                title={videoTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ width: "100%", height: "100%", border: 0, display: "block" }}
              />
            ) : (
              <div style={{ position: "relative", width: "100%", height: "100%" }}>
                {resolvedPosterSrc && (
                  <img
                    src={resolvedPosterSrc}
                    data-asset-id={posterAssetId ?? undefined}
                    alt={videoTitle}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                      opacity: 0.82,
                    }}
                  />
                )}
                <button
                  type="button"
                  data-action="load-video-embed"
                  data-embed-url={safeEmbedUrl}
                  data-video-title={videoTitle}
                  aria-label={`Play ${videoTitle} (${providerLabel} embed, requires internet connection)`}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setLoadedVideoEmbedIds((prev) => ({ ...prev, [el.id]: true }));
                  }}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    border: 0,
                    background: "rgba(15,17,21,0.48)",
                    color: "#fff",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    fontWeight: 600,
                    fontSize: 13,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: "50%",
                      background: "rgba(255,255,255,0.92)",
                      color: "#111",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 16,
                    }}
                  >
                    ▶
                  </span>
                  <span>{videoTitle}</span>
                  <small style={{ opacity: 0.82, fontWeight: 400, fontSize: 11 }}>
                    {providerLabel} · Requires internet connection
                  </small>
                </button>
              </div>
            )
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "grid",
                placeItems: "center",
                color: "rgba(255,255,255,0.75)",
                fontSize: 12,
                padding: 12,
                textAlign: "center",
              }}
            >
              No video source configured
            </div>
          )}
        </div>
      );
    }

    if (el.kind === "button") {
      return (
        <div
          key={el.id}
          className="free-el free-el-button"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            padding: "10px 20px",
            background: "var(--pf-accent)",
            color: "var(--pf-on-accent)",
            fontWeight: 600,
            fontSize: 14,
            cursor: isEdit ? "move" : "pointer",
            ...getFreeCornerStyle(999),
          }}
        >
          {el.text || "Explore Work →"}
        </div>
      );
    }

    if (el.kind === "badge") {
      return (
        <div
          key={el.id}
          className="free-el free-el-badge"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            padding: "6px 14px",
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
            color: "var(--pf-text)",
            fontSize: 12,
            fontWeight: 600,
            ...getFreeCornerStyle(999),
          }}
        >
          {el.text || "✦ Available for Q2"}
        </div>
      );
    }

    if (el.kind === "card") {
      return (
        <div
          key={el.id}
          className="free-el free-el-card"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 240,
            padding: 18,
            border: "1px solid var(--pf-border)",
            background: "var(--pf-surface)",
            color: "var(--pf-text)",
            ...getFreeCornerStyle("var(--pf-radius)"),
          }}
        >
          <strong style={{ display: "block", marginBottom: 6 }}>
            {el.title || "Floating Card"}
          </strong>
          <p style={{ margin: 0, fontSize: 13, opacity: 0.78 }}>
            {el.body || "Double-click to edit this callout or drag it anywhere on the canvas."}
          </p>
        </div>
      );
    }

    if (el.kind === "divider") {
      return (
        <div
          key={el.id}
          className="free-el free-el-divider"
          data-el-id={el.id}
          style={{
            ...baseStyle,
            width: el.width ?? 280,
            height: 2,
            background: "var(--pf-border)",
          }}
        />
      );
    }

    return (
      <div
        key={el.id}
        className="free-el free-el-text"
        data-el-id={el.id}
        style={{
          ...baseStyle,
          fontSize: 22,
          fontWeight: 700,
          fontFamily: "var(--pf-font-heading)",
          color: "var(--pf-text)",
        }}
      >
        {el.text || "Double-click to edit text"}
      </div>
    );
  };

  const renderSectionWrap = (sec: SectionInstance, inSplitRow: boolean) => {
    const isSelected = isEdit && sec.id === selectedSectionId && selectedElementIds.length === 0;
    return (
      <PortfolioSectionNode
        key={sec.id}
        sec={sec}
        ctx={renderCtx}
        device={device}
        isSelected={isSelected}
        inSplitRow={inSplitRow}
        assetCacheVersion={assetCacheVersion}
      />
    );
  };

  const renderRows = () =>
    rows.map((row, rowIdx) => {
      if (row.length === 2) {
        return (
          <div key={`row-${rowIdx}-${row[0].id}`} className="pf-split-row">
            {row.map((sec) => renderSectionWrap(sec, true))}
          </div>
        );
      }
      return renderSectionWrap(row[0], false);
    });

  // Cancel any temporary Edit-mode motion preview or timeline scrub immediately when pointer manipulation starts
  const cancelEditTempPreview = useCallback(() => {
    if (editTempPreviewCtrlRef.current) {
      editTempPreviewCtrlRef.current.destroy();
      editTempPreviewCtrlRef.current = null;
      clearMotionPreview();
    }
    if (editScrubCtrlRef.current) {
      editScrubCtrlRef.current.destroy();
      editScrubCtrlRef.current = null;
      clearMotionScrub();
    }
  }, [clearMotionPreview, clearMotionScrub]);

  // Drag-and-drop from Left Drawer (Elements, Icons, Sections, and Phase 5.2 Motion Library) directly onto canvas
  const measureDomNodeForOverlay = (node: HTMLElement) => {
    const cEl = canvasRef.current;
    if (!cEl) return { left: 0, top: 0, width: 0, height: 0 };
    const cRect = cEl.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return {
      left: (r.left - cRect.left) / scale + cEl.scrollLeft,
      top: (r.top - cRect.top) / scale + cEl.scrollTop,
      width: r.width / scale,
      height: r.height / scale,
    };
  };

  const resolveMotionDropHit = (
    clientX: number,
    clientY: number,
    targetType: "component" | "section" | "motion-asset",
    presetLabel: string,
    eventTarget?: EventTarget | null
  ) => {
    const cEl = canvasRef.current;
    if (!cEl) return null;

    if (targetType === "motion-asset") {
      return {
        valid: false,
        targetType: "section" as const,
        targetId: null,
        left: 16,
        top: 16,
        width: Math.max(120, cEl.clientWidth - 32),
        height: 80,
        label: "Motion Assets arrive in Checkpoint 5.5",
        reason: "Motion assets are not yet enabled",
      };
    }

    const candidates: HTMLElement[] = [];
    if (typeof document.elementsFromPoint === "function") {
      for (const el of document.elementsFromPoint(clientX, clientY)) {
        if (el instanceof HTMLElement && cEl.contains(el)) {
          candidates.push(el);
        }
      }
    }
    if (eventTarget instanceof HTMLElement && cEl.contains(eventTarget)) {
      candidates.push(eventTarget);
    }

    const store = useEditorStore.getState();

    if (targetType === "section") {
      let secWrap: HTMLElement | null = null;
      for (const cand of candidates) {
        const found = cand.closest<HTMLElement>(".pf-section-wrap[data-sec-id]");
        if (found && cEl.contains(found)) {
          secWrap = found;
          break;
        }
      }
      if (!secWrap) return null;
      const secId = secWrap.dataset.secId || null;
      const secObj = secId ? store.sections.find((s) => s.id === secId) ?? null : null;
      const rect = measureDomNodeForOverlay(secWrap);
      if (!secId || !secObj) {
        return {
          valid: false,
          targetType: "section" as const,
          targetId: null,
          ...rect,
          label: "Drop on a portfolio section",
          reason: "Section not found",
        };
      }
      if (secObj.data?.locked) {
        return {
          valid: false,
          targetType: "section" as const,
          targetId: secId,
          ...rect,
          label: "Locked section",
          reason: "Unlock this section before applying motion",
        };
      }
      return {
        valid: true,
        targetType: "section" as const,
        targetId: secId,
        ...rect,
        label: `Apply "${presetLabel}" → ${getSectionDisplayName(secObj)}`,
      };
    }

    // Component preset: hit-test closest `[data-el-id]` (including nested sub-components & free elements)
    let elNode: HTMLElement | null = null;
    for (const cand of candidates) {
      if (cand.closest("[data-motion-drop-overlay='true']")) continue;
      const found = cand.closest<HTMLElement>("[data-el-id]");
      if (found && cEl.contains(found)) {
        elNode = found;
        break;
      }
    }

    if (!elNode) {
      let secWrap: HTMLElement | null = null;
      for (const cand of candidates) {
        const found = cand.closest<HTMLElement>(".pf-section-wrap[data-sec-id]");
        if (found && cEl.contains(found)) {
          secWrap = found;
          break;
        }
      }
      if (!secWrap) return null;
      const rect = measureDomNodeForOverlay(secWrap);
      return {
        valid: false,
        targetType: "component" as const,
        targetId: null,
        ...rect,
        label: "Drop directly on a component",
        reason: "Component presets target individual components, not empty section space",
      };
    }

    const elId = elNode.dataset.elId || null;
    const rect = measureDomNodeForOverlay(elNode);
    if (!elId) return null;

    const ownerSecId = getOwningSectionIdFromElementId(elId, store.sections);
    const ownerSecLocked = ownerSecId
      ? Boolean(store.sections.find((s) => s.id === ownerSecId)?.data?.locked)
      : false;
    const elLocked = Boolean(store.elementOverrides[store.device]?.[elId]?.locked) || ownerSecLocked;

    if (elLocked) {
      return {
        valid: false,
        targetType: "component" as const,
        targetId: elId,
        ...rect,
        label: "Locked component",
        reason: "Unlock this component before applying motion",
      };
    }

    return {
      valid: true,
      targetType: "component" as const,
      targetId: elId,
      ...rect,
      label: `Apply "${presetLabel}"`,
    };
  };

  const handleCanvasDragOver = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    if (draggingMotionPreset || e.dataTransfer.types.includes("application/x-pf-motion")) {
      const activeDrag = draggingMotionPreset ?? {
        presetId: "",
        targetType: "component" as const,
        label: "Motion",
      };
      const hit = resolveMotionDropHit(
        e.clientX,
        e.clientY,
        activeDrag.targetType,
        activeDrag.label,
        e.target
      );
      e.preventDefault();
      e.dataTransfer.dropEffect = hit?.valid ? "copy" : "none";
      setMotionDropTarget(hit);
      return;
    }
    if (e.dataTransfer.types.includes("application/x-pf-drop")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  };

  const handleCanvasDragLeave = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const related = e.relatedTarget as Node | null;
    if (!related || !canvasRef.current.contains(related)) {
      setMotionDropTarget(null);
    }
  };

  const handleCanvasDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    if (!isEdit) return;
    const motionRaw =
      e.dataTransfer.getData("application/x-pf-motion") ||
      (draggingMotionPreset
        ? JSON.stringify({ dropType: "motion", ...draggingMotionPreset })
        : "");
    if (motionRaw && canvasRef.current) {
      e.preventDefault();
      setMotionDropTarget(null);
      setDraggingMotionPreset(null);
      try {
        const parsed = JSON.parse(motionRaw) as {
          dropType?: string;
          presetId?: string;
          targetType?: "component" | "section" | "motion-asset";
          label?: string;
        };
        if (parsed.dropType === "motion" && parsed.presetId) {
          const tType = parsed.targetType ?? "component";
          const hit = resolveMotionDropHit(
            e.clientX,
            e.clientY,
            tType,
            parsed.label || parsed.presetId,
            e.target
          );
          if (!hit || !hit.valid || !hit.targetId) {
            showToast({
              pose: "confused",
              tone: "error",
              title: hit?.label || "Incompatible motion target",
              message:
                hit?.reason ||
                (tType === "section"
                  ? "Drop section presets onto a portfolio section."
                  : "Drop component presets directly onto an unlocked component."),
            });
            return;
          }
          const resolvedTargetId = hit.targetId;
          const resolvedTargetType = hit.targetType;
          const resolvedPresetId = parsed.presetId;
          void Promise.all([
            import("@/engines/motion/registry/presets"),
            import("@/domain/motion/legacyBridge"),
          ]).then(([{ createMotionBindingFromPreset, isMotionPresetImplemented, getMotionPresetById }, { mergeLegacyAnimationsWithMotionSlice }]) => {
            const def = getMotionPresetById(resolvedPresetId);
            if (!def || !isMotionPresetImplemented(def)) return;
            const candidate = createMotionBindingFromPreset(resolvedPresetId, resolvedTargetId, {
              targetType: resolvedTargetType,
            });
            if (!candidate) return;
            const st = useEditorStore.getState();
            const legacyMerged = mergeLegacyAnimationsWithMotionSlice(
              st.motions,
              st.elementOverrides,
              st.device
            );
            const existingLegacy =
              resolvedTargetType === "component"
                ? (legacyMerged.find(
                    (b) => b.targetId === resolvedTargetId && b.id.startsWith("legacy_anim__")
                  ) ?? null)
                : null;
            const secObj =
              resolvedTargetType === "section"
                ? st.sections.find((s) => s.id === resolvedTargetId)
                : null;
            const res = st.applyMotionBindingToTarget({
              targetId: resolvedTargetId,
              targetType: resolvedTargetType,
              candidate,
              existingLegacyBinding: existingLegacy,
              targetLabel: secObj ? getSectionDisplayName(secObj) : resolvedTargetId,
              resolution: "smart",
              selectTarget: true,
              preview: true,
            });
            if (res === "locked") {
              showToast({
                pose: "confused",
                tone: "error",
                title: "Target is locked",
                message: "Unlock this target before applying motion.",
              });
            }
          });
          return;
        }
      } catch {
        // Fall through to standard drop handling if JSON wasn't a motion payload
      }
    }

    const raw = e.dataTransfer.getData("application/x-pf-drop");
    if (!raw || !canvasRef.current) return;
    e.preventDefault();
    try {
      const payload = JSON.parse(raw) as {
        dropType: "free" | "section" | "split";
        kind?: string;
        sectionType?: string;
        splitPreset?: [string, string, number, number];
        props?: Record<string, unknown>;
      };
      const cRect = canvasRef.current.getBoundingClientRect();
      const dropHalfW = payload.kind === "icon" ? (Number(payload.props?.iconSize) || 48) / 2 : 36;
      const dropHalfH = payload.kind === "icon" ? (Number(payload.props?.iconSize) || 48) / 2 : 24;
      const x = Math.max(12, Math.round((e.clientX - cRect.left) / scale + canvasRef.current.scrollLeft - dropHalfW));
      const cx = Math.round(x - canvasRef.current.offsetWidth / 2);
      const y = Math.max(12, Math.round((e.clientY - cRect.top) / scale + canvasRef.current.scrollTop - dropHalfH));

      if (payload.dropType === "free" && payload.kind) {
        addFreeElement({
          id: `free-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          kind: payload.kind,
          x,
          cx,
          y,
          ...(payload.props ?? {}),
        });
      } else if (payload.dropType === "section" && payload.sectionType) {
        addSection(payload.sectionType);
      } else if (payload.dropType === "split" && payload.splitPreset) {
        useEditorStore.getState().addSplitRowPreset(...payload.splitPreset);
      }
    } catch {
      // ignore malformed drop payload
    }
  };

  const scaledCanvasStyle: CSSProperties = {
    ...canvasVars,
    position: "relative",
    ...(desktopWidth
      ? {
          width: desktopWidth,
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: "top left",
        }
      : {}),
  };

  return (
    <div
      ref={canvasRef}
      id="portfolioCanvas"
      className="pf-canvas"
      data-shell={theme.shell}
      data-font={theme.font}
      data-surface={theme.surfaceStyle}
      data-heading-style={theme.headingStyle || "clean"}
      data-canvas-scale={String(scale)}
      style={scaledCanvasStyle}
      onPointerDown={(e) => {
        cancelEditTempPreview();
        handleCanvasPointerDown(e);
      }}
      onPointerMove={handleCanvasPointerMove}
      onPointerLeave={handleCanvasPointerLeave}
      onDoubleClick={handleCanvasDoubleClick}
      onDragStart={(e) => {
        if (isEdit) e.preventDefault();
      }}
      onDragOver={handleCanvasDragOver}
      onDragLeave={handleCanvasDragLeave}
      onDrop={handleCanvasDrop}
    >
      {sections.length === 0 && freeElements.length === 0 ? (
        <div className="blank-state" id="blankState">
          <div className="blank-mascot-wrap">
            <MeyuMascot
              id="blankStateMeyu"
              pose="encouraging"
              width="136px"
              height="136px"
              animation="breathe"
              shadow="soft"
              alt="Meyu encouraging you to start building your portfolio"
            />
          </div>
          <div className="blank-badge">Blank Portfolio Page</div>
          <h2>
            Start building from a <em>blank canvas.</em>
          </h2>
          <p>
            Add full sections from <strong>Sections</strong>, drop freeform blocks from{" "}
            <strong>Elements</strong>, or ask <strong>Meyu</strong> in the bottom right to design
            your portfolio for you.
          </p>
          <div className="blank-quick-actions">
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => addSection("bento")}
            >
              + Add Bento Grid
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => addSection("hero")}
            >
              + Add Editorial Hero
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() =>
                addFreeElement({
                  id: `free-${Date.now()}`,
                  kind: "card",
                  x: 80,
                  y: 96,
                  title: "Featured Highlight",
                  body: "Double-click to edit or drag anywhere on your portfolio.",
                })
              }
            >
              + Drop Free Card
            </button>
            <button
              type="button"
              className="btn-blank-action"
              onClick={() => openLauncher("choices")}
            >
              Switch Start Mode
            </button>
          </div>
        </div>
      ) : theme.shell === "sidebar" ? (
        <div className="pf-shell-layout">
          <StickySidebarView ctx={renderCtx} assetCacheVersion={assetCacheVersion} />
          <div className="pf-main-scroll" id="sectionsRoot" style={{ minWidth: 0 }}>
            {renderRows()}
          </div>
        </div>
      ) : (
        <div id="sectionsRoot">{renderRows()}</div>
      )}

      {/* Freeform Elements Layer */}
      <div id="freeLayer" className="free-layer" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {freeElements.map((el) => (
          <div key={el.id} style={{ pointerEvents: "auto" }}>
            {renderFreeElement(el)}
          </div>
        ))}
      </div>

      {/* Live Snap Center Guide (DOM-driven during drag for zero React re-renders) */}
      <div
        ref={guideXRef}
        style={{
          display: "none",
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: 1,
          background: "#38BDF8",
          pointerEvents: "none",
          zIndex: 80,
        }}
      />

      {/* Marquee Multi-Select Box */}
      {marquee && (
        <div
          style={{
            position: "absolute",
            left: marquee.x,
            top: marquee.y,
            width: marquee.w,
            height: marquee.h,
            border: "1.5px dashed #38BDF8",
            background: "rgba(56, 189, 248, 0.12)",
            pointerEvents: "none",
            zIndex: 90,
          }}
        />
      )}

      {/* Editor-Only Hover Section Indicator (non-interactive, zero layout impact) */}
      {isEdit && secHoverRect && secHoverRect.secId !== selectedSectionId && (
        <div
          className="pf-sec-overlay is-hover"
          aria-hidden="true"
          style={{
            position: "absolute",
            left: secHoverRect.left,
            top: secHoverRect.top,
            width: secHoverRect.width,
            height: secHoverRect.height,
            border: "1.5px dashed rgba(78, 114, 118, 0.72)",
            borderRadius: 4,
            pointerEvents: "none",
            boxSizing: "border-box",
            zIndex: 72,
          }}
        >
          <span
            className="pf-sec-overlay-label is-hover"
            style={{
              position: "absolute",
              left: secHoverRect.top >= 24 ? -1 : 6,
              top: secHoverRect.top >= 24 ? -22 : 6,
            }}
          >
            {secHoverRect.label}
          </span>
        </div>
      )}

      {/* Editor-Only Selected Section Highlight Overlay + Section Label (zero layout impact) */}
      {isEdit && secSelRect && selectedElementIds.length === 0 && (
        <div
          className="pf-sec-overlay is-selected"
          data-selected-sec-overlay={secSelRect.secId}
          aria-hidden="true"
          style={{
            position: "absolute",
            left: secSelRect.left,
            top: secSelRect.top,
            width: secSelRect.width,
            height: secSelRect.height,
            border: secSelRect.locked
              ? "2px dashed #D97706"
              : secSelRect.hidden
                ? "2px dashed #64748B"
                : "2px solid #4E7276",
            boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.55)",
            borderRadius: 4,
            pointerEvents: "none",
            boxSizing: "border-box",
            zIndex: 75,
          }}
        >
          <span
            className={`pf-sec-overlay-label${secSelRect.locked ? " is-locked" : ""}${secSelRect.hidden ? " is-hidden" : ""}`}
            style={{
              position: "absolute",
              left: secSelRect.top >= 24 ? -2 : 6,
              top: secSelRect.top >= 24 ? -24 : 6,
            }}
          >
            <span>{secSelRect.label}</span>
            {secSelRect.locked && <span style={{ opacity: 0.9 }}>· Locked</span>}
            {secSelRect.hidden && <span style={{ opacity: 0.9 }}>· Hidden</span>}
          </span>
          {(() => {
            if (!pickingMotionOriginBindingId || secSelRect.locked) return null;
            const originBinding = motions.bindings.find(
              (b) =>
                b.id === pickingMotionOriginBindingId &&
                b.kind === "procedural" &&
                b.targetId === secSelRect.secId
            );
            if (!originBinding) return null;
            return (
              <Suspense fallback={null}>
                <CanvasOriginPickerOverlay binding={originBinding} secId={secSelRect.secId} />
              </Suspense>
            );
          })()}
        </div>
      )}

      {/* Selection Bounding Box + Resize/Rotate Handles + Clean White Quick Bar (matches Image 6 & 10) */}
      {isEdit && selRect && (
        <>
          <div
            ref={selOverlayRef}
            className="pf-sel-overlay"
            style={{
              position: "absolute",
              left: selRect.left - 3,
              top: selRect.top - 3,
              width: selRect.width + 6,
              height: selRect.height + 6,
              border: selRect.locked ? "1.5px dashed #F59E0B" : "1.5px solid #4E7276",
              borderRadius: 10,
              pointerEvents: "none",
              willChange: "transform",
              zIndex: 85,
            }}
          >
            {/* Direct Canvas Corner Drag Handles (Editor-only, active in Corner Editing Mode) */}
            {!selRect.locked &&
              cornerEditMode &&
              selectedElementIds.length === 1 &&
              (() => {
                const primaryId = selectedElementIds[0];
                const freeEl = freeElements.find((f) => f.id === primaryId) ?? null;
                const domNode =
                  canvasRef.current?.querySelector<HTMLElement>(
                    `[data-el-id="${CSS.escape(primaryId)}"]`
                  ) ?? null;
                if (!supportsCornerCustomization(domNode, freeEl, selectedSubPart)) return null;

                const effCorners = resolveEffectiveCorners(activeOverrides[primaryId], domNode);
                const boxW = selRect.width;
                const boxH = selRect.height;
                const maxInset = Math.max(11, Math.min(boxW, boxH) / 2 - 6);
                const radii = getCornerPixelRadii(effCorners, boxW, boxH);

                return (
                  <>
                    {CORNER_KEYS.map((corner) => {
                      const cVal = effCorners[corner];
                      const inset = Math.max(11, Math.min(maxInset, Math.max(11, radii[corner])));
                      const left =
                        corner === "topLeft" || corner === "bottomLeft"
                          ? inset + 3
                          : boxW + 3 - inset;
                      const top =
                        corner === "topLeft" || corner === "topRight"
                          ? inset + 3
                          : boxH + 3 - inset;
                      const isActive = effCorners.linked || activeCorner === corner;
                      const isBeveled = cVal.style === "beveled";

                      return (
                        <button
                          key={corner}
                          type="button"
                          className="el-corner-handle"
                          data-corner-handle={corner}
                          title={`Drag to adjust ${CORNER_LABELS[corner]} (${cVal.style}: ${cVal.value}${cVal.unit})`}
                          aria-label={`Adjust ${CORNER_LABELS[corner]} corner`}
                          onPointerDown={(ev) => handleCornerDragPointerDown(ev, corner)}
                          style={{
                            position: "absolute",
                            left: left - 6,
                            top: top - 6,
                            width: 12,
                            height: 12,
                            padding: 0,
                            borderRadius: isBeveled ? 2 : "50%",
                            transform: isBeveled ? "rotate(45deg)" : undefined,
                            border: isActive ? "2px solid #4E7276" : "1.5px solid #64748B",
                            background: isActive ? "#FFFFFF" : "rgba(255, 255, 255, 0.92)",
                            boxShadow: "0 1px 4px rgba(15, 23, 42, 0.25)",
                            cursor:
                              corner === "topLeft" || corner === "bottomRight"
                                ? "nwse-resize"
                                : "nesw-resize",
                            pointerEvents: "auto",
                            zIndex: 88,
                          }}
                        />
                      );
                    })}
                    {cornerDragTip && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: "absolute",
                          left: cornerDragTip.left,
                          top: cornerDragTip.top,
                          transform: "translateX(-50%)",
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: "#1E2226",
                          color: "#FFFFFF",
                          fontFamily: "var(--font-mono, ui-monospace, monospace)",
                          fontSize: "10px",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          pointerEvents: "none",
                          boxShadow: "0 3px 10px rgba(15, 23, 42, 0.25)",
                          zIndex: 96,
                        }}
                      >
                        {cornerDragTip.label}
                      </span>
                    )}
                  </>
                );
              })()}

            {!selRect.locked && (
              <button
                type="button"
                title="Drag to resize / scale"
                onPointerDown={handleResizePointerDown}
                style={{
                  position: "absolute",
                  right: -6,
                  bottom: -6,
                  width: 12,
                  height: 12,
                  borderRadius: "50%",
                  border: "2px solid #4E7276",
                  background: "#FFFFFF",
                  cursor: "nwse-resize",
                  pointerEvents: "auto",
                }}
              />
            )}
          </div>

          {/* Crisp White Quick Actions Pill (Lock / Duplicate / Delete) centered above selected element */}
          <div
            ref={quickBarRef}
            className="el-quick-bar"
            style={{
              position: "absolute",
              left: Math.max(58, selRect.left + selRect.width / 2),
              top: Math.max(6, selRect.top - 42),
              transform: "translateX(-50%)",
              willChange: "transform",
              zIndex: 95,
            }}
          >
            <button
              type="button"
              className="el-quick-btn"
              title="Lock / Unlock"
              onClick={toggleLockSelected}
            >
              <IconLock locked={selRect.locked} size={13} />
            </button>
            <button
              type="button"
              className="el-quick-btn"
              title="Duplicate"
              onClick={duplicateSelected}
            >
              <IconDuplicate size={13} />
            </button>
            <button
              type="button"
              className="el-quick-btn pf-qa-destructive"
              title="Delete / Hide"
              onClick={deleteSelected}
            >
              <IconTrash size={13} />
            </button>
          </div>

          {/* Side Circular Rotate Handle (matches Image 6 & 10) */}
          {!selRect.locked && (
            <button
              ref={rotHandleRef}
              type="button"
              className="el-rot-float"
              title="Drag to rotate"
              aria-label="Rotate component"
              onPointerDown={handleRotatePointerDown}
              style={{
                position: "absolute",
                left: selRect.left + selRect.width + 14,
                top: selRect.top + selRect.height / 2 - 15,
                willChange: "transform",
                zIndex: 95,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
                <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                <path d="M16 16h5v5" />
              </svg>
            </button>
          )}
        </>
      )}

      {/* Editor-only Motion Drag-and-Drop Target Highlight Overlay */}
      {isEdit && motionDropTarget && (
        <div
          data-motion-drop-overlay="true"
          data-motion-drop-state={motionDropTarget.valid ? "valid" : "invalid"}
          data-motion-drop-target-type={motionDropTarget.targetType}
          style={{
            position: "absolute",
            left: motionDropTarget.left,
            top: motionDropTarget.top,
            width: Math.max(24, motionDropTarget.width),
            height: Math.max(24, motionDropTarget.height),
            border: motionDropTarget.valid
              ? `${Math.max(2, Number((2 / scale).toFixed(2)))}px solid #4E7276`
              : `${Math.max(2, Number((2 / scale).toFixed(2)))}px dashed #DC2626`,
            background: motionDropTarget.valid
              ? "rgba(78, 114, 118, 0.14)"
              : "rgba(220, 38, 38, 0.08)",
            borderRadius: motionDropTarget.targetType === "section" ? 8 : 6,
            pointerEvents: "none",
            zIndex: 120,
            boxSizing: "border-box",
          }}
        >
          <span
            style={{
              position: "absolute",
              left: 0,
              top: motionDropTarget.top > 34 / scale ? -(30 / scale) : 8 / scale,
              padding: "5px 10px",
              borderRadius: 999,
              background: motionDropTarget.valid ? "#1E2226" : "#DC2626",
              color: "#FFFFFF",
              fontSize: 11,
              fontWeight: 600,
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              transform: scale !== 1 ? `scale(${(1 / scale).toFixed(3)})` : undefined,
              transformOrigin: "top left",
              boxShadow: "0 4px 12px rgba(0,0,0,0.22)",
            }}
          >
            {motionDropTarget.label}
          </span>
        </div>
      )}

      {/* Accessible Preview-only motion controls: Replay Preview & Pause/Resume Continuous Motion */}
      {!isEdit && hasAnyMotions && (
        <div
          data-pf-preview-motion-dock="true"
          role="group"
          aria-label="Preview motion playback controls"
          style={{
            position: "sticky",
            float: "right",
            bottom: 14,
            marginRight: 14,
            marginBottom: 14,
            zIndex: 90,
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <button
            type="button"
            data-pf-preview-replay="true"
            title="Scroll to top and replay preview animations"
            onClick={() => {
              if (previewViewportRef?.current) {
                previewViewportRef.current.scrollTop = 0;
              }
              motionControllerRef.current?.replayAll();
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 12px",
              borderRadius: 999,
              border: "1px solid rgba(128,128,128,0.35)",
              background: "rgba(17,17,17,0.84)",
              color: "#FFFFFF",
              fontSize: 11,
              fontWeight: 600,
              lineHeight: 1,
              cursor: "pointer",
              backdropFilter: "blur(6px)",
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Replay Preview</span>
          </button>
          {hasContinuousMotion &&
            !(
              typeof window !== "undefined" &&
              typeof window.matchMedia === "function" &&
              window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ) && (
              <button
                type="button"
                data-pf-preview-motion-toggle="true"
                aria-pressed={continuousMotionPaused}
                onClick={() => setContinuousMotionPaused(!continuousMotionPaused)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: "1px solid rgba(128,128,128,0.35)",
                  background: "rgba(17,17,17,0.84)",
                  color: "#FFFFFF",
                  fontSize: 11,
                  fontWeight: 600,
                  lineHeight: 1,
                  cursor: "pointer",
                  backdropFilter: "blur(6px)",
                }}
              >
                {continuousMotionPaused ? "Resume Motion" : "Pause Motion"}
              </button>
            )}
        </div>
      )}
    </div>
  );
}
