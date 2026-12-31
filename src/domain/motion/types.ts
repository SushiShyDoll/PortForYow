export const MOTION_SCHEMA_VERSION = 1 as const;

export const MAX_MOTION_BINDINGS = 64;
export const MAX_TRACKS_PER_BINDING = 12;
export const MAX_KEYFRAMES_PER_TRACK = 24;
export const MIN_DURATION_MS = 100;
export const MAX_DURATION_MS = 15_000;
export const MAX_DELAY_MS = 15_000;
export const MAX_FINITE_ITERATIONS = 50;

export type SectionMotionCategory = "reveal" | "transition" | "ambient";

export type SectionTransitionDirection =
  | "up"
  | "down"
  | "left"
  | "right"
  | "diagonal"
  | "radial";

export type EffectPrimitiveId =
  | "clip-mask"
  | "optical-compositor"
  | "retro-signal"
  | "noise-erosion"
  | "fracture-mesh"
  | "particle-ribbon"
  | "surface-fold";

export interface SectionTransitionConfig {
  /** Coordinates this section with its immediately preceding or following sibling section */
  adjacentTarget: "previous" | "next";
  direction: SectionTransitionDirection;
  /** Whether scroll reversal scrubs the transition cleanly backward */
  reversible: boolean;
  /** Uses native scroll-progress geometry without scroll-jacking */
  scrollDriven: boolean;
  mobileFallback: "fade" | "slide" | "instant";
}

export const APPROVED_PROCEDURAL_EFFECT_IDS = [
  // Existing Phase 5.1 allowlisted IDs
  "proc.glass-shatter",
  "proc.paper-burn",
  "proc.ink-spread",
  "proc.curtain-wipe",
  "proc.ambient-particles",
  // Expanded 30-effect section catalog allowlisted IDs (strictly gated until Checkpoint 5.4+)
  "proc.manga-panel-wipe",
  "proc.sword-slash",
  "proc.speed-line-transition",
  "proc.comic-page-turn",
  "proc.halftone-dissolve",
  "proc.circular-iris",
  "proc.cinematic-crossfade",
  "proc.soft-focus-transition",
  "proc.golden-light-sweep",
  "proc.smoke-dissolve",
  "proc.camera-shutter",
  "proc.particle-disintegration",
  "proc.paper-tear",
  "proc.poster-peel",
  "proc.magazine-page-flip",
  "proc.mosaic-tile-reveal",
  "proc.typography-mask",
  "proc.crt-transition",
  "proc.pixel-dissolve",
  "proc.digital-glitch-section",
  "proc.scanline-sweep",
  "proc.vhs-distortion",
  "proc.watercolor-bloom",
  "proc.brush-stroke-reveal",
  "proc.liquid-morph",
  "proc.petal-dispersion",
] as const;

export type ApprovedProceduralEffectId = (typeof APPROVED_PROCEDURAL_EFFECT_IDS)[number];

export const NAMED_EASINGS: Record<string, string> = {
  linear: "linear",
  ease: "ease",
  "ease-in": "ease-in",
  "ease-out": "ease-out",
  "ease-in-out": "ease-in-out",
  "silk-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "spring-soft": "cubic-bezier(0.34, 1.4, 0.64, 1)",
  snappy: "cubic-bezier(0.16, 1, 0.3, 1)",
  "step-retro": "steps(4, end)",
};

export type MotionTargetType = "component" | "section" | "motion-asset";

export type MotionDesignCollection =
  | "anime-manga"
  | "elegant-luxury"
  | "cinematic-vfx"
  | "experimental-editorial"
  | "retro-y2k"
  | "organic-artistic";

export type MotionTriggerType =
  | "onLoad"
  | "onEnterViewport"
  | "onLeaveViewport"
  | "scrollProgress"
  | "onHover"
  | "onClick"
  | "onFocus"
  | "loop"
  | "afterMotion"
  | "manual";

export type AnimatableProperty =
  | "x"
  | "y"
  | "scaleX"
  | "scaleY"
  | "rotate"
  | "opacity"
  | "blur"
  | "radius"
  | "clipInsetTop"
  | "clipInsetRight"
  | "clipInsetBottom"
  | "clipInsetLeft"
  | "color"
  | "bgColor"
  | "effectProgress";

export type MotionPropertyUnit = "px" | "%" | "deg" | "x" | "color" | "unitless";

export interface MotionKeyframe {
  id: string;
  /** Normalized progress 0..1 */
  offset: number;
  value: number | string;
  /** Per-segment easing from this keyframe to the next */
  easing?: string;
}

