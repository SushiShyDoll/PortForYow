import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ScrubbableNumberInput } from "@/components/common/ScrubbableNumberInput";
import type {
  ApprovedProceduralEffectId,
  EffectParamSchema,
  MotionBinding,
  MotionPresetDefinition,
} from "@/domain/motion/types";
import { useEditorStore } from "@/stores/editorStore";

export interface ProceduralParamsPanelProps {
  binding: MotionBinding;
  preset: MotionPresetDefinition;
  mode: "basic" | "advanced";
  locked?: boolean;
  onChangeParam: (key: string, value: number | string | boolean, record: boolean) => void;
  onChangeMultiParams: (patch: Record<string, number | string | boolean>, record: boolean) => void;
  onChangeSeed: (seed: number, record?: boolean) => void;
  onEnableCanvasOriginPick?: () => void;
  isCanvasOriginPicking?: boolean;
}

const SURFACE_DISCLOSURES: Partial<Record<ApprovedProceduralEffectId, string>> = {
  "proc.glass-shatter":
    "Frosted glass reveal overlay — content stays live & accessible underneath",
  "proc.paper-burn":
    "Textured paper burn overlay — reveals live section underneath",
  "proc.ink-spread":
    "Sumi-e ink reveal overlay — section content stays live & accessible underneath",
  "proc.circular-iris":
    "Architectural aperture mask — reveals live section underneath",
  "proc.manga-panel-wipe":
    "Manga panel gutter overlay — snaps open over live section content",
  "proc.sword-slash":
    "Diagonal blade flash overlay — parts cleanly over live section content",
  "proc.camera-shutter":
    "Scroll-driven optical iris — follows native scroll smoothly without scroll-jacking",
  "proc.cinematic-crossfade":
    "Scroll-driven tonal crossfade — follows native scroll smoothly in both directions",
  "proc.soft-focus-transition":
    "Scroll-driven lens bloom veil — clears sharply as section enters view",
  "proc.poster-peel":
    "Scroll-driven poster corner fold — peels back smoothly over live section",
  "proc.crt-transition":
    "Scroll-driven phosphor aperture — opens cleanly from center scan beam",
  "proc.digital-glitch-section":
    "Scroll-driven chromatic bars — peaks mid-scroll and clears completely",
  "proc.golden-light-sweep":
    "Continuous ambient light caustics — pauses off-screen and disables on reduced motion",
  "proc.scanline-sweep":
    "Continuous editorial scanlines — pauses off-screen and disables on reduced motion",
  "proc.petal-dispersion":
    "Bounded ambient botanical petals — pauses off-screen and disables on reduced motion",
  "proc.curtain-wipe":
    "Architectural curtain overlay — reveals live section underneath",
  "proc.ambient-particles":
    "Bounded atmospheric particle overlay — pointer-transparent over live content",
};

const DEFAULT_SURFACE_DISCLOSURE =
  "Procedural visual overlay — section content stays live & accessible underneath";

/**
 * Curated primary controls surfaced in Basic mode per procedural effect.
 * Origin pad (originX + originY) is handled separately at the top of Basic mode.
 */
const BASIC_PARAM_PRIORITY: Partial<Record<ApprovedProceduralEffectId, readonly string[]>> = {
  "proc.glass-shatter": ["shardCount", "intensity", "glassTint", "opacity", "origin"],
  "proc.paper-burn": ["burnDirection", "burnSpeed", "irregularity", "edgeColor", "paperColor"],
  "proc.ink-spread": ["irregularity", "bleedSoftness", "inkColor", "edgeTint"],
  "proc.circular-iris": ["opacity", "ringWidth", "veilColor", "ringColor"],
  "proc.manga-panel-wipe": ["panelCount", "angleDeg", "inkColor", "paperTint"],
  "proc.sword-slash": ["slashAngle", "veilColor", "flashColor"],
  "proc.camera-shutter": ["bladeCount", "shutterColor", "rimColor"],
  "proc.poster-peel": ["peelCorner", "shadowStrength", "paperColor", "backColor"],
  "proc.golden-light-sweep": ["angleDeg", "intensity", "lightColor"],
  "proc.scanline-sweep": ["opacity", "beamIntensity", "lineColor"],
  "proc.petal-dispersion": ["petalCount", "driftAngle", "opacity", "petalColor"],
};

const MAX_GENERIC_BASIC_PARAMS = 5;
const PAD_INSET_PX = 7;

type OriginDirectionMode = "up" | "down" | "left" | "right" | "radial";

function resolveDirectionCue(
  raw: string
): { mode: OriginDirectionMode; label: string } | null {
  const normalized = raw.trim().toLowerCase();
  switch (normalized) {
    case "bottom-to-top":
    case "up":
      return { mode: "up", label: "Upward" };
    case "top-to-bottom":
    case "down":
      return { mode: "down", label: "Downward" };
    case "left-to-right":
    case "right":
      return { mode: "right", label: "Rightward" };
    case "right-to-left":
    case "left":
      return { mode: "left", label: "Leftward" };
    case "radial":
    case "radial-out":
    case "point-origin":
      return { mode: "radial", label: "Radial outward" };
    default:
      return null;
  }
}

interface OriginSnapPoint {
  id: string;
  label: string;
  normX: number;
  normY: number;
}

const ORIGIN_SNAP_POINTS: readonly OriginSnapPoint[] = [
  { id: "top-left", label: "Top Left", normX: 0, normY: 0 },
  { id: "top-right", label: "Top Right", normX: 1, normY: 0 },
  { id: "center", label: "Center", normX: 0.5, normY: 0.5 },
  { id: "bottom-left", label: "Bottom Left", normX: 0, normY: 1 },
  { id: "bottom-right", label: "Bottom Right", normX: 1, normY: 1 },
];

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0.5;
  return Math.max(0, Math.min(1, n));
}

