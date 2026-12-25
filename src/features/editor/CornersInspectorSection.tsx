import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ScrubbableNumberInput,
  useNumericScrub,
} from "@/components/common/ScrubbableNumberInput";
import {
  areCornersEqual,
  areCornersUniform,
  cloneCorners,
  computeCornerCss,
  CORNER_KEYS,
  CORNER_LABELS,
  CORNER_PRESETS,
  CORNER_SHORT_LABELS,
  createCornerValue,
  getCornerPixelRadii,
  resolveEffectiveCorners,
  resolveSharedCornersSummary,
  supportsCornerCustomization,
  updateCornersConfig,
} from "@/engines/canvas/cornerEngine";
import { getOwningSectionIdFromElementId } from "@/features/editor/sectionManager";
import { useEditorStore } from "@/stores/editorStore";
import type {
  CornerKey,
  CornersConfig,
  CornerStyle,
  CornerUnit,
  CornerValue,
  ElementOverride,
} from "@/types/editor";

const INV_SQRT2 = Math.SQRT1_2;

const CORNER_DIAGONAL_VECTORS: Record<
  CornerKey,
  { ux: number; uy: number; cursor: "nwse-resize" | "nesw-resize" }
> = {
  topLeft: { ux: INV_SQRT2, uy: INV_SQRT2, cursor: "nwse-resize" },
  topRight: { ux: -INV_SQRT2, uy: INV_SQRT2, cursor: "nesw-resize" },
  bottomLeft: { ux: INV_SQRT2, uy: -INV_SQRT2, cursor: "nesw-resize" },
  bottomRight: { ux: -INV_SQRT2, uy: -INV_SQRT2, cursor: "nwse-resize" },
};

function CornerStyleIcon({ style }: { style: CornerStyle }) {
  if (style === "square") {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" aria-hidden="true">
        <path d="M3 13V3h10" />
      </svg>
    );
  }
  if (style === "rounded") {
    return (
      <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 13V9a6 6 0 0 1 6-6h4" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 13V8.5L8.5 3H13" />
    </svg>
  );
}

