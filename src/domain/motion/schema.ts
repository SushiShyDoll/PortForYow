import { z } from "zod";
import { sanitizeCssColor } from "@/domain/security/sanitizers";
import {
  APPROVED_PROCEDURAL_EFFECT_IDS,
  MAX_DELAY_MS,
  MAX_DURATION_MS,
  MAX_FINITE_ITERATIONS,
  MAX_KEYFRAMES_PER_TRACK,
  MAX_MOTION_BINDINGS,
  MAX_TRACKS_PER_BINDING,
  MIN_DURATION_MS,
  MOTION_SCHEMA_VERSION,
  NAMED_EASINGS,
  type AnimatableProperty,
  type MotionBinding,
  type MotionDocumentSlice,
  type MotionValidationIssue,
} from "./types";

const SAFE_ID_RE = /^[a-zA-Z0-9_.:-]{1,160}$/;
const SAFE_SHORT_TEXT_RE = /^[^<>`{}\r\n\0;]{0,120}$/;
const CUBIC_BEZIER_RE =
  /^cubic-bezier\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)$/;
const STEPS_RE = /^steps\(\s*([1-9]\d?)\s*(?:,\s*(start|end|jump-start|jump-end))?\s*\)$/;
const SAFE_TRANSFORM_ORIGIN_TOKEN_RE =
  /^(center|top|bottom|left|right|-?\d+(?:\.\d+)?(?:%|px))(?:\s+(center|top|bottom|left|right|-?\d+(?:\.\d+)?(?:%|px)))?$/;

export const NUMERIC_PROPERTY_BOUNDS: Record<
  Exclude<AnimatableProperty, "color" | "bgColor">,
  { min: number; max: number; unit: "px" | "%" | "deg" | "x" | "unitless" }
> = {
  x: { min: -2400, max: 2400, unit: "px" },
  y: { min: -2400, max: 2400, unit: "px" },
  scaleX: { min: 0.05, max: 5, unit: "x" },
  scaleY: { min: 0.05, max: 5, unit: "x" },
  rotate: { min: -3600, max: 3600, unit: "deg" },
  opacity: { min: 0, max: 100, unit: "%" },
  blur: { min: 0, max: 40, unit: "px" },
  radius: { min: 0, max: 999, unit: "px" },
  clipInsetTop: { min: 0, max: 100, unit: "%" },
  clipInsetRight: { min: 0, max: 100, unit: "%" },
  clipInsetBottom: { min: 0, max: 100, unit: "%" },
  clipInsetLeft: { min: 0, max: 100, unit: "%" },
  effectProgress: { min: 0, max: 1, unit: "unitless" },
};

export function isValidMotionEasing(raw: string): boolean {
  const trimmed = String(raw || "").trim();
  if (!trimmed || trimmed.length > 80) return false;
  if (Object.prototype.hasOwnProperty.call(NAMED_EASINGS, trimmed)) return true;
  const cb = trimmed.match(CUBIC_BEZIER_RE);
  if (cb) {
    const x1 = Number(cb[1]);
    const y1 = Number(cb[2]);
    const x2 = Number(cb[3]);
    const y2 = Number(cb[4]);
    return (
      Number.isFinite(x1) &&
      Number.isFinite(y1) &&
      Number.isFinite(x2) &&
      Number.isFinite(y2) &&
      x1 >= 0 &&
      x1 <= 1 &&
      x2 >= 0 &&
      x2 <= 1 &&
      y1 >= -2 &&
      y1 <= 3 &&
      y2 >= -2 &&
      y2 <= 3
    );
  }
  const st = trimmed.match(STEPS_RE);
  if (st) {
    const count = Number(st[1]);
    return Number.isInteger(count) && count >= 1 && count <= 32;
  }
  return false;
}

export function resolveCssEasing(raw: string | undefined): string {
  const trimmed = String(raw || "").trim();
  if (Object.prototype.hasOwnProperty.call(NAMED_EASINGS, trimmed)) {
    return NAMED_EASINGS[trimmed];
  }
  if (isValidMotionEasing(trimmed)) return trimmed;
  return NAMED_EASINGS["silk-out"];
}

export function isValidTransformOrigin(raw: string): boolean {
  const trimmed = String(raw || "").trim();
  if (!trimmed || trimmed.length > 48) return false;
  return SAFE_TRANSFORM_ORIGIN_TOKEN_RE.test(trimmed);
}

export const AnimatablePropertySchema = z.enum([
  "x",
  "y",
  "scaleX",
  "scaleY",
  "rotate",
  "opacity",
  "blur",
  "radius",
  "clipInsetTop",
  "clipInsetRight",
  "clipInsetBottom",
  "clipInsetLeft",
  "color",
  "bgColor",
  "effectProgress",
]);

export const MotionEasingSchema = z
  .string()
  .min(1)
  .max(80)
  .refine(isValidMotionEasing, "Unsupported or unsafe easing expression");

export const MotionKeyframeSchema = z.object({
  id: z.string().regex(SAFE_ID_RE),
  offset: z.number().finite().min(0).max(1),
  value: z.union([z.number().finite(), z.string().max(64)]),
  easing: MotionEasingSchema.optional(),
});

export const MotionTrackSchema = z
  .object({
    id: z.string().regex(SAFE_ID_RE),
    property: AnimatablePropertySchema,
    unit: z.enum(["px", "%", "deg", "x", "color", "unitless"]),
    keyframes: z.array(MotionKeyframeSchema).min(2).max(MAX_KEYFRAMES_PER_TRACK),
    enabled: z.boolean().optional(),
  })
  .superRefine((track, ctx) => {
    const isColor = track.property === "color" || track.property === "bgColor";
    for (let i = 0; i < track.keyframes.length; i += 1) {
      const kf = track.keyframes[i];
      if (isColor) {
        if (typeof kf.value !== "string" || !sanitizeCssColor(kf.value)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Keyframe ${kf.id} has invalid CSS color value for ${track.property}`,
            path: ["keyframes", i, "value"],
          });
        }
      } else {
        const bounds = NUMERIC_PROPERTY_BOUNDS[track.property as Exclude<AnimatableProperty, "color" | "bgColor">];
        if (
          typeof kf.value !== "number" ||
          !Number.isFinite(kf.value) ||
          kf.value < bounds.min ||
          kf.value > bounds.max
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Keyframe ${kf.id} value for ${track.property} must be in [${bounds.min}, ${bounds.max}]`,
            path: ["keyframes", i, "value"],
          });
        }
      }
    }
  });

export const MotionTriggerConfigSchema = z
  .object({
    type: z.enum([
      "onLoad",
      "onEnterViewport",
      "onLeaveViewport",
      "scrollProgress",
      "onHover",
      "onClick",
      "onFocus",
      "loop",
      "afterMotion",
      "manual",
    ]),
    threshold: z.number().finite().min(0.05).max(0.95).optional(),
    once: z.boolean().optional(),
    scrollRange: z
      .tuple([z.number().finite().min(0).max(1), z.number().finite().min(0).max(1)])
      .refine(([a, b]) => b > a, "scrollRange end must exceed start")
      .optional(),
    afterMotionId: z.string().regex(SAFE_ID_RE).optional(),
    touchFallback: z.enum(["tap-toggle", "onEnterViewport", "none"]).optional(),
  })
  .strict();

export const MotionTimingConfigSchema = z
  .object({
    durationMs: z.number().finite().min(MIN_DURATION_MS).max(MAX_DURATION_MS),
    delayMs: z.number().finite().min(0).max(MAX_DELAY_MS),
    easing: MotionEasingSchema,
    direction: z.enum(["normal", "reverse", "alternate", "alternate-reverse"]),
    iterations: z.union([
      z.number().int().min(1).max(MAX_FINITE_ITERATIONS),
      z.literal("infinite"),
    ]),
    fillMode: z.enum(["none", "forwards", "backwards", "both"]),
    transformOrigin: z
      .string()
      .max(48)
      .refine(isValidTransformOrigin, "Unsafe or invalid transform-origin")
      .optional(),
  })
  .strict();

const EffectParamValueSchema = z.union([
  z.number().finite().min(-10_000).max(10_000),
  z.boolean(),
  z.string().regex(SAFE_SHORT_TEXT_RE),
]);

const FORBIDDEN_PARAM_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const EffectParamsRecordSchema = z
  .record(
    z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,48}$/)
      .refine((k) => !FORBIDDEN_PARAM_KEYS.has(k), "Forbidden effect parameter key"),
    EffectParamValueSchema
  )
  .refine((r) => Object.keys(r).length <= 24, "Too many effect parameters");

export const MotionMobileOverrideSchema = z
  .object({
    enabled: z.boolean().optional(),
    timing: MotionTimingConfigSchema.partial().optional(),
    intensityScale: z.number().finite().min(0).max(2).optional(),
    effectParams: EffectParamsRecordSchema.optional(),
  })
  .strict();

export const SectionTransitionConfigSchema = z
  .object({
    adjacentTarget: z.enum(["previous", "next"]),
    direction: z.enum(["up", "down", "left", "right", "diagonal", "radial"]),
    reversible: z.boolean(),
    scrollDriven: z.boolean(),
    mobileFallback: z.enum(["fade", "slide", "instant"]),
  })
  .strict();

export const MotionBindingSchema: z.ZodType<MotionBinding> = z
  .object({
    id: z.string().regex(SAFE_ID_RE),
    schemaVersion: z.literal(MOTION_SCHEMA_VERSION),
    targetType: z.enum(["component", "section", "motion-asset"]),
    targetId: z.string().regex(SAFE_ID_RE),
    kind: z.enum(["preset", "keyframes", "procedural"]),
    presetId: z.string().regex(SAFE_ID_RE).optional(),
    presetVersion: z.number().int().min(1).max(1000).optional(),
    label: z.string().regex(SAFE_SHORT_TEXT_RE).optional(),
    enabled: z.boolean(),
    priority: z.number().int().min(-100).max(100),
    trigger: MotionTriggerConfigSchema,
    timing: MotionTimingConfigSchema,
    tracks: z.array(MotionTrackSchema).max(MAX_TRACKS_PER_BINDING),
    effectId: z.enum(APPROVED_PROCEDURAL_EFFECT_IDS).optional(),
    effectSeed: z.number().int().min(0).max(2_147_483_647).optional(),
    effectParams: EffectParamsRecordSchema.optional(),
    sectionCategory: z.enum(["reveal", "transition", "ambient"]).optional(),
    transitionConfig: SectionTransitionConfigSchema.optional(),
    reducedMotion: z.enum(["instant", "fade", "disable"]),
    responsive: z
      .object({
        mobile: MotionMobileOverrideSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((binding, ctx) => {
    if (binding.kind === "procedural" && !binding.effectId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Procedural motion bindings require an approved effectId",
        path: ["effectId"],
      });
    }
    if (binding.kind !== "procedural" && binding.tracks.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Non-procedural motion bindings require at least one track",
        path: ["tracks"],
      });
    }
  });

export const MotionDocumentSliceSchema: z.ZodType<MotionDocumentSlice> = z
  .object({
    version: z.literal(MOTION_SCHEMA_VERSION),
    bindings: z.array(MotionBindingSchema).max(MAX_MOTION_BINDINGS),
  })
  .strict();

export function createEmptyMotionSlice(): MotionDocumentSlice {
  return { version: MOTION_SCHEMA_VERSION, bindings: [] };
}

/**
 * Safely validates and normalizes a raw MotionDocumentSlice from storage, imports,
 * or untrusted input without throwing — invalid bindings are dropped and reported.
 */
export function sanitizeMotionDocumentSlice(raw: unknown): {
  slice: MotionDocumentSlice;
  issues: MotionValidationIssue[];
} {
  const issues: MotionValidationIssue[] = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { slice: createEmptyMotionSlice(), issues };
  }

  const obj = raw as { version?: unknown; bindings?: unknown };
  if (!Array.isArray(obj.bindings)) {
    return { slice: createEmptyMotionSlice(), issues };
  }

  const validBindings: MotionBinding[] = [];
  const seenIds = new Set<string>();
  const capped = obj.bindings.slice(0, MAX_MOTION_BINDINGS);
  if (obj.bindings.length > MAX_MOTION_BINDINGS) {
    issues.push({
      code: "schema-clamped",
      bindingId: "__document__",
      message: `Motion binding count exceeded maximum (${MAX_MOTION_BINDINGS}); extra bindings were truncated.`,
    });
  }

  for (let i = 0; i < capped.length; i += 1) {
    const candidate = capped[i];
    const parsed = MotionBindingSchema.safeParse(candidate);
    if (!parsed.success) {
      const id =
        candidate && typeof candidate === "object" && "id" in candidate
          ? String((candidate as { id?: unknown }).id || `idx_${i}`)
          : `idx_${i}`;
      issues.push({
        code: "binding-dropped",
        bindingId: id,
        message: parsed.error.issues[0]?.message || "Invalid motion binding dropped",
      });
      continue;
    }
    if (seenIds.has(parsed.data.id)) {
      issues.push({
        code: "binding-dropped",
        bindingId: parsed.data.id,
        message: `Duplicate motion binding id "${parsed.data.id}" dropped`,
      });
      continue;
    }
    seenIds.add(parsed.data.id);
    // Normalize keyframe ordering by ascending offset
    const normalizedTracks = parsed.data.tracks.map((t) => ({
      ...t,
      keyframes: [...t.keyframes].sort((a, b) => a.offset - b.offset),
    }));
    validBindings.push({
      ...parsed.data,
      tracks: normalizedTracks,
    });
  }

  return {
    slice: {
      version: MOTION_SCHEMA_VERSION,
      bindings: validBindings,
    },
    issues,
  };
}
