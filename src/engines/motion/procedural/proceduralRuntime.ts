import type { MotionBinding } from "@/domain/motion/types";
import {
  CAMERA_SHUTTER_PRIMITIVE,
  CIRCULAR_IRIS_PRIMITIVE,
  MANGA_PANEL_WIPE_PRIMITIVE,
  SWORD_SLASH_PRIMITIVE,
  serializeCameraShutterSource,
  serializeCircularIrisSource,
  serializeMangaPanelWipeSource,
  serializeSwordSlashSource,
} from "./clipMaskPrimitive";
import {
  PETAL_DISPERSION_PRIMITIVE,
  POSTER_PEEL_PRIMITIVE,
  serializePetalDispersionSource,
  serializePosterPeelSource,
} from "./foldAndPetalPrimitive";
import {
  GLASS_SHATTER_PRIMITIVE,
  serializeGlassShatterSource,
} from "./fractureMeshPrimitive";
import {
  INK_SPREAD_PRIMITIVE,
  serializeInkSpreadSource,
} from "./inkSpreadPrimitive";
import {
  PAPER_BURN_PRIMITIVE,
  serializePaperBurnSource,
} from "./noiseErosionPrimitive";
import {
  CINEMATIC_CROSSFADE_PRIMITIVE,
  CRT_TRANSITION_PRIMITIVE,
  DIGITAL_GLITCH_SECTION_PRIMITIVE,
  GOLDEN_LIGHT_SWEEP_PRIMITIVE,
  SCANLINE_SWEEP_PRIMITIVE,
  SOFT_FOCUS_TRANSITION_PRIMITIVE,
  serializeCinematicCrossfadeSource,
  serializeCrtTransitionSource,
  serializeDigitalGlitchSectionSource,
  serializeGoldenLightSweepSource,
  serializeScanlineSweepSource,
  serializeSoftFocusTransitionSource,
} from "./opticalSignalPrimitive";
import { serializeProceduralMathKernelSource } from "./prngAndNoise";
import type {
  ImplementedProceduralEffectId,
  ProceduralDevice,
  ProceduralEffectInstance,
  ProceduralMountOptions,
  ProceduralOverlayHost,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";

export const SUPPORTED_PROCEDURAL_EFFECT_IDS: readonly ImplementedProceduralEffectId[] = [
  "proc.glass-shatter",
  "proc.paper-burn",
  "proc.ink-spread",
  "proc.circular-iris",
  "proc.manga-panel-wipe",
  "proc.sword-slash",
  "proc.camera-shutter",
  "proc.cinematic-crossfade",
  "proc.soft-focus-transition",
  "proc.golden-light-sweep",
  "proc.crt-transition",
  "proc.digital-glitch-section",
  "proc.scanline-sweep",
  "proc.poster-peel",
  "proc.petal-dispersion",
] as const;

const FACTORY_BY_EFFECT_ID: Readonly<Record<string, ProceduralPrimitiveFactory>> = {
  "proc.glass-shatter": GLASS_SHATTER_PRIMITIVE,
  "proc.paper-burn": PAPER_BURN_PRIMITIVE,
  "proc.ink-spread": INK_SPREAD_PRIMITIVE,
  "proc.circular-iris": CIRCULAR_IRIS_PRIMITIVE,
  "proc.manga-panel-wipe": MANGA_PANEL_WIPE_PRIMITIVE,
  "proc.sword-slash": SWORD_SLASH_PRIMITIVE,
  "proc.camera-shutter": CAMERA_SHUTTER_PRIMITIVE,
  "proc.cinematic-crossfade": CINEMATIC_CROSSFADE_PRIMITIVE,
  "proc.soft-focus-transition": SOFT_FOCUS_TRANSITION_PRIMITIVE,
  "proc.golden-light-sweep": GOLDEN_LIGHT_SWEEP_PRIMITIVE,
  "proc.crt-transition": CRT_TRANSITION_PRIMITIVE,
  "proc.digital-glitch-section": DIGITAL_GLITCH_SECTION_PRIMITIVE,
  "proc.scanline-sweep": SCANLINE_SWEEP_PRIMITIVE,
  "proc.poster-peel": POSTER_PEEL_PRIMITIVE,
  "proc.petal-dispersion": PETAL_DISPERSION_PRIMITIVE,
};

const SERIALIZER_BY_EFFECT_ID: Readonly<Record<string, () => string>> = {
  "proc.glass-shatter": serializeGlassShatterSource,
  "proc.paper-burn": serializePaperBurnSource,
  "proc.ink-spread": serializeInkSpreadSource,
  "proc.circular-iris": serializeCircularIrisSource,
  "proc.manga-panel-wipe": serializeMangaPanelWipeSource,
  "proc.sword-slash": serializeSwordSlashSource,
  "proc.camera-shutter": serializeCameraShutterSource,
  "proc.cinematic-crossfade": serializeCinematicCrossfadeSource,
  "proc.soft-focus-transition": serializeSoftFocusTransitionSource,
  "proc.golden-light-sweep": serializeGoldenLightSweepSource,
  "proc.crt-transition": serializeCrtTransitionSource,
  "proc.digital-glitch-section": serializeDigitalGlitchSectionSource,
  "proc.scanline-sweep": serializeScanlineSweepSource,
  "proc.poster-peel": serializePosterPeelSource,
  "proc.petal-dispersion": serializePetalDispersionSource,
};

export function serializeProceduralEffectSource(effectId: string | undefined): string | null {
  if (!effectId || !Object.prototype.hasOwnProperty.call(SERIALIZER_BY_EFFECT_ID, effectId)) {
    return null;
  }
  return SERIALIZER_BY_EFFECT_ID[effectId]();
}

export function isSupportedProceduralEffect(
  effectId: string | undefined
): effectId is ImplementedProceduralEffectId {
  return typeof effectId === "string" && Object.prototype.hasOwnProperty.call(FACTORY_BY_EFFECT_ID, effectId);
}

export function getProceduralPrimitiveFactory(
  effectId: string | undefined
): ProceduralPrimitiveFactory | null {
  if (!effectId || !Object.prototype.hasOwnProperty.call(FACTORY_BY_EFFECT_ID, effectId)) {
    return null;
  }
  return FACTORY_BY_EFFECT_ID[effectId] ?? null;
}

export {
  serializeProceduralMathKernelSource,
  serializeGlassShatterSource,
  serializePaperBurnSource,
};

interface BackingMetrics {
  cssW: number;
  cssH: number;
  dpr: number;
  pixelW: number;
  pixelH: number;
}

function computeAdaptiveBacking(
  rawCssW: number,
  rawCssH: number,
  device: ProceduralDevice
): BackingMetrics {
  const cssW = Math.max(1, Math.round(Number.isFinite(rawCssW) ? rawCssW : 1));
  const cssH = Math.max(1, Math.round(Number.isFinite(rawCssH) ? rawCssH : 1));
  const maxDpr = device === "mobile" ? 1.5 : 2;
  const maxPixels = device === "mobile" ? 900_000 : 2_400_000;
  const nativeDpr =
    typeof window !== "undefined" && typeof window.devicePixelRatio === "number"
      ? window.devicePixelRatio
      : 1;
  const cappedDpr = Math.min(Math.max(1, nativeDpr), maxDpr);
  const areaScale = Math.sqrt(maxPixels / Math.max(1, cssW * cssH));
  const effDpr = Math.max(0.5, Math.min(cappedDpr, areaScale));
  return {
    cssW,
    cssH,
    dpr: effDpr,
    pixelW: Math.max(1, Math.round(cssW * effDpr)),
    pixelH: Math.max(1, Math.round(cssH * effDpr)),
  };
}

function resolveEffectiveParams(
  binding: MotionBinding,
  device: ProceduralDevice
): ProceduralParamMap {
  const base = binding.effectParams ?? {};
  if (device === "mobile" && binding.responsive?.mobile?.effectParams) {
    return { ...base, ...binding.responsive.mobile.effectParams };
  }
  return { ...base };
}

interface MountedProceduralEntry {
  bindingId: string;
  targetEl: HTMLElement;
  canvas: HTMLCanvasElement;
  instance: ProceduralEffectInstance;
  device: ProceduralDevice;
  resizeObserver: ResizeObserver | null;
  lastProgress: number;
  keepVisibleAtEnd: boolean;
  onFailOpen?: (bindingId: string, error: unknown) => void;
}

interface SavedPositionState {
  inlinePosition: string;
  refCount: number;
}

/**
 * Non-destructive Canvas 2D overlay manager for procedural section VFX.
 *
 * Architectural guarantees:
 * - Never hides or mutates opacity/clipPath on the underlying DOM section (`opacity: 1` always accessible).
 * - Uses `aria-hidden="true"` and `pointer-events: none` on every overlay `<canvas>`.
 * - Caps DPR (`<= 2` desktop / `<= 1.5` mobile) and backing-store area (`<= 2.4M px` / `<= 0.9M px`).
 * - Removes `<canvas>` immediately on `completeBinding`, error (fail-open), or `destroy()`.
 */
export class ProceduralOverlayManager implements ProceduralOverlayHost {
  private readonly entries = new Map<string, MountedProceduralEntry>();
  private readonly savedPositions = new Map<HTMLElement, SavedPositionState>();
  private destroyed = false;

  private acquirePositioningContext(targetEl: HTMLElement): void {
    const existing = this.savedPositions.get(targetEl);
    if (existing) {
      existing.refCount += 1;
      return;
    }
    const inlinePos = targetEl.style.position || "";
    const computedPos =
      typeof window !== "undefined" && typeof window.getComputedStyle === "function"
        ? window.getComputedStyle(targetEl).position
        : inlinePos || "static";
    if (!computedPos || computedPos === "static") {
      targetEl.style.position = "relative";
      this.savedPositions.set(targetEl, { inlinePosition: inlinePos, refCount: 1 });
    }
  }

  private releasePositioningContext(targetEl: HTMLElement): void {
    const existing = this.savedPositions.get(targetEl);
    if (!existing) return;
    existing.refCount -= 1;
    if (existing.refCount <= 0) {
      targetEl.style.position = existing.inlinePosition;
      this.savedPositions.delete(targetEl);
    }
  }

  mountBinding(
    binding: MotionBinding,
    targetEl: HTMLElement,
    opts: ProceduralMountOptions
  ): boolean {
    if (this.destroyed) return false;
    if (binding.kind !== "procedural") return false;

    const factory = getProceduralPrimitiveFactory(binding.effectId);
    if (!factory) return false;

    const reducedMotion = Boolean(opts.reducedMotion);
    if (
      reducedMotion &&
      (binding.reducedMotion === "disable" || binding.reducedMotion === "instant")
    ) {
      // Never mount heavy overlay under reduced motion when configured to disable or instant
      return false;
    }

    if (typeof document === "undefined") return false;

    // Tear down any prior overlay for the same binding id before re-mounting
    if (this.entries.has(binding.id)) {
      this.unmountBinding(binding.id);
    }

    const rect = targetEl.getBoundingClientRect();
    const cssW = rect.width > 0 ? rect.width : targetEl.clientWidth || 320;
    const cssH = rect.height > 0 ? rect.height : targetEl.clientHeight || 240;
    const metrics = computeAdaptiveBacking(cssW, cssH, opts.device);

    const canvas = document.createElement("canvas");
    canvas.className = "pf-motion-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.pfFxBinding = binding.id;
    if (binding.effectId) {
      canvas.dataset.pfFxEffect = binding.effectId;
    }
    canvas.width = metrics.pixelW;
    canvas.height = metrics.pixelH;
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:30;display:block;";

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      // Fail-open when Canvas 2D context is unsupported
      return false;
    }

    try {
      const seed =
        typeof binding.effectSeed === "number" && Number.isFinite(binding.effectSeed)
          ? binding.effectSeed
          : 42;
      const params = resolveEffectiveParams(binding, opts.device);

      const instance = factory.createInstance({
        ctx,
        width: metrics.cssW,
        height: metrics.cssH,
        dpr: metrics.dpr,
        device: opts.device,
        seed,
        params,
        reducedMotion,
      });

      this.acquirePositioningContext(targetEl);
      targetEl.appendChild(canvas);

      const entry: MountedProceduralEntry = {
        bindingId: binding.id,
        targetEl,
        canvas,
        instance,
        device: opts.device,
        resizeObserver: null,
        lastProgress: typeof opts.initialProgress === "number" ? opts.initialProgress : 0,
        keepVisibleAtEnd:
          binding.trigger.type === "loop" || binding.timing.iterations === "infinite",
        onFailOpen: opts.onFailOpen,
      };

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver((roEntries) => {
          const live = this.entries.get(binding.id);
          if (!live || this.destroyed) return;
          const box = roEntries[0]?.contentRect;
          const nextW = box ? box.width : targetEl.clientWidth;
          const nextH = box ? box.height : targetEl.clientHeight;
          if (!nextW || !nextH) return;
          const nextMetrics = computeAdaptiveBacking(nextW, nextH, live.device);
          if (
            live.canvas.width === nextMetrics.pixelW &&
            live.canvas.height === nextMetrics.pixelH
          ) {
            return;
          }
          try {
            live.canvas.width = nextMetrics.pixelW;
            live.canvas.height = nextMetrics.pixelH;
            live.instance.resize(nextMetrics.cssW, nextMetrics.cssH, nextMetrics.dpr);
            live.instance.render(live.lastProgress);
          } catch (err) {
            const cb = live.onFailOpen;
            this.unmountBinding(binding.id);
            cb?.(binding.id, err);
          }
        });
        ro.observe(targetEl);
        entry.resizeObserver = ro;
      }

      this.entries.set(binding.id, entry);

      if (typeof opts.initialProgress === "number" && Number.isFinite(opts.initialProgress)) {
        this.renderBinding(binding.id, opts.initialProgress);
      }

      return true;
    } catch (err) {
      try {
        canvas.remove();
      } catch {
        // ignore DOM cleanup error
      }
      this.releasePositioningContext(targetEl);
      opts.onFailOpen?.(binding.id, err);
      return false;
    }
  }

  renderBinding(bindingId: string, progress: number): void {
    if (this.destroyed) return;
    const entry = this.entries.get(bindingId);
    if (!entry) return;

    const p =
      typeof progress === "number" && Number.isFinite(progress)
        ? Math.max(0, Math.min(1, progress))
        : 1;
    entry.lastProgress = p;

    try {
      if (!entry.keepVisibleAtEnd && p >= 0.998) {
        if (entry.canvas.style.visibility !== "hidden") {
          entry.instance.render(1);
          entry.canvas.style.visibility = "hidden";
        }
        return;
      }
      if (entry.canvas.style.visibility === "hidden") {
        entry.canvas.style.visibility = "visible";
      }
      entry.instance.render(p);
    } catch (err) {
      const cb = entry.onFailOpen;
      this.unmountBinding(bindingId);
      cb?.(bindingId, err);
    }
  }

  completeBinding(bindingId: string): void {
    // Fully tear down & remove canvas from DOM so finished sections retain zero overlay/GPU overhead
    this.unmountBinding(bindingId);
  }

  unmountBinding(bindingId: string): void {
    const entry = this.entries.get(bindingId);
    if (!entry) return;
    this.entries.delete(bindingId);

    try {
      entry.resizeObserver?.disconnect();
    } catch {
      // ignore ResizeObserver disconnect error
    }
    try {
      entry.instance.destroy();
    } catch {
      // ignore instance cleanup error
    }
    try {
      // Explicit zeroing reclaims GPU backing stores promptly on iOS Safari / WebKit
      entry.canvas.width = 0;
      entry.canvas.height = 0;
      entry.canvas.remove();
    } catch {
      // ignore DOM removal error
    }
    this.releasePositioningContext(entry.targetEl);
  }

  hasBinding(bindingId: string): boolean {
    return this.entries.has(bindingId);
  }

  destroy(): void {
    this.destroyed = true;
    const ids = Array.from(this.entries.keys());
    for (const id of ids) {
      this.unmountBinding(id);
    }
    for (const [el, saved] of this.savedPositions.entries()) {
      el.style.position = saved.inlinePosition;
    }
    this.savedPositions.clear();
  }
}