function CornerPositionIcon({ corner }: { corner: CornerKey }) {
  const path =
    corner === "topLeft"
      ? "M3 11V5a2 2 0 0 1 2-2h6"
      : corner === "topRight"
        ? "M5 3h6a2 2 0 0 1 2 2v6"
        : corner === "bottomRight"
          ? "M13 5v6a2 2 0 0 1-2 2H5"
          : "M11 13H5a2 2 0 0 1-2-2V5";
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

function scaleCornersForPreview(config: CornersConfig, pxScale: number): CornersConfig {
  const scaleOne = (cv: CornerValue): CornerValue => {
    if (cv.style === "square" || cv.value <= 0) return { ...cv };
    if (cv.unit === "%") return { ...cv };
    if (cv.value >= 900) return { ...cv };
    return {
      ...cv,
      value: Math.max(1, Math.round(cv.value * pxScale)),
    };
  };
  return {
    linked: config.linked,
    topLeft: scaleOne(config.topLeft),
    topRight: scaleOne(config.topRight),
    bottomRight: scaleOne(config.bottomRight),
    bottomLeft: scaleOne(config.bottomLeft),
  };
}

function computePresetSwatchCss(config: CornersConfig) {
  return computeCornerCss(scaleCornersForPreview(config, 0.25));
}

function computePreviewBoxGeometry(realW: number, realH: number): {
  previewW: number;
  previewH: number;
  previewScale: number;
} {
  const safeW = Math.max(24, realW);
  const safeH = Math.max(24, realH);
  const maxW = 148;
  const maxH = 86;
  const minW = 48;
  const minH = 38;

  const fitRatio = Math.min(maxW / safeW, maxH / safeH);
  const previewW = Math.max(minW, Math.min(maxW, Math.round(safeW * fitRatio)));
  const previewH = Math.max(minH, Math.min(maxH, Math.round(safeH * fitRatio)));
  const previewScale = Math.min(previewW / safeW, previewH / safeH);

  return { previewW, previewH, previewScale };
}

interface CornerCellProps {
  corner: CornerKey;
  val: CornerValue;
  isSelected: boolean;
  isMixed: boolean;
  isLocked: boolean;
  onSelect: () => void;
  onScrubStart: () => void;
  onChange: (nextVal: number, isFinal: boolean) => void;
  onScrubEnd: (committed: boolean) => void;
  onScrubCancel: () => void;
}

function SpatialCornerCell({
  corner,
  val,
  isSelected,
  isMixed,
  isLocked,
  onSelect,
  onScrubStart,
  onChange,
  onScrubEnd,
  onScrubCancel,
}: CornerCellProps) {
  const maxForUnit = val.unit === "%" ? 50 : 999;
  const labelScrub = useNumericScrub({
    value: isMixed ? "" : val.value,
    min: 0,
    max: maxForUnit,
    step: 1,
    shiftMultiplier: val.unit === "%" ? 5 : 10,
    altMultiplier: 0.25,
    pixelsPerStep: val.unit === "%" ? 3 : 2,
    disabled: isLocked,
    onScrubStart: () => {
      onSelect();
      onScrubStart();
    },
    onChange,
    onScrubEnd: (committed) => onScrubEnd(committed),
    onScrubCancel,
    onClickWithoutDrag: onSelect,
  });

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={isSelected}
      aria-label={`${CORNER_LABELS[corner]} corner`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: "6px 7px",
        borderRadius: 8,
        cursor: "pointer",
        background:
          isSelected || labelScrub.isScrubbing
            ? "rgba(78, 114, 118, 0.12)"
            : "var(--ui-panel-alt)",
        border:
          isSelected || labelScrub.isScrubbing
            ? "1.5px solid #4E7276"
            : "1px solid var(--ui-border)",
        transition: "border-color 0.14s ease, background-color 0.14s ease",
      }}
    >
      <div
        data-scrub-label={corner}
        title={
          isLocked
            ? `${CORNER_LABELS[corner]} (Locked)`
            : `Drag horizontally to scrub ${CORNER_LABELS[corner]} (Shift: fast, Alt: fine)`
        }
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          labelScrub.handlePointerDown(e);
        }}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "0.66rem",
          fontWeight: 700,
          color: isSelected || labelScrub.isScrubbing ? "#1E2226" : "#64748B",
          cursor: isLocked ? "not-allowed" : "ew-resize",
          userSelect: "none",
          touchAction: "none",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <CornerPositionIcon corner={corner} />
          {CORNER_SHORT_LABELS[corner]}
        </span>
        <span style={{ opacity: 0.75 }} title={`Style: ${val.style}`}>
          <CornerStyleIcon style={val.style} />
        </span>
      </div>

      <ScrubbableNumberInput
        compact
        value={isMixed ? "" : val.value}
        min={0}
        max={maxForUnit}
        step={1}
        shiftMultiplier={val.unit === "%" ? 5 : 10}
        altMultiplier={0.25}
        pixelsPerStep={val.unit === "%" ? 3 : 2}
        unit={val.unit}
        disabled={isLocked}
        placeholder={isMixed ? "Mix" : "0"}
        ariaLabel={`${CORNER_LABELS[corner]} value`}
        title={`Drag horizontally to scrub ${CORNER_LABELS[corner]} (Shift: fast, Alt: fine) · Click to type`}
        onActivate={onSelect}
        onScrubStart={onScrubStart}
        onChange={onChange}
        onScrubEnd={(committed) => onScrubEnd(committed)}
        onScrubCancel={onScrubCancel}
      />
    </div>
  );
}

