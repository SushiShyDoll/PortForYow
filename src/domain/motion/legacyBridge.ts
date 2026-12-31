import {
  MAX_DELAY_MS,
  MAX_DURATION_MS,
  MIN_DURATION_MS,
  MOTION_SCHEMA_VERSION,
  type MotionBinding,
  type MotionDocumentSlice,
} from "@/domain/motion/types";
import { isValidMotionEasing, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import { createMotionBindingFromPreset } from "@/engines/motion/registry/presets";
import type { ElementOverride, ResponsiveElementOverrides } from "@/types/editor";

/**
 * Maps BOTH the 8 legacy StudioLeftDrawer/overrideEngine IDs AND the 16 legacy
 * portfolio-runtime.css `[data-el-anim]` IDs to canonical Phase 5 preset IDs.
 */
export const LEGACY_ANIM_ID_MAP: Record<string, string> = {
  "fade-in": "fade-in",
  "slide-up": "editorial-rise",
  rise: "editorial-rise",
  "drop-in": "editorial-rise",
  "slide-left": "slide-left",
  pan: "slide-left",
  "slide-right": "slide-right",
  "zoom-in": "zoom-blur-reveal",
  "blur-reveal": "zoom-blur-reveal",
  "pop-bounce": "impact-pop",
  pop: "impact-pop",
  "flip-in": "impact-pop",
  tumble: "impact-pop",
  "float-gentle": "gentle-float",
  float: "gentle-float",
  "pulse-soft": "breathe-sway",
  pulse: "breathe-sway",
  breathe: "breathe-sway",
  wiggle: "breathe-sway",
  glow: "breathe-sway",
  "spin-slow": "breathe-sway",
};

export function resolveLegacyAnimPresetId(legacyName: string | undefined): string | null {
  if (!legacyName) return null;
  const clean = legacyName.trim().toLowerCase();
  if (!clean || clean === "none") return null;
  return LEGACY_ANIM_ID_MAP[clean] ?? "fade-in";
}

function clampDurationMs(seconds: number | undefined, fallbackMs: number): number {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return fallbackMs;
  }
  return Math.max(MIN_DURATION_MS, Math.min(MAX_DURATION_MS, Math.round(seconds * 1000)));
}

function clampDelayMs(seconds: number | undefined, fallbackMs: number): number {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return fallbackMs;
  }
  return Math.max(0, Math.min(MAX_DELAY_MS, Math.round(seconds * 1000)));
}

/**
 * Pure, idempotent legacy `ElementOverride.anim` bridge (Amendment 4).
 *
 * - Converts legacy `ov.anim` entries into canonical `MotionBinding`s at read/render/export time
 *   WITHOUT mutating or discarding legacy override fields.
 * - Strictly idempotent: if `explicitSlice` already contains ANY binding targeting `elId`
 *   (or a binding with deterministic id `legacy_anim__${elId}`), the legacy `ov.anim` entry
 *   is NOT duplicated.
 */
export function mergeLegacyAnimationsWithMotionSlice(
  explicitSlice: MotionDocumentSlice | undefined,
  elementOverrides: ResponsiveElementOverrides | undefined,
  device: "desktop" | "mobile" = "desktop"
): MotionBinding[] {
  const { slice } = sanitizeMotionDocumentSlice(explicitSlice);
  const result: MotionBinding[] = [...slice.bindings];

  const coveredTargetIds = new Set<string>(result.map((b) => b.targetId));
  const seenBindingIds = new Set<string>(result.map((b) => b.id));

  const activeMap: Record<string, ElementOverride> = elementOverrides?.[device] ?? {};
  const fallbackDesktop: Record<string, ElementOverride> =
    device === "mobile" ? (elementOverrides?.desktop ?? {}) : {};

  const allElIds = new Set<string>([...Object.keys(fallbackDesktop), ...Object.keys(activeMap)]);

  for (const elId of allElIds) {
    if (coveredTargetIds.has(elId)) continue;
    const ov = activeMap[elId] ?? fallbackDesktop[elId];
    const anim = ov?.anim;
    const canonicalPresetId = resolveLegacyAnimPresetId(anim?.name);
    if (!canonicalPresetId) continue;

    const deterministicId = `legacy_anim__${elId.replace(/[^a-zA-Z0-9_.:-]/g, "_")}`.slice(0, 150);
    if (seenBindingIds.has(deterministicId)) continue;

    const binding = createMotionBindingFromPreset(canonicalPresetId, elId, {
      id: deterministicId,
      targetType: "component",
    });
    if (!binding) continue;

    binding.schemaVersion = MOTION_SCHEMA_VERSION;
    binding.timing = {
      ...binding.timing,
      durationMs: clampDurationMs(anim?.duration, binding.timing.durationMs),
      delayMs: clampDelayMs(anim?.delay, binding.timing.delayMs),
      easing:
        anim?.easing && isValidMotionEasing(anim.easing)
          ? anim.easing.trim()
          : binding.timing.easing,
    };

    seenBindingIds.add(binding.id);
    coveredTargetIds.add(elId);
    result.push(binding);
  }

  return result;
}