function quantizeNumeric(raw: number, min: number, max: number, step: number): number {
  if (!Number.isFinite(raw)) return min;
  const clamped = Math.max(min, Math.min(max, raw));
  const safeStep = step > 0 ? step : 1;
  if (safeStep >= 1) {
    return Math.round(clamped / safeStep) * safeStep;
  }
  const decimals = Math.max(0, Math.ceil(-Math.log10(safeStep)));
  return Number((Math.round(clamped / safeStep) * safeStep).toFixed(decimals));
}

function normalizeHexColor(raw: unknown, fallback = "#1E2226"): string {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
      return trimmed.toUpperCase();
    }
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      const [, r, g, b] = trimmed;
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
  }
  return fallback.toUpperCase();
}

function getNumericParam(
  binding: MotionBinding,
  schema: EffectParamSchema
): number {
  const raw = binding.effectParams?.[schema.key];
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }
  return typeof schema.defaultValue === "number" && Number.isFinite(schema.defaultValue)
    ? schema.defaultValue
    : (schema.min ?? 0);
}

function getStringParam(
  binding: MotionBinding,
  schema: EffectParamSchema
): string {
  const raw = binding.effectParams?.[schema.key];
  if (typeof raw === "string") return raw;
  return typeof schema.defaultValue === "string" ? schema.defaultValue : "";
}

function getBooleanParam(
  binding: MotionBinding,
  schema: EffectParamSchema
): boolean {
  const raw = binding.effectParams?.[schema.key];
  if (typeof raw === "boolean") return raw;
  return Boolean(schema.defaultValue);
}

function formatOriginDisplay(value: number, schema: EffectParamSchema): string {
  const min = schema.min ?? 0;
  const max = schema.max ?? 100;
  if (max <= 1 && min >= 0) {
    return `${Math.round(clamp01(value) * 100)}%`;
  }
  const unit = schema.unit ?? "%";
  return `${Math.round(value)}${unit}`;
}

function padCoordCss(norm: number): string {
  const pct = clamp01(norm);
  return `calc(${PAD_INSET_PX}px + (100% - ${PAD_INSET_PX * 2}px) * ${pct})`;
}