export interface MotionTrack {
  id: string;
  property: AnimatableProperty;
  unit: MotionPropertyUnit;
  keyframes: MotionKeyframe[];
  enabled?: boolean;
}

export interface MotionTriggerConfig {
  type: MotionTriggerType;
  threshold?: number;
  once?: boolean;
  scrollRange?: [number, number];
  afterMotionId?: string;
  touchFallback?: "tap-toggle" | "onEnterViewport" | "none";
}

export interface MotionTimingConfig {
  durationMs: number;
  delayMs: number;
  easing: string;
  direction: "normal" | "reverse" | "alternate" | "alternate-reverse";
  iterations: number | "infinite";
  fillMode: "none" | "forwards" | "backwards" | "both";
  transformOrigin?: string;
}

export interface MotionMobileOverride {
  enabled?: boolean;
  timing?: Partial<MotionTimingConfig>;
  intensityScale?: number;
  effectParams?: Record<string, number | string | boolean>;
}

export interface MotionBinding {
  id: string;
  schemaVersion: 1;
  targetType: MotionTargetType;
  targetId: string;
  kind: "preset" | "keyframes" | "procedural";
  presetId?: string;
  presetVersion?: number;
  label?: string;
  enabled: boolean;
  priority: number;
  trigger: MotionTriggerConfig;
  timing: MotionTimingConfig;
  tracks: MotionTrack[];
  effectId?: ApprovedProceduralEffectId;
  effectSeed?: number;
  effectParams?: Record<string, number | string | boolean>;
  sectionCategory?: SectionMotionCategory;
  transitionConfig?: SectionTransitionConfig;
  reducedMotion: "instant" | "fade" | "disable";
  responsive?: {
    mobile?: MotionMobileOverride;
  };
}

export interface MotionDocumentSlice {
  version: 1;
  bindings: MotionBinding[];
}

export interface EffectParamSchema {
  key: string;
  label: string;
  type: "number" | "select" | "color" | "boolean";
  defaultValue: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: Array<{ value: string; label: string }>;
  mobileMax?: number;
  description?: string;
}

export interface MotionPresetDefinition {
  id: string;
  version: number;
  name: string;
  description: string;
  targetType: MotionTargetType;
  sectionCategory?: SectionMotionCategory;
  primitive?: EffectPrimitiveId;
  implemented?: boolean;
  plannedCheckpoint?: "5.2" | "5.3" | "5.4" | "5.5";
  compatibleComponentKinds?: string[];
  collections: MotionDesignCollection[];
  kind: "preset" | "procedural";
  defaultTrigger: MotionTriggerConfig;
  defaultTiming: MotionTimingConfig;
  defaultTracks: MotionTrack[];
  effectId?: ApprovedProceduralEffectId;
  paramSchemas?: EffectParamSchema[];
  defaultTransitionConfig?: SectionTransitionConfig;
  reducedMotion: "instant" | "fade" | "disable";
  tags: string[];
}

export type MotionValidationIssueCode =
  | "self-dependency"
  | "circular-dependency"
  | "infinite-dependency"
  | "dangling-dependency"
  | "disabled-dependency"
  | "schema-clamped"
  | "binding-dropped";

export interface MotionValidationIssue {
  code: MotionValidationIssueCode;
  bindingId: string;
  message: string;
  relatedBindingId?: string;
}

export interface MotionGraphResolution {
  orderedBindings: MotionBinding[];
  /** Effective trigger after breaking cycles, self-refs, infinite waits, or dangling deps */
  effectiveTriggerById: Record<string, MotionTriggerConfig>;
  dependentsById: Record<string, string[]>;
  issues: MotionValidationIssue[];
}

export interface ChannelSample {
  bindingId: string;
  triggerType: MotionTriggerType;
  priority: number;
  orderIndex: number;
  values: Partial<Record<AnimatableProperty, number | string>>;
  transformOrigin?: string;
}

export interface ComposedChannelOutput {
  translate?: string;
  scale?: string;
  rotate?: string;
  opacity?: string;
  filter?: string;
  borderRadius?: string;
  clipPath?: string;
  color?: string;
  backgroundColor?: string;
  transformOrigin?: string;
  /** Which binding won each active channel (for deterministic conflict inspection & tests) */
  winners: Partial<Record<AnimatableProperty, string>>;
  /** Properties contested by >= 2 concurrent samples */
  conflicts: AnimatableProperty[];
}