export const CornersInspectorSection = forwardRef<HTMLDivElement>(function CornersInspectorSection(
  _props,
  ref
) {
  const device = useEditorStore((s) => s.device);
  const theme = useEditorStore((s) => s.theme);
  const sections = useEditorStore((s) => s.sections);
  const freeElements = useEditorStore((s) => s.freeElements);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSubPart = useEditorStore((s) => s.selectedSubPart);
  const cornerEditMode = useEditorStore((s) => s.cornerEditMode);
  const activeCorner = useEditorStore((s) => s.activeCorner);
  const setElementOverride = useEditorStore((s) => s.setElementOverride);
  const setCornerEditMode = useEditorStore((s) => s.setCornerEditMode);
  const setActiveCorner = useEditorStore((s) => s.setActiveCorner);

  const activeOverrides = elementOverrides[device] ?? {};

  // Resolve compatible selected elements via the capability system
  const { compatibleIds, unlockedCompatibleIds, nodesById } = useMemo(() => {
    const canvas =
      document.getElementById("portfolioCanvas") ??
      document.querySelector<HTMLElement>(".pf-canvas");
    const compat: string[] = [];
    const unlocked: string[] = [];
    const nodes: Record<string, HTMLElement | null> = {};

    selectedElementIds.forEach((id) => {
      const freeEl = freeElements.find((f) => f.id === id) ?? null;
      const domNode = canvas?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`) ?? null;
      if (!supportsCornerCustomization(domNode, freeEl, selectedSubPart)) return;
      compat.push(id);
      nodes[id] = domNode;
      const ownerSecId = getOwningSectionIdFromElementId(id, sections);
      const secLocked = ownerSecId
        ? Boolean(sections.find((s) => s.id === ownerSecId)?.data?.locked)
        : false;
      if (!activeOverrides[id]?.locked && !secLocked) {
        unlocked.push(id);
      }
    });

    return { compatibleIds: compat, unlockedCompatibleIds: unlocked, nodesById: nodes };
  }, [selectedElementIds, freeElements, selectedSubPart, sections, activeOverrides, theme, device]);

  const primaryCompatId = compatibleIds[0] ?? null;

  // Measure real unscaled component dimensions for accurate aspect-ratio preview & drag conversion
  const [compDims, setCompDims] = useState<{ w: number; h: number }>({ w: 200, h: 140 });
  const [draggingPreviewCorner, setDraggingPreviewCorner] = useState<CornerKey | null>(null);
  const [previewDragBadge, setPreviewDragBadge] = useState<string | null>(null);
  const transactionBaselineRef = useRef<Record<string, ElementOverride | undefined> | null>(null);
  const previewDragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      previewDragCleanupRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!primaryCompatId) return;
    const raf = window.requestAnimationFrame(() => {
      const canvas =
        document.getElementById("portfolioCanvas") ??
        document.querySelector<HTMLElement>(".pf-canvas");
      const node = canvas?.querySelector<HTMLElement>(
        `[data-el-id="${CSS.escape(primaryCompatId)}"]`
      );
      if (!canvas || !node) return;
      const scale = Number(canvas.dataset.canvasScale || "1") || 1;
      const r = node.getBoundingClientRect();
      const w = Math.max(24, Math.round(r.width / scale));
      const h = Math.max(24, Math.round(r.height / scale));
      setCompDims((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });
    return () => window.cancelAnimationFrame(raf);
  }, [primaryCompatId, activeOverrides, freeElements, sections, device]);

  // Re-evaluate baseline computed corners on next frame after DOM overrides apply/clear (e.g. Reset All or template switch)
  const [domSyncTick, setDomSyncTick] = useState(0);
  useEffect(() => {
    if (!primaryCompatId) return;
    const raf = window.requestAnimationFrame(() => {
      setDomSyncTick((t) => t + 1);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [primaryCompatId, activeOverrides, theme, device, sections]);

  const summary = useMemo(
    () => resolveSharedCornersSummary(compatibleIds, activeOverrides, nodesById),
    [compatibleIds, activeOverrides, nodesById, domSyncTick]
  );

  // Atomic transaction helpers for single-step Undo/Redo + Escape cancellation
  const beginTransaction = useCallback(() => {
    const store = useEditorStore.getState();
    if (store.historyStack.length === 0) {
      store.recordHistory();
    }
    const devMap = store.elementOverrides[store.device] ?? {};
    const snapshot: Record<string, ElementOverride | undefined> = {};
    unlockedCompatibleIds.forEach((id) => {
      const ov = devMap[id];
      snapshot[id] = ov ? (JSON.parse(JSON.stringify(ov)) as ElementOverride) : undefined;
    });
    transactionBaselineRef.current = snapshot;
  }, [unlockedCompatibleIds]);

  const commitTransaction = useCallback(() => {
    transactionBaselineRef.current = null;
    useEditorStore.getState().recordHistory();
  }, []);

  const cancelTransaction = useCallback(() => {
    const baseline = transactionBaselineRef.current;
    transactionBaselineRef.current = null;
    if (!baseline) return;
    const store = useEditorStore.getState();
    const dev = store.device;
    const nextDevMap = { ...(store.elementOverrides[dev] ?? {}) };
    Object.entries(baseline).forEach(([id, ov]) => {
      if (ov === undefined) {
        delete nextDevMap[id];
      } else {
        nextDevMap[id] = ov;
      }
    });
    useEditorStore.setState({
      elementOverrides: {
        ...store.elementOverrides,
        [dev]: nextDevMap,
      },
    });
  }, []);

  const applyCornersToUnlocked = useCallback(
    (
      updater: (prev: CornersConfig, id: string) => CornersConfig,
      record = true
    ) => {
      if (unlockedCompatibleIds.length === 0) return;
      const devMap = useEditorStore.getState().elementOverrides[device] ?? {};
      const canvas =
        document.getElementById("portfolioCanvas") ??
        document.querySelector<HTMLElement>(".pf-canvas");
      unlockedCompatibleIds.forEach((id, idx) => {
        const node = canvas?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`) ?? null;
        const prev = resolveEffectiveCorners(devMap[id], node);
        const next = updater(prev, id);
        setElementOverride(
          id,
          { corners: next, radius: undefined },
          record && idx === unlockedCompatibleIds.length - 1
        );
      });
    },
    [unlockedCompatibleIds, device, setElementOverride]
  );

  // Do not display Corners controls for unsupported components
  if (compatibleIds.length === 0) return null;

  const isLocked = unlockedCompatibleIds.length === 0;
  const corners = summary.corners;
  const isLinked = corners.linked;
  const isUniform = areCornersUniform(corners);
  const currentCornerVal = corners[activeCorner];
  const isCurrentMixed =
    summary.mixedCorners[activeCorner] || (isLinked && summary.hasAnyMixed);

  const { previewW, previewH, previewScale } = computePreviewBoxGeometry(compDims.w, compDims.h);
  const scaledPreviewCorners = scaleCornersForPreview(corners, previewScale);
  const previewCss = computeCornerCss(scaledPreviewCorners);
  const previewRadii = getCornerPixelRadii(scaledPreviewCorners, previewW, previewH);
  const minPreviewInset = 7;
  const maxPreviewInset = Math.max(minPreviewInset, Math.min(previewW, previewH) / 2 - 11);

  const sliderMax = currentCornerVal.unit === "%" ? 50 : 120;
  const canUseCanvasHandles = selectedElementIds.length === 1 && !isLocked;

  const handleToggleLinked = () => {
    if (isLocked) return;
    const nextLinked = !isLinked;
    // Never silently destroy existing asymmetric values when switching to Linked mode
    applyCornersToUnlocked((prev) => ({ ...cloneCorners(prev), linked: nextLinked }), true);
  };

  const handleSyncAllToActive = () => {
    if (isLocked) return;
    const targetVal = { ...currentCornerVal };
    applyCornersToUnlocked(
      () => ({
        linked: true,
        topLeft: { ...targetVal },
        topRight: { ...targetVal },
        bottomRight: { ...targetVal },
        bottomLeft: { ...targetVal },
      }),
      true
    );
  };

  const handleUpdateCorner = (
    corner: CornerKey,
    patch: Partial<CornerValue>,
    record = true
  ) => {
    if (isLocked) return;
    applyCornersToUnlocked((prev) => updateCornersConfig(prev, corner, patch), record);
  };

  const handleApplyPreset = (presetConfig: CornersConfig) => {
    if (isLocked) return;
    applyCornersToUnlocked(() => cloneCorners(presetConfig), true);
  };

  const handleResetSelectedCorner = () => {
    if (isLocked) return;
    applyCornersToUnlocked((prev) => {
      const next = cloneCorners(prev);
      if (next.linked) {
        next.linked = false;
      }
      next[activeCorner] = createCornerValue("square", 0, next[activeCorner].unit);
      return next;
    }, true);
  };

  const handleResetAllCorners = () => {
    if (isLocked) return;
    unlockedCompatibleIds.forEach((id, idx) => {
      setElementOverride(
        id,
        { corners: undefined, radius: undefined },
        idx === unlockedCompatibleIds.length - 1
      );
    });
    setCornerEditMode(false);
  };

  // Interactive Corner Preview Handle Dragging (Diagonal projection + aspect scaling + Escape cancel + 1 undo step)
  const handlePreviewHandlePointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    corner: CornerKey
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (isLocked || e.button !== 0) return;

    setActiveCorner(corner);

    const handleEl = e.currentTarget;
    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    const { ux, uy, cursor } = CORNER_DIAGONAL_VECTORS[corner];

    const startDevMap = useEditorStore.getState().elementOverrides[device] ?? {};
    const canvasForStart =
      document.getElementById("portfolioCanvas") ??
      document.querySelector<HTMLElement>(".pf-canvas");
    const startPerElCorners: Record<string, CornersConfig> = {};
    unlockedCompatibleIds.forEach((id) => {
      const node =
        canvasForStart?.querySelector<HTMLElement>(`[data-el-id="${CSS.escape(id)}"]`) ?? null;
      startPerElCorners[id] = resolveEffectiveCorners(startDevMap[id], node);
    });

    const primaryStartCorners = startPerElCorners[unlockedCompatibleIds[0]] ?? corners;
    const primaryCornerStart = primaryStartCorners[corner];
    const unit = primaryCornerStart.unit;
    const baseVal = primaryCornerStart.style === "square" ? 0 : primaryCornerStart.value;
    const preserveStyle: CornerStyle =
      primaryCornerStart.style === "beveled" ? "beveled" : "rounded";

    const realMinDim = Math.max(24, Math.min(compDims.w, compDims.h));
    const previewMinDim = Math.max(16, Math.min(previewW, previewH));
    const visualMaxRadiusPx = Math.round(realMinDim / 2);
    // For pill components (e.g. 999px), start dragging from the visually effective radius so outward drags un-round immediately
    const effectiveStartVal =
      unit === "px" && baseVal > visualMaxRadiusPx ? visualMaxRadiusPx : baseVal;
    const maxDragVal = unit === "%" ? 50 : Math.min(999, Math.max(effectiveStartVal, visualMaxRadiusPx));

    let active = false;
    let lastClientX = startX;
    let lastClientY = startY;
    let accumVal = effectiveStartVal;
    let lastEmittedVal = baseVal;
    let rafId: number | null = null;
    let pendingVal: number | null = null;
    let finished = false;

    const prevBodyCursor = document.body.style.cursor;
    const prevBodyUserSelect = document.body.style.userSelect;

    try {
      handleEl.setPointerCapture(pointerId);
    } catch {
      // Synthetic pointer events may not support capture
    }

    const emitValue = (val: number) => {
      const nextStyle: CornerStyle = val <= 0 ? "square" : preserveStyle;
      applyCornersToUnlocked(
        (_prev, id) => {
          const baseCfg = startPerElCorners[id] ?? resolveEffectiveCorners(undefined);
          const cornerOrigStyle = baseCfg[corner].style;
          const styleForEl: CornerStyle =
            val <= 0 ? "square" : cornerOrigStyle === "beveled" ? "beveled" : nextStyle;
          return updateCornersConfig(baseCfg, corner, {
            value: val,
            style: styleForEl,
            unit,
          });
        },
        false
      );
      const labelPrefix = primaryStartCorners.linked ? "All" : CORNER_SHORT_LABELS[corner];
      setPreviewDragBadge(`${labelPrefix} · ${val}${unit}`);
    };

    const flushPending = () => {
      rafId = null;
      if (pendingVal === null || finished) return;
      const v = pendingVal;
      pendingVal = null;
      if (v !== lastEmittedVal) {
        lastEmittedVal = v;
        emitValue(v);
      }
    };

    const teardown = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKeyDown, true);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      document.body.style.cursor = prevBodyCursor;
      document.body.style.userSelect = prevBodyUserSelect;
      try {
        if (handleEl.hasPointerCapture(pointerId)) {
          handleEl.releasePointerCapture(pointerId);
        }
      } catch {
        // ignore
      }
      setDraggingPreviewCorner(null);
      setPreviewDragBadge(null);
      previewDragCleanupRef.current = null;
    };

    const onMove = (ev: PointerEvent) => {
      if (finished) return;
      if (!active) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 3) return;
        active = true;
        lastClientX = ev.clientX;
        lastClientY = ev.clientY;
        if (
          document.activeElement instanceof HTMLInputElement ||
          document.activeElement instanceof HTMLTextAreaElement
        ) {
          document.activeElement.blur();
        }
        setDraggingPreviewCorner(corner);
        document.body.style.cursor = cursor;
        document.body.style.userSelect = "none";
        window.getSelection()?.removeAllRanges();
        beginTransaction();
        return;
      }

      const dx = ev.clientX - lastClientX;
      const dy = ev.clientY - lastClientY;
      lastClientX = ev.clientX;
      lastClientY = ev.clientY;

      // Project movement onto the corner's inward diagonal axis (tolerates imperfect angles)
      const projectedPreviewPx = dx * ux + dy * uy;
      if (projectedPreviewPx === 0) return;

      const modMult = ev.shiftKey ? 2.5 : ev.altKey ? 0.25 : 1;
      const deltaInUnit =
        unit === "%"
          ? (projectedPreviewPx / previewMinDim) * 100 * modMult
          : (projectedPreviewPx / Math.max(0.08, previewScale)) * modMult;

      accumVal = Math.max(0, Math.min(maxDragVal, accumVal + deltaInUnit));
      pendingVal = Math.round(accumVal);

      if (rafId === null) {
        rafId = window.requestAnimationFrame(flushPending);
      }
    };

    const onUp = () => {
      if (finished) return;
      finished = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (pendingVal !== null && pendingVal !== lastEmittedVal) {
        lastEmittedVal = pendingVal;
        emitValue(pendingVal);
      }
      teardown();
      if (active) {
        commitTransaction();
      }
    };

    const onCancel = () => {
      if (finished) return;
      finished = true;
      teardown();
      if (active) {
        cancelTransaction();
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && active && !finished) {
        ev.preventDefault();
        ev.stopPropagation();
        onCancel();
      }
    };

    previewDragCleanupRef.current = teardown;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKeyDown, true);
  };

  const renderCornerCell = (corner: CornerKey) => (
    <SpatialCornerCell
      key={corner}
      corner={corner}
      val={corners[corner]}
      isSelected={!isLinked && activeCorner === corner}
      isMixed={summary.mixedCorners[corner]}
      isLocked={isLocked}
      onSelect={() => setActiveCorner(corner)}
      onScrubStart={beginTransaction}
      onChange={(nextVal, isFinal) => handleUpdateCorner(corner, { value: nextVal }, isFinal)}
      onScrubEnd={(committed) => {
        if (committed) commitTransaction();
      }}
      onScrubCancel={cancelTransaction}
    />
  );

  return (
    <div
      ref={ref}
      id="cornersInspectorGroup"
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
      {/* Header: Corners + Linked Toggle + Canvas Handles Toggle */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
          marginBottom: 8,
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <label className="control-label" style={{ margin: 0 }}>
            Corners
          </label>
          {summary.hasAnyMixed && (
            <span
              style={{
                fontSize: "0.62rem",
                fontWeight: 700,
                color: "#4E7276",
                background: "rgba(78, 114, 118, 0.14)",
                padding: "1px 6px",
                borderRadius: 999,
              }}
            >
              Mixed
            </span>
          )}
          {isLocked && (
            <span
              style={{
                fontSize: "0.62rem",
                fontWeight: 700,
                color: "#B45309",
                background: "rgba(217, 119, 6, 0.14)",
                padding: "1px 6px",
                borderRadius: 999,
              }}
            >
              Locked
            </span>
          )}
        </div>

        <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          {/* Linked / Independent Mode Toggle */}
          <button
            type="button"
            className={`seg-btn ${isLinked ? "active" : ""}`}
            disabled={isLocked}
            aria-pressed={isLinked}
            title={
              isLinked
                ? "Linked mode: edits apply to all 4 corners (click for independent)"
                : "Independent mode: edit each corner separately (click to link)"
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "3px 7px",
              fontSize: "0.66rem",
            }}
            onClick={handleToggleLinked}
          >
            {isLinked ? (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            ) : (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="m5.17 11.75-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                <line x1="2" y1="2" x2="22" y2="22" />
              </svg>
            )}
            <span>{isLinked ? "Linked" : "Indiv"}</span>
          </button>

          {/* Direct Canvas Corner Handles Mode Toggle */}
          {canUseCanvasHandles && (
            <button
              type="button"
              className={`seg-btn ${cornerEditMode ? "active" : ""}`}
              aria-pressed={cornerEditMode}
              title="Toggle direct corner drag handles on canvas"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "3px 6px",
              }}
              onClick={() => setCornerEditMode(!cornerEditMode)}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9V6a2 2 0 0 1 2-2h3" />
                <path d="M15 4h3a2 2 0 0 1 2 2v3" />
                <path d="M20 15v3a2 2 0 0 1-2 2h-3" />
                <path d="M9 20H6a2 2 0 0 1-2-2v-3" />
                <circle cx="9" cy="9" r="1.5" fill="currentColor" />
                <circle cx="15" cy="15" r="1.5" fill="currentColor" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Non-destructive asymmetric notice when Linked mode is toggled on over differing corners */}
      {isLinked && !isUniform && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 6,
            padding: "5px 8px",
            marginBottom: 8,
            borderRadius: 7,
            background: "rgba(78, 114, 118, 0.08)",
            border: "1px solid rgba(78, 114, 118, 0.24)",
            fontSize: "0.68rem",
            color: "#334155",
          }}
        >
          <span>Asymmetric values preserved</span>
          <button
            type="button"
            className="btn-tiny"
            onClick={handleSyncAllToActive}
          >
            Sync all
          </button>
        </div>
      )}

      {/* Spatial 2x2 Corner Grid flanking Interactive Aspect-Scaled Visual Corner Preview */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 6,
          marginBottom: 8,
        }}
      >
        {renderCornerCell("topLeft")}
        {renderCornerCell("topRight")}

        {/* Interactive Aspect-Scaled Visual Corner Preview Stage */}
        <div
          style={{
            gridColumn: "1 / -1",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: 102,
            padding: "12px 10px",
            borderRadius: 8,
            background: "var(--ui-panel-alt)",
            border: draggingPreviewCorner
              ? "1px solid #4E7276"
              : "1px solid var(--ui-border)",
            transition: "border-color 0.14s ease",
            userSelect: "none",
          }}
        >
          {previewDragBadge && (
            <span
              data-corner-drag-readout="true"
              aria-live="polite"
              style={{
                position: "absolute",
                top: 5,
                right: 7,
                padding: "1px 6px",
                borderRadius: 999,
                background: "#1E2226",
                color: "#FFFFFF",
                fontFamily: "var(--font-mono, ui-monospace, monospace)",
                fontSize: "0.62rem",
                fontWeight: 700,
                pointerEvents: "none",
                zIndex: 5,
              }}
            >
              {previewDragBadge}
            </span>
          )}

          {/* Shared relative wrapper so bevel clip-path on preview shape never clips handle hit targets */}
          <div
            style={{
              position: "relative",
              width: previewW,
              height: previewH,
              flexShrink: 0,
            }}
          >
            {/* Actual Scaled Visual Preview Shape */}
            <div
              data-corner-preview="true"
              data-preview-width={previewW}
              data-preview-height={previewH}
              aria-label="Visual corner preview"
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(135deg, #4E7276 0%, #2C3E42 100%)",
                borderRadius: previewCss.borderRadius,
                clipPath: previewCss.clipPath || undefined,
                transition: draggingPreviewCorner
                  ? "none"
                  : "border-radius 0.14s ease, clip-path 0.14s ease",
                boxShadow: previewCss.hasBevel
                  ? undefined
                  : "0 4px 12px rgba(15, 23, 42, 0.16)",
              }}
            />

            {/* 4 Interactive Draggable Corner Handles positioned dynamically by corner values */}
            {CORNER_KEYS.map((corner) => {
              const cVal = corners[corner];
              const inset = Math.max(
                minPreviewInset,
                Math.min(maxPreviewInset, Math.max(minPreviewInset, previewRadii[corner]))
              );
              const left =
                corner === "topLeft" || corner === "bottomLeft" ? inset : previewW - inset;
              const top =
                corner === "topLeft" || corner === "topRight" ? inset : previewH - inset;
              const isActive = isLinked || activeCorner === corner;
              const isBeingDragged = draggingPreviewCorner === corner;
              const isBeveled = cVal.style === "beveled";
              const { cursor } = CORNER_DIAGONAL_VECTORS[corner];
              const hitSize = Math.max(
                14,
                Math.min(22, Math.floor(Math.min(previewW, previewH) / 2))
              );

              return (
                <button
                  key={corner}
                  type="button"
                  className={`pf-preview-corner-handle${isActive ? " is-active" : ""}${isBeingDragged ? " is-dragging" : ""}`}
                  data-preview-corner-handle={corner}
                  disabled={isLocked}
                  title={`Drag inward/outward to adjust ${CORNER_LABELS[corner]} (${cVal.style}: ${cVal.value}${cVal.unit}) · Click to select`}
                  aria-label={`Drag ${CORNER_LABELS[corner]} corner handle`}
                  onPointerDown={(ev) => handlePreviewHandlePointerDown(ev, corner)}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setActiveCorner(corner);
                  }}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    transform: "translate(-50%, -50%)",
                    width: hitSize,
                    height: hitSize,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    display: "grid",
                    placeItems: "center",
                    cursor: isLocked ? "not-allowed" : cursor,
                    touchAction: "none",
                    zIndex: isBeingDragged ? 4 : isActive ? 3 : 2,
                  }}
                >
                  <span
                    className="pf-preview-corner-dot"
                    aria-hidden="true"
                    style={{
                      display: "block",
                      width: isBeingDragged ? 10 : isActive ? 9 : 7,
                      height: isBeingDragged ? 10 : isActive ? 9 : 7,
                      borderRadius: isBeveled ? 2 : "50%",
                      transform: isBeveled ? "rotate(45deg)" : undefined,
                      border: isActive
                        ? "2px solid #FFFFFF"
                        : "1.5px solid rgba(255, 255, 255, 0.85)",
                      background: isBeingDragged
                        ? "#1E2226"
                        : isActive
                          ? "#4E7276"
                          : "rgba(30, 34, 38, 0.55)",
                      boxShadow: isActive
                        ? "0 0 0 1.5px rgba(30, 34, 38, 0.35), 0 1px 4px rgba(0, 0, 0, 0.25)"
                        : "0 1px 3px rgba(0, 0, 0, 0.22)",
                      transition: isBeingDragged ? "none" : "width 0.12s ease, height 0.12s ease, background-color 0.12s ease",
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {renderCornerCell("bottomLeft")}
        {renderCornerCell("bottomRight")}
      </div>

      {/* Active Corner Style, Scrubbable Value, Unit & Slider Controls */}
      <div
        style={{
          padding: "8px 9px",
          borderRadius: 8,
          background: "var(--ui-panel-alt)",
          border: "1px solid var(--ui-border)",
          marginBottom: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "0.68rem",
            fontWeight: 700,
            color: "#334155",
            marginBottom: 6,
          }}
        >
          <span>{isLinked ? "All 4 Corners" : CORNER_LABELS[activeCorner]}</span>
          <span style={{ color: "#64748B", fontWeight: 600 }}>
            {isCurrentMixed
              ? "Mixed"
              : `${currentCornerVal.style} · ${currentCornerVal.value}${currentCornerVal.unit}`}
          </span>
        </div>

        {/* Corner Style Selector */}
        <div
          className="segmented-row"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 4,
            marginBottom: 8,
          }}
        >
          {(
            [
              { id: "square", label: "Square" },
              { id: "rounded", label: "Rounded" },
              { id: "beveled", label: "Beveled" },
            ] as Array<{ id: CornerStyle; label: string }>
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              disabled={isLocked}
              className={`seg-btn ${!isCurrentMixed && currentCornerVal.style === st.id ? "active" : ""}`}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                padding: "5px 3px",
                fontSize: "0.68rem",
              }}
              onClick={() => handleUpdateCorner(activeCorner, { style: st.id }, true)}
            >
              <CornerStyleIcon style={st.id} />
              <span>{st.label}</span>
            </button>
          ))}
        </div>

        {/* Scrubbable Numeric Value + Unit Toggle */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: 6,
            alignItems: "center",
            marginBottom: 7,
          }}
        >
          <ScrubbableNumberInput
            value={isCurrentMixed ? "" : currentCornerVal.value}
            min={0}
            max={currentCornerVal.unit === "%" ? 50 : 999}
            step={1}
            shiftMultiplier={currentCornerVal.unit === "%" ? 5 : 10}
            altMultiplier={0.25}
            pixelsPerStep={currentCornerVal.unit === "%" ? 3 : 2}
            prefix={<CornerPositionIcon corner={activeCorner} />}
            disabled={isLocked}
            placeholder={isCurrentMixed ? "Mixed" : "0"}
            ariaLabel="Active corner value"
            title="Drag horizontally to scrub (Shift: fast, Alt: fine) · Click to type"
            onScrubStart={beginTransaction}
            onChange={(nextVal, isFinal) =>
              handleUpdateCorner(activeCorner, { value: nextVal }, isFinal)
            }
            onScrubEnd={(committed) => {
              if (committed) commitTransaction();
            }}
            onScrubCancel={cancelTransaction}
          />

          <div className="segmented-row" style={{ gap: 2 }}>
            {(["px", "%"] as CornerUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                disabled={isLocked}
                className={`seg-btn ${currentCornerVal.unit === u ? "active" : ""}`}
                style={{ padding: "5px 8px", fontSize: "0.68rem" }}
                onClick={() => handleUpdateCorner(activeCorner, { unit: u }, true)}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        {/* Adjustable Value Slider */}
        <input
          type="range"
          aria-label="Corner radius or bevel slider"
          min={0}
          max={sliderMax}
          step={1}
          disabled={isLocked}
          value={Math.min(sliderMax, isCurrentMixed ? 0 : currentCornerVal.value)}
          style={{ width: "100%" }}
          onPointerDown={beginTransaction}
          onChange={(e) => handleUpdateCorner(activeCorner, { value: Number(e.target.value) }, false)}
          onPointerUp={commitTransaction}
          onBlur={() => {
            if (transactionBaselineRef.current) commitTransaction();
          }}
        />
      </div>

      {/* Corner Presets (8 visual shape shortcuts) */}
      <div style={{ marginBottom: 8 }}>
        <span
          style={{
            display: "block",
            fontSize: "0.68rem",
            fontWeight: 600,
            color: "#64748B",
            marginBottom: 5,
          }}
        >
          Presets
        </span>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 5,
          }}
        >
          {CORNER_PRESETS.map((preset) => {
            const pCss = computePresetSwatchCss(preset.config);
            const isActivePreset =
              !summary.hasAnyMixed && areCornersEqual(corners, preset.config);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isLocked}
                title={preset.name}
                aria-label={preset.name}
                data-corner-preset={preset.id}
                onClick={() => handleApplyPreset(preset.config)}
                style={{
                  display: "grid",
                  placeItems: "center",
                  height: 30,
                  padding: 4,
                  borderRadius: 7,
                  border: isActivePreset
                    ? "1.5px solid #4E7276"
                    : "1px solid var(--ui-border)",
                  background: isActivePreset
                    ? "rgba(78, 114, 118, 0.14)"
                    : "var(--ui-panel-alt)",
                  cursor: isLocked ? "not-allowed" : "pointer",
                  opacity: isLocked ? 0.45 : 1,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: "block",
                    width: preset.id === "pill" ? 24 : 20,
                    height: preset.id === "pill" ? 12 : 16,
                    background: isActivePreset ? "#4E7276" : "#334155",
                    borderRadius: pCss.borderRadius,
                    clipPath: pCss.clipPath || undefined,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset Controls */}
      <div className="segmented-row">
        <button
          type="button"
          className="seg-btn"
          disabled={isLocked}
          style={{ fontSize: "0.7rem", padding: "5px 6px" }}
          onClick={handleResetSelectedCorner}
        >
          Reset Corner
        </button>
        <button
          type="button"
          className="seg-btn"
          disabled={isLocked || !summary.hasCustomCorners}
          style={{
            fontSize: "0.7rem",
            padding: "5px 6px",
            opacity: isLocked || !summary.hasCustomCorners ? 0.45 : 1,
          }}
          onClick={handleResetAllCorners}
        >
          Reset All
        </button>
      </div>
    </div>
  );
});