interface CachedThumbnailState {
  key: string;
  cssW: number;
  cssH: number;
  dpr: number;
  instance: ProceduralEffectInstance;
}

const THUMBNAIL_CACHE = new WeakMap<HTMLCanvasElement, CachedThumbnailState>();

/**
 * Renders a deterministic procedural VFX preview frame onto a Motion Library
 * thumbnail `<canvas>` on hover/focus without requiring GIFs or video assets.
 * Reuses precomputed meshes/noise fields per canvas across animation frames.
 */
export function renderProceduralThumbnail(
  canvas: HTMLCanvasElement,
  effectId: string,
  progress: number,
  seed = 42,
  params: ProceduralParamMap = {}
): boolean {
  const factory = getProceduralPrimitiveFactory(effectId);
  if (!factory) return false;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  const rect = canvas.getBoundingClientRect();
  const cssW = Math.max(48, Math.round(rect.width || canvas.clientWidth || 160));
  const cssH = Math.max(36, Math.round(rect.height || canvas.clientHeight || 96));
  const nativeDpr =
    typeof window !== "undefined" && typeof window.devicePixelRatio === "number"
      ? window.devicePixelRatio
      : 1;
  const dpr = Math.min(2, Math.max(1, nativeDpr));
  const pixelW = Math.max(1, Math.round(cssW * dpr));
  const pixelH = Math.max(1, Math.round(cssH * dpr));

  const paramsKey = JSON.stringify(params);
  const cacheKey = `${effectId}|${seed}|${cssW}x${cssH}|${dpr}|${paramsKey}`;

  let cached = THUMBNAIL_CACHE.get(canvas);
  if (!cached || cached.key !== cacheKey) {
    try {
      cached?.instance.destroy();
    } catch {
      // ignore prior cache cleanup error
    }
    canvas.width = pixelW;
    canvas.height = pixelH;
    try {
      const instance = factory.createInstance({
        ctx,
        width: cssW,
        height: cssH,
        dpr,
        device: "mobile",
        seed,
        params,
        reducedMotion: false,
      });
      cached = { key: cacheKey, cssW, cssH, dpr, instance };
      THUMBNAIL_CACHE.set(canvas, cached);
    } catch {
      return false;
    }
  } else if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
    cached.instance.resize(cssW, cssH, dpr);
  }

  try {
    const p =
      typeof progress === "number" && Number.isFinite(progress)
        ? Math.max(0, Math.min(1, progress))
        : 0;
    cached.instance.render(p);
    return true;
  } catch {
    return false;
  }
}

/**
 * Releases any cached procedural thumbnail resources associated with `canvas`.
 */
export function disposeProceduralThumbnail(canvas: HTMLCanvasElement): void {
  const cached = THUMBNAIL_CACHE.get(canvas);
  if (!cached) return;
  try {
    cached.instance.destroy();
  } catch {
    // ignore cleanup error
  }
  THUMBNAIL_CACHE.delete(canvas);
}