export default function ProceduralParamsPanel({
  binding,
  preset,
  mode,
  locked = false,
  onChangeParam,
  onChangeMultiParams,
  onChangeSeed,
  onEnableCanvasOriginPick,
  isCanvasOriginPicking = false,
}: ProceduralParamsPanelProps) {
  const effectId = binding.effectId ?? preset.effectId;
  const paramSchemas = preset.paramSchemas ?? [];

  const originXSchema = useMemo(
    () => paramSchemas.find((s) => s.key === "originX" && s.type === "number") ?? null,
    [paramSchemas]
  );
  const originYSchema = useMemo(
    () => paramSchemas.find((s) => s.key === "originY" && s.type === "number") ?? null,
    [paramSchemas]
  );
  const hasOriginPad = Boolean(originXSchema && originYSchema);

  const { basicSchemas, advancedSchemas } = useMemo(() => {
    const nonOriginSchemas = hasOriginPad
      ? paramSchemas.filter((s) => s.key !== "originX" && s.key !== "originY")
      : paramSchemas;

    const curatedKeys = effectId ? BASIC_PARAM_PRIORITY[effectId] : undefined;
    if (curatedKeys && curatedKeys.length > 0) {
      const schemaByKey = new Map(nonOriginSchemas.map((s) => [s.key, s]));
      const basic: EffectParamSchema[] = [];
      const basicKeySet = new Set<string>();

      for (const key of curatedKeys) {
        const found = schemaByKey.get(key);
        if (found) {
          basic.push(found);
          basicKeySet.add(found.key);
        }
      }

      // Fallback if schema keys diverge from curated set
      if (basic.length === 0) {
        for (const s of nonOriginSchemas.slice(0, MAX_GENERIC_BASIC_PARAMS)) {
          basic.push(s);
          basicKeySet.add(s.key);
        }
      }

      const advanced = nonOriginSchemas.filter((s) => !basicKeySet.has(s.key));
      return { basicSchemas: basic, advancedSchemas: advanced };
    }

    const basic = nonOriginSchemas.slice(0, MAX_GENERIC_BASIC_PARAMS);
    const advanced = nonOriginSchemas.slice(MAX_GENERIC_BASIC_PARAMS);
    return { basicSchemas: basic, advancedSchemas: advanced };
  }, [effectId, hasOriginPad, paramSchemas]);

  // 2D Origin Picker state & pointer drag lifecycle
  const padRef = useRef<HTMLDivElement | null>(null);
  const padCleanupRef = useRef<(() => void) | null>(null);
  const [isDraggingPad, setIsDraggingPad] = useState(false);
  const [focusedColorKey, setFocusedColorKey] = useState<string | null>(null);

  // Atomic Undo transaction state for inline range slider drags
  const sliderDragRef = useRef<{
    key: string;
    label: string;
    lastValue: number;
    moved: boolean;
    cleanup: () => void;
  } | null>(null);

  useEffect(() => {
    return () => {
      padCleanupRef.current?.();
      sliderDragRef.current?.cleanup();
    };
  }, []);

  const activeDirectionParam = useMemo(() => {
    const burnVal = binding.effectParams?.burnDirection;
    if (typeof burnVal === "string" && burnVal.trim()) {
      return burnVal.trim();
    }
    const dispVal = binding.effectParams?.dispersionDirection;
    if (typeof dispVal === "string" && dispVal.trim()) {
      return dispVal.trim();
    }
    const burnSchema = paramSchemas.find((s) => s.key === "burnDirection");
    if (burnSchema && typeof burnSchema.defaultValue === "string") {
      return burnSchema.defaultValue;
    }
    const dispSchema = paramSchemas.find((s) => s.key === "dispersionDirection");
    if (dispSchema && typeof dispSchema.defaultValue === "string") {
      return dispSchema.defaultValue;
    }
    return null;
  }, [binding.effectParams, paramSchemas]);

  const directionCue = useMemo(
    () => (activeDirectionParam ? resolveDirectionCue(activeDirectionParam) : null),
    [activeDirectionParam]
  );

  const originMinX = originXSchema?.min ?? 0;
  const originMaxX = originXSchema?.max ?? 100;
  const originStepX = originXSchema?.step ?? (originMaxX <= 1 ? 0.01 : 1);
  const originMinY = originYSchema?.min ?? 0;
  const originMaxY = originYSchema?.max ?? 100;
  const originStepY = originYSchema?.step ?? (originMaxY <= 1 ? 0.01 : 1);

  const currentOriginX = originXSchema ? getNumericParam(binding, originXSchema) : 50;
  const currentOriginY = originYSchema ? getNumericParam(binding, originYSchema) : 50;

  const normOriginX =
    originMaxX > originMinX
      ? clamp01((currentOriginX - originMinX) / (originMaxX - originMinX))
      : 0.5;
  const normOriginY =
    originMaxY > originMinY
      ? clamp01((currentOriginY - originMinY) / (originMaxY - originMinY))
      : 0.5;

  const clientToOrigin = useCallback(
    (clientX: number, clientY: number, el: HTMLDivElement) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return { x: currentOriginX, y: currentOriginY };
      }
      const innerW = Math.max(1, rect.width - PAD_INSET_PX * 2);
      const innerH = Math.max(1, rect.height - PAD_INSET_PX * 2);
      const nx = clamp01((clientX - rect.left - PAD_INSET_PX) / innerW);
      const ny = clamp01((clientY - rect.top - PAD_INSET_PX) / innerH);
      const x = quantizeNumeric(originMinX + nx * (originMaxX - originMinX), originMinX, originMaxX, originStepX);
      const y = quantizeNumeric(originMinY + ny * (originMaxY - originMinY), originMinY, originMaxY, originStepY);
      return { x, y };
    },
    [
      currentOriginX,
      currentOriginY,
      originMinX,
      originMaxX,
      originStepX,
      originMinY,
      originMaxY,
      originStepY,
    ]
  );

  const handlePadPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (locked || e.button !== 0 || !hasOriginPad) return;
      const padEl = padRef.current;
      if (!padEl) return;

      e.preventDefault();
      e.stopPropagation();

      const pointerId = e.pointerId;
      try {
        padEl.setPointerCapture(pointerId);
      } catch {
        // Synthetic pointer events in tests may not support capture
      }

      useEditorStore.getState().beginTransaction("Adjust Effect Origin", "inspector");
      setIsDraggingPad(true);

      let lastClientX = e.clientX;
      let lastClientY = e.clientY;
      let lastPoint = clientToOrigin(e.clientX, e.clientY, padEl);
      onChangeMultiParams({ originX: lastPoint.x, originY: lastPoint.y }, false);

      let finished = false;

      const teardown = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKeyDown, true);
        try {
          if (padEl.hasPointerCapture(pointerId)) {
            padEl.releasePointerCapture(pointerId);
          }
        } catch {
          // ignore
        }
        setIsDraggingPad(false);
        padCleanupRef.current = null;
      };

      const onMove = (ev: PointerEvent) => {
        if (finished) return;
        lastClientX = ev.clientX;
        lastClientY = ev.clientY;
        const next = clientToOrigin(ev.clientX, ev.clientY, padEl);
        if (next.x !== lastPoint.x || next.y !== lastPoint.y) {
          lastPoint = next;
          onChangeMultiParams({ originX: next.x, originY: next.y }, false);
        }
      };

      const onUp = (ev: PointerEvent) => {
        if (finished) return;
        finished = true;
        const isSyntheticZeroUp =
          ev.clientX === 0 && ev.clientY === 0 && (lastClientX !== 0 || lastClientY !== 0);
        const finalPoint =
          Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY) && !isSyntheticZeroUp
            ? clientToOrigin(ev.clientX, ev.clientY, padEl)
            : lastPoint;
        teardown();
        onChangeMultiParams({ originX: finalPoint.x, originY: finalPoint.y }, true);
        useEditorStore.getState().commitTransaction("Adjust Effect Origin", "inspector");
      };

      const onCancel = () => {
        if (finished) return;
        finished = true;
        teardown();
        useEditorStore.getState().cancelTransaction();
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape" && !finished) {
          ev.preventDefault();
          ev.stopPropagation();
          onCancel();
        }
      };

      padCleanupRef.current = teardown;
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKeyDown, true);
    },
    [clientToOrigin, hasOriginPad, locked, onChangeMultiParams]
  );

  const handlePadKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (locked || !hasOriginPad) return;
      const mult = e.shiftKey ? 10 : originMaxX - originMinX >= 50 ? 5 : 1;
      let nextX = currentOriginX;
      let nextY = currentOriginY;

      if (e.key === "ArrowLeft") {
        nextX = quantizeNumeric(currentOriginX - originStepX * mult, originMinX, originMaxX, originStepX);
      } else if (e.key === "ArrowRight") {
        nextX = quantizeNumeric(currentOriginX + originStepX * mult, originMinX, originMaxX, originStepX);
      } else if (e.key === "ArrowUp") {
        nextY = quantizeNumeric(currentOriginY - originStepY * mult, originMinY, originMaxY, originStepY);
      } else if (e.key === "ArrowDown") {
        nextY = quantizeNumeric(currentOriginY + originStepY * mult, originMinY, originMaxY, originStepY);
      } else if (e.key === "Home") {
        nextX = quantizeNumeric((originMinX + originMaxX) / 2, originMinX, originMaxX, originStepX);
        nextY = quantizeNumeric((originMinY + originMaxY) / 2, originMinY, originMaxY, originStepY);
      } else {
        return;
      }

      e.preventDefault();
      if (nextX !== currentOriginX || nextY !== currentOriginY) {
        onChangeMultiParams({ originX: nextX, originY: nextY }, true);
      }
    },
    [
      currentOriginX,
      currentOriginY,
      hasOriginPad,
      locked,
      onChangeMultiParams,
      originMaxX,
      originMaxY,
      originMinX,
      originMinY,
      originStepX,
      originStepY,
    ]
  );

  const handleSnapOrigin = useCallback(
    (snap: OriginSnapPoint) => {
      if (locked || !hasOriginPad) return;
      const x = quantizeNumeric(
        originMinX + snap.normX * (originMaxX - originMinX),
        originMinX,
        originMaxX,
        originStepX
      );
      const y = quantizeNumeric(
        originMinY + snap.normY * (originMaxY - originMinY),
        originMinY,
        originMaxY,
        originStepY
      );
      onChangeMultiParams({ originX: x, originY: y }, true);
    },
    [
      hasOriginPad,
      locked,
      onChangeMultiParams,
      originMaxX,
      originMaxY,
      originMinX,
      originMinY,
      originStepX,
      originStepY,
    ]
  );

  const currentSeed =
    typeof binding.effectSeed === "number" && Number.isFinite(binding.effectSeed)
      ? Math.max(1, Math.round(binding.effectSeed))
      : 42;

  const handleRerollSeed = useCallback(() => {
    if (locked) return;
    let next = Math.floor(Math.random() * 99_999) + 1;
    if (next === currentSeed) {
      next = (next % 99_999) + 1;
    }
    onChangeSeed(next, true);
  }, [currentSeed, locked, onChangeSeed]);

  const disclosureText =
    (effectId && SURFACE_DISCLOSURES[effectId]) || DEFAULT_SURFACE_DISCLOSURE;

  const originTitle =
    effectId === "proc.glass-shatter"
      ? "Impact Origin"
      : effectId === "proc.paper-burn"
        ? "Burn Origin"
        : "Effect Origin";

  const handleSliderPointerDown = useCallback(
    (schema: EffectParamSchema, currentVal: number) => {
      if (locked) return;
      sliderDragRef.current?.cleanup();

      useEditorStore
        .getState()
        .beginTransaction(`Adjust ${schema.label}`, "inspector");

      let finished = false;

      const teardown = () => {
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKeyDown, true);
        if (sliderDragRef.current?.key === schema.key) {
          sliderDragRef.current = null;
        }
      };

      const onUp = () => {
        if (finished) return;
        finished = true;
        const drag = sliderDragRef.current;
        teardown();
        if (drag && drag.moved) {
          onChangeParam(drag.key, drag.lastValue, true);
        }
        useEditorStore
          .getState()
          .commitTransaction(`Adjust ${schema.label}`, "inspector");
      };

      const onCancel = () => {
        if (finished) return;
        finished = true;
        teardown();
        useEditorStore.getState().cancelTransaction();
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape" && !finished) {
          ev.preventDefault();
          ev.stopPropagation();
          onCancel();
        }
      };

      sliderDragRef.current = {
        key: schema.key,
        label: schema.label,
        lastValue: currentVal,
        moved: false,
        cleanup: teardown,
      };

      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKeyDown, true);
    },
    [locked, onChangeParam]
  );

  const handleSliderChange = useCallback(
    (schema: EffectParamSchema, rawNum: number) => {
      const min = schema.min ?? 0;
      const max = schema.max ?? 100;
      const step = schema.step ?? 1;
      const nextVal = quantizeNumeric(rawNum, min, max, step);

      if (sliderDragRef.current && sliderDragRef.current.key === schema.key) {
        sliderDragRef.current.lastValue = nextVal;
        sliderDragRef.current.moved = true;
        onChangeParam(schema.key, nextVal, false);
        return;
      }

      onChangeParam(schema.key, nextVal, true);
    },
    [onChangeParam]
  );

  const renderParamControl = (schema: EffectParamSchema, fullWidth: boolean) => {
    const cellStyle = {
      gridColumn: fullWidth ? "1 / -1" : undefined,
      minWidth: 0,
    } as const;

    if (schema.type === "number") {
      const val = getNumericParam(binding, schema);
      const min = schema.min ?? 0;
      const max = schema.max ?? 100;
      const step = schema.step ?? 1;
      const shiftMultiplier = step < 1 ? 5 : max - min >= 50 ? 5 : 4;
      const altMultiplier = 0.5;
      const rangeHint = `${min}–${max}${schema.unit ?? ""}`;

      return (
        <div
          key={schema.key}
          data-procedural-number-row={schema.key}
          style={{
            gridColumn: "1 / -1",
            display: "flex",
            flexDirection: "column",
            gap: 3,
            minWidth: 0,
          }}
          title={schema.description || `${schema.label} (${rangeHint})`}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#334155",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
                flex: "1 1 auto",
              }}
            >
              {schema.label}
            </span>
            <div style={{ width: 74, flexShrink: 0 }}>
              <ScrubbableNumberInput
                ariaLabel={schema.label}
                value={val}
                min={min}
                max={max}
                step={step}
                shiftMultiplier={shiftMultiplier}
                altMultiplier={altMultiplier}
                unit={schema.unit}
                compact
                disabled={locked}
                onScrubStart={() =>
                  useEditorStore
                    .getState()
                    .beginTransaction(`Adjust ${schema.label}`, "inspector")
                }
                onChange={(nextVal, isFinal) => onChangeParam(schema.key, nextVal, isFinal)}
                onScrubEnd={(committed) => {
                  if (committed) {
                    useEditorStore
                      .getState()
                      .commitTransaction(`Adjust ${schema.label}`, "inspector");
                  } else {
                    useEditorStore.getState().cancelTransaction();
                  }
                }}
                onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
              />
            </div>
          </div>
          <input
            type="range"
            data-param-slider={schema.key}
            aria-label={`${schema.label} slider`}
            title={`${schema.label} (${rangeHint})`}
            min={min}
            max={max}
            step={step}
            value={val}
            disabled={locked}
            onPointerDown={() => handleSliderPointerDown(schema, val)}
            onChange={(e) => handleSliderChange(schema, Number(e.target.value))}
            style={{
              width: "100%",
              height: 14,
              margin: 0,
              accentColor: "#4E7276",
              cursor: locked ? "not-allowed" : "pointer",
              opacity: locked ? 0.5 : 1,
              display: "block",
            }}
          />
        </div>
      );
    }

    if (schema.type === "select") {
      const val = getStringParam(binding, schema);
      const options = schema.options ?? [];
      const resolvedValue = options.some((o) => o.value === val)
        ? val
        : options[0]?.value ?? val;

      return (
        <label
          key={schema.key}
          className="select-field"
          style={cellStyle}
          title={schema.description || schema.label}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            {schema.label}
          </span>
          <select
            className="studio-select"
            aria-label={schema.label}
            disabled={locked}
            value={resolvedValue}
            onChange={(e) => onChangeParam(schema.key, e.target.value, true)}
            style={{ width: "100%", minWidth: 0 }}
          >
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      );
    }

    if (schema.type === "color") {
      const fallbackHex = normalizeHexColor(schema.defaultValue, "#1E2226");
      const hex = normalizeHexColor(binding.effectParams?.[schema.key], fallbackHex);
      const isColorFocused = focusedColorKey === schema.key;
      const colorFocusBorder = isColorFocused
        ? "1px solid #4E7276"
        : "1px solid rgba(30, 34, 38, 0.16)";
      const colorFocusShadow = isColorFocused
        ? "0 0 0 2px rgba(78, 114, 118, 0.35)"
        : "none";

      // Solo color row (fullWidth): tidy horizontal [Label .... Swatch #HEX] so it never stretches awkwardly
      if (fullWidth) {
        return (
          <div
            key={schema.key}
            style={{
              gridColumn: "1 / -1",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              minWidth: 0,
            }}
            title={schema.description || schema.label}
          >
            <span
              style={{
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#334155",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
              }}
            >
              {schema.label}
            </span>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                width: 96,
                flexShrink: 0,
                height: 26,
                padding: "0 6px",
                borderRadius: 5,
                border: colorFocusBorder,
                boxShadow: colorFocusShadow,
                background: locked ? "rgba(148, 163, 184, 0.1)" : "#FFFFFF",
                cursor: locked ? "not-allowed" : "pointer",
                opacity: locked ? 0.55 : 1,
                boxSizing: "border-box",
                transition: "border-color 0.12s ease, box-shadow 0.12s ease",
              }}
            >
              <span
                style={{
                  position: "relative",
                  width: 15,
                  height: 15,
                  borderRadius: 3.5,
                  border: "1px solid rgba(30, 34, 38, 0.2)",
                  background: hex,
                  overflow: "hidden",
                  flexShrink: 0,
                  boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.28)",
                }}
              >
                <input
                  type="color"
                  aria-label={schema.label}
                  disabled={locked}
                  value={hex}
                  onFocus={() => setFocusedColorKey(schema.key)}
                  onBlur={() =>
                    setFocusedColorKey((prev) => (prev === schema.key ? null : prev))
                  }
                  onChange={(e) => onChangeParam(schema.key, e.target.value.toUpperCase(), true)}
                  style={{
                    position: "absolute",
                    inset: -4,
                    width: 24,
                    height: 24,
                    border: "none",
                    padding: 0,
                    margin: 0,
                    opacity: 0,
                    cursor: locked ? "not-allowed" : "pointer",
                  }}
                />
              </span>
              <span
                style={{
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  color: "#1E2226",
                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                  letterSpacing: "0.02em",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  minWidth: 0,
                }}
              >
                {hex}
              </span>
            </label>
          </div>
        );
      }

      return (
        <div
          key={schema.key}
          className="select-field"
          style={cellStyle}
          title={schema.description || schema.label}
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              display: "block",
            }}
          >
            {schema.label}
          </span>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              height: 26,
              padding: "0 6px",
              borderRadius: 5,
              border: colorFocusBorder,
              boxShadow: colorFocusShadow,
              background: locked ? "rgba(148, 163, 184, 0.1)" : "#FFFFFF",
              cursor: locked ? "not-allowed" : "pointer",
              opacity: locked ? 0.55 : 1,
              minWidth: 0,
              boxSizing: "border-box",
              transition: "border-color 0.12s ease, box-shadow 0.12s ease",
            }}
          >
            <span
              style={{
                position: "relative",
                width: 15,
                height: 15,
                borderRadius: 3.5,
                border: "1px solid rgba(30, 34, 38, 0.2)",
                background: hex,
                overflow: "hidden",
                flexShrink: 0,
                boxShadow: "inset 0 0 0 1px rgba(255, 255, 255, 0.28)",
              }}
            >
              <input
                type="color"
                aria-label={schema.label}
                disabled={locked}
                value={hex}
                onFocus={() => setFocusedColorKey(schema.key)}
                onBlur={() =>
                  setFocusedColorKey((prev) => (prev === schema.key ? null : prev))
                }
                onChange={(e) => onChangeParam(schema.key, e.target.value.toUpperCase(), true)}
                style={{
                  position: "absolute",
                  inset: -4,
                  width: 24,
                  height: 24,
                  border: "none",
                  padding: 0,
                  margin: 0,
                  opacity: 0,
                  cursor: locked ? "not-allowed" : "pointer",
                }}
              />
            </span>
            <span
              style={{
                fontSize: "0.68rem",
                fontWeight: 600,
                color: "#1E2226",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                letterSpacing: "0.02em",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                minWidth: 0,
              }}
            >
              {hex}
            </span>
          </label>
        </div>
      );
    }

    // boolean
    const checked = getBooleanParam(binding, schema);
    return (
      <label
        key={schema.key}
        style={{
          gridColumn: "1 / -1",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          padding: "5px 7px",
          borderRadius: 6,
          border: "1px solid rgba(30, 34, 38, 0.12)",
          background: locked ? "rgba(148, 163, 184, 0.08)" : "#FFFFFF",
          fontSize: "0.7rem",
          fontWeight: 600,
          color: "#1E2226",
          cursor: locked ? "not-allowed" : "pointer",
          opacity: locked ? 0.6 : 1,
          minWidth: 0,
        }}
        title={schema.description || schema.label}
      >
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          {schema.label}
        </span>
        <input
          type="checkbox"
          aria-label={schema.label}
          checked={checked}
          disabled={locked}
          onChange={(e) => onChangeParam(schema.key, e.target.checked, true)}
          style={{ accentColor: "#4E7276", flexShrink: 0, margin: 0 }}
        />
      </label>
    );
  };

  /**
   * Numeric slider rows, selects, and booleans each span a clean full-width row;
   * consecutive color swatches pair side-by-side in 2 columns, while a solo color
   * uses a compact inline [Label .... Swatch #HEX] layout with no awkward stretching.
   */
  const renderSchemaGrid = (schemas: EffectParamSchema[]) => {
    if (schemas.length === 0) return null;

    const fullWidthFlags: boolean[] = new Array(schemas.length).fill(true);

    let runStart = -1;
    const flushColorRun = (endIdx: number) => {
      if (runStart < 0) return;
      const runLen = endIdx - runStart;
      // Pair consecutive color controls in 2-column rows; any odd trailing color stays inline full-width
      const pairedCount = runLen - (runLen % 2);
      for (let k = 0; k < pairedCount; k++) {
        fullWidthFlags[runStart + k] = false;
      }
      runStart = -1;
    };

    for (let i = 0; i < schemas.length; i++) {
      if (schemas[i].type === "color") {
        if (runStart < 0) runStart = i;
      } else {
        flushColorRun(i);
      }
    }
    flushColorRun(schemas.length);

    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
          gap: 7,
          width: "100%",
          minWidth: 0,
        }}
      >
        {schemas.map((schema, idx) => renderParamControl(schema, fullWidthFlags[idx]))}
      </div>
    );
  };

  const renderDirectionVectorCue = () => {
    if (!directionCue || !activeDirectionParam) return null;

    const { mode: dirMode } = directionCue;

    if (dirMode === "radial") {
      return (
        <svg
          width={48}
          height={48}
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          data-origin-direction-cue={dirMode}
          data-origin-direction-value={activeDirectionParam}
          style={{
            position: "absolute",
            left: padCoordCss(normOriginX),
            top: padCoordCss(normOriginY),
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            overflow: "visible",
            zIndex: 2,
          }}
        >
          <circle
            cx="24"
            cy="24"
            r="12"
            stroke="rgba(78, 114, 118, 0.34)"
            strokeWidth="1"
            strokeDasharray="2.5 2.5"
          />
          {[45, 135, 225, 315].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 24 24)`}>
              <path
                d="M24 14.5V6.5"
                stroke="#4E7276"
                strokeOpacity="0.78"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M21.4 9.2L24 6.2L26.6 9.2"
                stroke="#4E7276"
                strokeOpacity="0.82"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </svg>
      );
    }

    // Shift directional arrow slightly inward when origin dot sits against the target wall so the arrowhead stays legible
    let shiftX = 0;
    let shiftY = 0;
    let rotationDeg = 0;

    if (dirMode === "up") {
      rotationDeg = 0;
      if (normOriginY < 0.34) shiftY = 17;
    } else if (dirMode === "down") {
      rotationDeg = 180;
      if (normOriginY > 0.66) shiftY = -17;
    } else if (dirMode === "right") {
      rotationDeg = 90;
      if (normOriginX > 0.78) shiftX = -17;
    } else {
      rotationDeg = -90;
      if (normOriginX < 0.22) shiftX = 17;
    }

    return (
      <svg
        width={48}
        height={48}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        data-origin-direction-cue={dirMode}
        data-origin-direction-value={activeDirectionParam}
        style={{
          position: "absolute",
          left: padCoordCss(normOriginX),
          top: padCoordCss(normOriginY),
          transform: `translate(calc(-50% + ${shiftX}px), calc(-50% + ${shiftY}px))`,
          pointerEvents: "none",
          overflow: "visible",
          zIndex: 2,
        }}
      >
        <g transform={`rotate(${rotationDeg} 24 24)`}>
          {/* Subtle wave-front baseline */}
          <path
            d="M17 18H31"
            stroke="rgba(30, 34, 38, 0.22)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeDasharray="2 2"
          />
          {/* Primary teal directional vector shaft */}
          <path
            d="M24 21.5V5.5"
            stroke="#4E7276"
            strokeOpacity="0.88"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Crisp chevron arrowhead */}
          <path
            d="M20.2 9.5L24 5.2L27.8 9.5"
            stroke="#4E7276"
            strokeOpacity="0.92"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  };

  return (
    <div
      data-procedural-params-panel="true"
      data-procedural-effect-id={effectId ?? ""}
      data-procedural-mode={mode}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      {/* Honest Surface Disclosure Strip */}
      <div
        role="note"
        data-procedural-surface-disclosure="true"
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 6,
          padding: "6px 8px",
          borderRadius: 7,
          background: "rgba(78, 114, 118, 0.08)",
          border: "1px solid rgba(78, 114, 118, 0.22)",
          color: "#2F4F52",
          fontSize: "0.64rem",
          lineHeight: 1.38,
          minWidth: 0,
        }}
      >
        <svg
          width={12}
          height={12}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0, marginTop: 1, color: "#4E7276" }}
        >
          <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 7.2V11.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="4.9" r="0.85" fill="currentColor" />
        </svg>
        <span style={{ minWidth: 0, wordBreak: "break-word" }}>{disclosureText}</span>
      </div>

      {/* Basic Mode: Interactive 2D Origin Picker Pad + Primary Creative Controls */}
      {mode === "basic" && (
        <>
          {hasOriginPad && originXSchema && originYSchema && (
            <div
              data-origin-picker-pad="true"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 5,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 600,
                    color: "#334155",
                    whiteSpace: "nowrap",
                  }}
                >
                  {originTitle}
                </span>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                  <span
                    data-origin-readout="true"
                    style={{
                      fontSize: "0.63rem",
                      fontWeight: 600,
                      color: "#64748B",
                      fontFamily:
                        "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatOriginDisplay(currentOriginX, originXSchema)},{" "}
                    {formatOriginDisplay(currentOriginY, originYSchema)}
                  </span>
                  {onEnableCanvasOriginPick && (
                    <button
                      type="button"
                      data-canvas-origin-pick-btn="true"
                      aria-label="Pick origin on canvas"
                      aria-pressed={isCanvasOriginPicking}
                      disabled={locked}
                      onClick={onEnableCanvasOriginPick}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        height: 20,
                        padding: "0 6px",
                        borderRadius: 5,
                        border: isCanvasOriginPicking
                          ? "1px solid #1E2226"
                          : "1px solid rgba(30, 34, 38, 0.18)",
                        background: isCanvasOriginPicking ? "#1E2226" : "#FFFFFF",
                        color: isCanvasOriginPicking ? "#FFFFFF" : "#1E2226",
                        fontSize: "0.6rem",
                        fontWeight: 600,
                        cursor: locked ? "not-allowed" : "pointer",
                        opacity: locked ? 0.5 : 1,
                        whiteSpace: "nowrap",
                        transition: "background 0.12s ease, border-color 0.12s ease, color 0.12s ease",
                      }}
                    >
                      <svg
                        width={10}
                        height={10}
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                        style={{ flexShrink: 0, color: isCanvasOriginPicking ? "#7CC4CA" : "#4E7276" }}
                      >
                        <circle cx="8" cy="8" r="4.5" stroke="currentColor" strokeWidth="1.5" />
                        <path
                          d="M8 1.5V4M8 12V14.5M1.5 8H4M12 8H14.5"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>Pick on Canvas</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 100% × 68px Monochrome + Teal Interactive Origin Surface */}
              <div
                ref={padRef}
                role="application"
                tabIndex={locked ? -1 : 0}
                aria-label={`${originTitle} pad. Current position ${formatOriginDisplay(
                  currentOriginX,
                  originXSchema
                )} horizontal, ${formatOriginDisplay(
                  currentOriginY,
                  originYSchema
                )} vertical${
                  directionCue ? `, direction ${directionCue.label}` : ""
                }. Drag or use arrow keys to adjust.`}
                data-origin-pad-surface="true"
                onPointerDown={handlePadPointerDown}
                onKeyDown={handlePadKeyDown}
                style={{
                  position: "relative",
                  width: "100%",
                  height: 68,
                  borderRadius: 7,
                  border: isDraggingPad
                    ? "1.5px solid #4E7276"
                    : "1px solid rgba(30, 34, 38, 0.16)",
                  background:
                    "radial-gradient(circle at 1px 1px, rgba(30, 34, 38, 0.1) 1px, transparent 0) 0 0 / 12px 12px, linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 100%)",
                  boxShadow: isDraggingPad
                    ? "0 0 0 2px rgba(78, 114, 118, 0.18)"
                    : "inset 0 1px 2px rgba(30, 34, 38, 0.04)",
                  cursor: locked ? "not-allowed" : isDraggingPad ? "grabbing" : "crosshair",
                  touchAction: "none",
                  userSelect: "none",
                  overflow: "hidden",
                  boxSizing: "border-box",
                  opacity: locked ? 0.55 : 1,
                  transition: "border-color 0.12s ease, box-shadow 0.12s ease",
                }}
              >
                {/* Static subtle center grid guides */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 0,
                    bottom: 0,
                    width: 1,
                    background: "rgba(30, 34, 38, 0.07)",
                    pointerEvents: "none",
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: 0,
                    right: 0,
                    height: 1,
                    background: "rgba(30, 34, 38, 0.07)",
                    pointerEvents: "none",
                  }}
                />

                {/* Active crosshair hairlines tracking current origin */}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: padCoordCss(normOriginX),
                    top: 0,
                    bottom: 0,
                    width: 1,
                    background: "rgba(78, 114, 118, 0.34)",
                    transform: "translateX(-0.5px)",
                    pointerEvents: "none",
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    top: padCoordCss(normOriginY),
                    left: 0,
                    right: 0,
                    height: 1,
                    background: "rgba(78, 114, 118, 0.34)",
                    transform: "translateY(-0.5px)",
                    pointerEvents: "none",
                  }}
                />

                {/* Quick Corner & Center Snap Dots */}
                {ORIGIN_SNAP_POINTS.map((snap) => {
                  const isNearSnap =
                    Math.abs(normOriginX - snap.normX) <= 0.03 &&
                    Math.abs(normOriginY - snap.normY) <= 0.03;
                  return (
                    <button
                      key={snap.id}
                      type="button"
                      data-origin-snap={snap.id}
                      aria-label={`Snap origin to ${snap.label}`}
                      title={`Snap to ${snap.label}`}
                      disabled={locked}
                      onPointerDown={(ev) => {
                        ev.stopPropagation();
                      }}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        handleSnapOrigin(snap);
                      }}
                      style={{
                        position: "absolute",
                        left: padCoordCss(snap.normX),
                        top: padCoordCss(snap.normY),
                        width: 12,
                        height: 12,
                        padding: 0,
                        border: "none",
                        background: "transparent",
                        transform: "translate(-50%, -50%)",
                        display: "grid",
                        placeItems: "center",
                        cursor: locked ? "not-allowed" : "pointer",
                        zIndex: 2,
                      }}
                    >
                      <span
                        style={{
                          width: isNearSnap ? 6 : 5,
                          height: isNearSnap ? 6 : 5,
                          borderRadius: 999,
                          background: isNearSnap ? "#4E7276" : "rgba(30, 34, 38, 0.24)",
                          border: "1px solid rgba(255, 255, 255, 0.9)",
                          transition: "background 0.1s ease, transform 0.1s ease",
                        }}
                      />
                    </button>
                  );
                })}

                {/* Directional Vector Indicator Cue (when burnDirection or dispersionDirection is active) */}
                {renderDirectionVectorCue()}

                {/* Draggable Crosshair Handle Dot */}
                <div
                  aria-hidden="true"
                  data-origin-dot="true"
                  style={{
                    position: "absolute",
                    left: padCoordCss(normOriginX),
                    top: padCoordCss(normOriginY),
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    background: "#4E7276",
                    border: "2px solid #FFFFFF",
                    boxShadow: isDraggingPad
                      ? "0 0 0 3px rgba(78, 114, 118, 0.26), 0 2px 5px rgba(30, 34, 38, 0.35)"
                      : "0 1px 4px rgba(30, 34, 38, 0.35)",
                    transform: isDraggingPad
                      ? "translate(-50%, -50%) scale(1.15)"
                      : "translate(-50%, -50%)",
                    pointerEvents: "none",
                    zIndex: 3,
                    transition: isDraggingPad ? "none" : "transform 0.1s ease, box-shadow 0.1s ease",
                  }}
                />
              </div>
            </div>
          )}

          {renderSchemaGrid(basicSchemas)}
        </>
      )}

      {/* Advanced Mode: All Remaining Artistic & Technical Parameters + Precision Origin + Variation Seed */}
      {mode === "advanced" && (
        <>
          {hasOriginPad && originXSchema && originYSchema && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
                gap: 7,
                width: "100%",
                minWidth: 0,
              }}
            >
              {renderParamControl(originXSchema, true)}
              {renderParamControl(originYSchema, true)}
            </div>
          )}

          {renderSchemaGrid(advancedSchemas)}

          {/* Variation Seed Row */}
          <div
            data-procedural-seed-row="true"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              padding: "7px 8px",
              borderRadius: 7,
              background: "#FFFFFF",
              border: "1px solid var(--ui-border, #e2e8f0)",
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 6,
                minWidth: 0,
              }}
            >
              <span
                style={{
                  fontSize: "0.66rem",
                  fontWeight: 600,
                  color: "#475569",
                  whiteSpace: "nowrap",
                }}
              >
                Variation Seed
              </span>
              <span
                data-effect-seed={currentSeed}
                style={{
                  fontSize: "0.63rem",
                  fontWeight: 700,
                  color: "#64748B",
                  fontFamily:
                    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                }}
              >
                #{currentSeed}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                width: "100%",
                minWidth: 0,
              }}
            >
              <div style={{ flex: "1 1 0", minWidth: 0 }}>
                <ScrubbableNumberInput
                  ariaLabel="Variation seed"
                  prefix="#"
                  value={currentSeed}
                  min={1}
                  max={999999}
                  step={1}
                  shiftMultiplier={10}
                  altMultiplier={1}
                  compact
                  disabled={locked}
                  onScrubStart={() =>
                    useEditorStore
                      .getState()
                      .beginTransaction("Adjust Variation Seed", "inspector")
                  }
                  onChange={(val, isFinal) =>
                    onChangeSeed(Math.max(1, Math.round(val)), isFinal)
                  }
                  onScrubEnd={(committed) => {
                    if (committed) {
                      useEditorStore
                        .getState()
                        .commitTransaction("Adjust Variation Seed", "inspector");
                    } else {
                      useEditorStore.getState().cancelTransaction();
                    }
                  }}
                  onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                />
              </div>

              <button
                type="button"
                data-reroll-seed-btn="true"
                aria-label="Reroll variation seed"
                disabled={locked}
                onClick={handleRerollSeed}
                style={{
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  height: 25,
                  padding: "0 8px",
                  borderRadius: 5,
                  border: "1px solid rgba(30, 34, 38, 0.2)",
                  background: "#F8FAFC",
                  color: "#1E2226",
                  fontSize: "0.65rem",
                  fontWeight: 600,
                  cursor: locked ? "not-allowed" : "pointer",
                  opacity: locked ? 0.5 : 1,
                  whiteSpace: "nowrap",
                  transition: "border-color 0.12s ease, background 0.12s ease",
                }}
              >
                <svg
                  width={11}
                  height={11}
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  style={{ flexShrink: 0, color: "#4E7276" }}
                >
                  <path
                    d="M2.5 5H5.2L10.8 11H13.5M11.8 9.2L13.5 11L11.8 12.8"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2.5 11H5.2L6.8 9.2M9.2 6.8L10.8 5H13.5M11.8 3.2L13.5 5L11.8 6.8"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Reroll Seed</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
