import {
  MOTION_SCHEMA_VERSION,
  type EffectParamSchema,
  type MotionBinding,
  type MotionDesignCollection,
  type MotionPresetDefinition,
  type MotionTargetType,
  type MotionTrack,
} from "@/domain/motion/types";

export interface MotionCollectionMeta {
  id: MotionDesignCollection;
  name: string;
  tagline: string;
}

export const MOTION_COLLECTIONS: readonly MotionCollectionMeta[] = [
  { id: "anime-manga", name: "Anime & Manga", tagline: "Cel snap, panel wipes, impact & speed" },
  { id: "elegant-luxury", name: "Elegant & Luxury", tagline: "Silk masks, editorial rise & restraint" },
  { id: "cinematic-vfx", name: "Cinematic & VFX", tagline: "Glass shatter, paper burn & atmosphere" },
  { id: "experimental-editorial", name: "Experimental & Editorial", tagline: "Kinetic type, collage & bold geometry" },
  { id: "retro-y2k", name: "Retro & Y2K", tagline: "Glitch slices, stepped pop & chrome shimmer" },
  { id: "organic-artistic", name: "Organic & Artistic", tagline: "Ink spread, watercolor & botanical sway" },
] as const;

function track(
  id: string,
  property: MotionTrack["property"],
  unit: MotionTrack["unit"],
  kfs: Array<[number, number | string, string?]>
): MotionTrack {
  return {
    id,
    property,
    unit,
    enabled: true,
    keyframes: kfs.map(([offset, value, easing], i) => ({
      id: `${id}_kf_${i}`,
      offset,
      value,
      ...(easing ? { easing } : {}),
    })),
  };
}

export const GLASS_SHATTER_PARAMS: EffectParamSchema[] = [
  { key: "shardCount", label: "Shard Count", type: "number", defaultValue: 28, min: 8, max: 48, step: 2, mobileMax: 24 },
  {
    key: "origin",
    label: "Break Origin",
    type: "select",
    defaultValue: "center",
    options: [
      { value: "center", label: "Center" },
      { value: "top-left", label: "Top Left" },
      { value: "top-right", label: "Top Right" },
      { value: "bottom-center", label: "Bottom Center" },
    ],
  },
  { key: "intensity", label: "Burst Intensity", type: "number", defaultValue: 1, min: 0.3, max: 2, step: 0.1 },
  { key: "gravity", label: "Gravity", type: "number", defaultValue: 1.1, min: 0, max: 2.5, step: 0.1 },
  { key: "fragmentRotation", label: "Fragment Spin", type: "number", defaultValue: 1, min: 0, max: 2, step: 0.1 },
  { key: "opacity", label: "Glass Opacity", type: "number", defaultValue: 92, min: 30, max: 100, step: 5, unit: "%" },
];

export const PAPER_BURN_PARAMS: EffectParamSchema[] = [
  {
    key: "burnDirection",
    label: "Burn Direction",
    type: "select",
    defaultValue: "bottom-to-top",
    options: [
      { value: "bottom-to-top", label: "Bottom to Top" },
      { value: "top-to-bottom", label: "Top to Bottom" },
      { value: "left-to-right", label: "Left to Right" },
      { value: "radial-out", label: "Radial Outward" },
    ],
  },
  { key: "edgeColor", label: "Ember Color", type: "color", defaultValue: "#FF6A1A" },
  { key: "emberIntensity", label: "Ember Intensity", type: "number", defaultValue: 1, min: 0, max: 2, step: 0.1 },
  { key: "irregularity", label: "Burn Irregularity", type: "number", defaultValue: 0.65, min: 0.1, max: 1, step: 0.05 },
];

export const INK_SPREAD_PARAMS: EffectParamSchema[] = [
  {
    key: "origin",
    label: "Spread Origin",
    type: "select",
    defaultValue: "center",
    options: [
      { value: "center", label: "Center" },
      { value: "left", label: "Left Edge" },
      { value: "top", label: "Top Edge" },
    ],
  },
  { key: "lobeCount", label: "Organic Lobes", type: "number", defaultValue: 9, min: 4, max: 16, step: 1, mobileMax: 10 },
  { key: "bleedSoftness", label: "Edge Softness", type: "number", defaultValue: 0.5, min: 0, max: 1, step: 0.1 },
];

export const CURTAIN_WIPE_PARAMS: EffectParamSchema[] = [
  {
    key: "wipeStyle",
    label: "Curtain Style",
    type: "select",
    defaultValue: "split-horizontal",
    options: [
      { value: "split-horizontal", label: "Split Horizontal" },
      { value: "split-vertical", label: "Split Vertical" },
      { value: "diagonal-sweep", label: "Diagonal Sweep" },
    ],
  },
  { key: "overlayColor", label: "Curtain Tint", type: "color", defaultValue: "#111111" },
];

export const AMBIENT_PARTICLES_PARAMS: EffectParamSchema[] = [
  {
    key: "particleStyle",
    label: "Style",
    type: "select",
    defaultValue: "petals",
    options: [
      { value: "petals", label: "Floating Petals" },
      { value: "dust", label: "Cinema Dust" },
      { value: "embers", label: "Rising Embers" },
      { value: "speed-lines", label: "Manga Speed Lines" },
    ],
  },
  { key: "particleCount", label: "Count", type: "number", defaultValue: 28, min: 6, max: 60, step: 2, mobileMax: 20 },
  { key: "color", label: "Tint", type: "color", defaultValue: "#E8C5B0" },
  { key: "speed", label: "Speed", type: "number", defaultValue: 1, min: 0.2, max: 2.5, step: 0.1 },
  { key: "opacity", label: "Opacity", type: "number", defaultValue: 65, min: 15, max: 100, step: 5, unit: "%" },
];

export const MOTION_PRESET_REGISTRY: readonly MotionPresetDefinition[] = [
  // === COMPONENT ENTRANCE PRESETS ===
  {
    id: "fade-in",
    version: 1,
    name: "Fade In",
    description: "Clean opacity reveal without spatial shift.",
    targetType: "component",
    collections: ["elegant-luxury", "organic-artistic"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 650, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_op", "opacity", "%", [[0, 0], [1, 100]])],
    reducedMotion: "fade",
    tags: ["fade", "reveal", "subtle", "minimal"],
  },
  {
    id: "editorial-rise",
    version: 1,
    name: "Editorial Rise",
    description: "Composed upward slide with silk deceleration.",
    targetType: "component",
    collections: ["elegant-luxury", "experimental-editorial"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 750, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_y", "y", "px", [[0, 32], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["slide", "up", "rise", "editorial", "entrance"],
  },
  {
    id: "slide-left",
    version: 1,
    name: "Slide Left",
    description: "Glides cleanly into place from the right.",
    targetType: "component",
    collections: ["experimental-editorial", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 700, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_x", "x", "px", [[0, 44], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["slide", "left", "pan", "horizontal"],
  },
  {
    id: "slide-right",
    version: 1,
    name: "Slide Right",
    description: "Glides cleanly into place from the left.",
    targetType: "component",
    collections: ["experimental-editorial", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 700, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_x", "x", "px", [[0, -44], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["slide", "right", "horizontal"],
  },
  {
    id: "silk-mask-reveal",
    version: 1,
    name: "Silk Mask Reveal",
    description: "Crisp vertical clip-path unmask paired with subtle rise.",
    targetType: "component",
    collections: ["elegant-luxury", "experimental-editorial"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 850, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_clip_b", "clipInsetBottom", "%", [[0, 100], [1, 0]]),
      track("tr_y", "y", "px", [[0, 18], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [0.35, 100], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["mask", "clip", "luxury", "silk", "text"],
  },
  {
    id: "kinetic-split-reveal",
    version: 1,
    name: "Kinetic Split Reveal",
    description: "Horizontal mask sweep with crisp editorial snap.",
    targetType: "component",
    collections: ["experimental-editorial", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 720, delayMs: 0, easing: "snappy", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_clip_r", "clipInsetRight", "%", [[0, 100], [1, 0]]),
      track("tr_x", "x", "px", [[0, -24], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [0.3, 100], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["kinetic", "typography", "mask", "editorial", "wipe"],
  },
  {
    id: "zoom-blur-reveal",
    version: 1,
    name: "Zoom Blur Reveal",
    description: "Cinematic rack-focus reveal from soft blur into sharp scale.",
    targetType: "component",
    collections: ["cinematic-vfx", "elegant-luxury"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 850, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sx", "scaleX", "x", [[0, 0.92], [1, 1]]),
      track("tr_sy", "scaleY", "x", [[0, 0.92], [1, 1]]),
      track("tr_blur", "blur", "px", [[0, 12], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["zoom", "blur", "cinematic", "focus"],
  },
  {
    id: "impact-pop",
    version: 1,
    name: "Impact Pop",
    description: "Snappy cel-style overshoot bounce for badges, stickers, and CTAs.",
    targetType: "component",
    collections: ["anime-manga", "retro-y2k"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 560, delayMs: 0, easing: "spring-soft", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sx", "scaleX", "x", [[0, 0.72], [0.65, 1.07], [1, 1]]),
      track("tr_sy", "scaleY", "x", [[0, 0.72], [0.65, 1.07], [1, 1]]),
      track("tr_op", "opacity", "%", [[0, 0], [0.3, 100], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["pop", "bounce", "anime", "impact", "spring"],
  },
  {
    id: "digital-glitch-cut",
    version: 1,
    name: "Digital Glitch Cut",
    description: "Stepped horizontal jitter entry inspired by retro CRT displays.",
    targetType: "component",
    collections: ["retro-y2k", "cinematic-vfx"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 520, delayMs: 0, easing: "step-retro", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_x", "x", "px", [[0, -14], [0.25, 12], [0.5, -8], [0.75, 5], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [0.2, 85], [0.4, 40], [0.65, 100], [1, 100]]),
    ],
    reducedMotion: "instant",
    tags: ["glitch", "retro", "crt", "y2k", "stepped"],
  },
  {
    id: "watercolor-fade",
    version: 1,
    name: "Watercolor Fade",
    description: "Soft organic drift with subtle scale settle.",
    targetType: "component",
    collections: ["organic-artistic", "elegant-luxury"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 950, delayMs: 0, easing: "ease-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_y", "y", "px", [[0, 14], [1, 0]]),
      track("tr_sx", "scaleX", "x", [[0, 0.97], [1, 1]]),
      track("tr_sy", "scaleY", "x", [[0, 0.97], [1, 1]]),
      track("tr_blur", "blur", "px", [[0, 5], [1, 0]]),
      track("tr_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["watercolor", "organic", "soft", "gentle"],
  },

  // === COMPONENT CONTINUOUS / INTERACTIVE PRESETS ===
  {
    id: "gentle-float",
    version: 1,
    name: "Gentle Float",
    description: "Continuous weightless levitation ideal for characters and cards.",
    targetType: "component",
    collections: ["anime-manga", "elegant-luxury", "organic-artistic"],
    kind: "preset",
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 3200, delayMs: 0, easing: "ease-in-out", direction: "alternate", iterations: "infinite", fillMode: "none" },
    defaultTracks: [track("tr_y", "y", "px", [[0, 0], [1, -10]])],
    reducedMotion: "disable",
    tags: ["float", "loop", "ambient", "levitate"],
  },
  {
    id: "breathe-sway",
    version: 1,
    name: "Breathe & Sway",
    description: "Organic rhythmic scale and gentle rotational sway.",
    targetType: "component",
    collections: ["organic-artistic", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 3600, delayMs: 0, easing: "ease-in-out", direction: "alternate", iterations: "infinite", fillMode: "none" },
    defaultTracks: [
      track("tr_sx", "scaleX", "x", [[0, 1], [1, 1.03]]),
      track("tr_sy", "scaleY", "x", [[0, 1], [1, 1.03]]),
      track("tr_rot", "rotate", "deg", [[0, -1.5], [1, 1.5]]),
    ],
    reducedMotion: "disable",
    tags: ["breathe", "pulse", "sway", "organic", "loop"],
  },
  {
    id: "magnetic-lift-hover",
    version: 1,
    name: "Magnetic Lift",
    description: "Responsive hover elevation with subtle scale boost (tap fallback on touch).",
    targetType: "component",
    collections: ["elegant-luxury", "experimental-editorial", "retro-y2k"],
    kind: "preset",
    defaultTrigger: { type: "onHover", touchFallback: "tap-toggle" },
    defaultTiming: { durationMs: 260, delayMs: 0, easing: "snappy", direction: "normal", iterations: 1, fillMode: "forwards" },
    defaultTracks: [
      track("tr_y", "y", "px", [[0, 0], [1, -6]]),
      track("tr_sx", "scaleX", "x", [[0, 1], [1, 1.03]]),
      track("tr_sy", "scaleY", "x", [[0, 1], [1, 1.03]]),
    ],
    reducedMotion: "instant",
    tags: ["hover", "lift", "interactive", "button", "card"],
  },

  // === SECTION MOTION PRESETS (Implemented in Checkpoint 5.2, non-destructive wrapper transitions) ===
  {
    id: "section-editorial-reveal",
    version: 1,
    name: "Section Rise",
    description: "Graceful vertical section reveal with subtle editorial easing.",
    targetType: "section",
    collections: ["experimental-editorial", "elegant-luxury"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 850, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sec_y", "y", "px", [[0, 36], [1, 0]]),
      track("tr_sec_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["section", "rise", "reveal", "editorial", "scroll"],
  },
  {
    id: "section-silk-curtain",
    version: 1,
    name: "Silk Curtain",
    description: "Unmasks the entire section from top to bottom like an atelier folio.",
    targetType: "section",
    collections: ["elegant-luxury", "cinematic-vfx"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 950, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sec_cb", "clipInsetBottom", "%", [[0, 100], [1, 0]]),
      track("tr_sec_op", "opacity", "%", [[0, 0], [0.25, 100], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["section", "curtain", "mask", "wipe", "luxury"],
  },
  {
    id: "section-depth-settle",
    version: 1,
    name: "Depth Settle",
    description: "Soft rack-focus zoom settle across the whole section frame.",
    targetType: "section",
    collections: ["cinematic-vfx", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 900, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sec_sx", "scaleX", "x", [[0, 0.96], [1, 1]]),
      track("tr_sec_sy", "scaleY", "x", [[0, 0.96], [1, 1]]),
      track("tr_sec_blur", "blur", "px", [[0, 8], [1, 0]]),
      track("tr_sec_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["section", "zoom", "depth", "cinematic", "focus"],
  },
  {
    id: "section-horizon-glide",
    version: 1,
    name: "Horizon Glide",
    description: "Horizontal sweep entrance suited to editorial spreads and galleries.",
    targetType: "section",
    collections: ["organic-artistic", "retro-y2k"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 780, delayMs: 0, easing: "snappy", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [
      track("tr_sec_x", "x", "px", [[0, 40], [1, 0]]),
      track("tr_sec_op", "opacity", "%", [[0, 0], [1, 100]]),
    ],
    reducedMotion: "fade",
    tags: ["section", "glide", "horizontal", "gallery"],
  },

  // === SECTION PROCEDURAL VFX PRESET DEFINITIONS (Implemented visually in Checkpoint 5.4) ===
  {
    id: "section-glass-shatter",
    version: 1,
    name: "Glass Shatter Reveal",
    description: "Non-destructive frosted glass overlay fractures into physics shards revealing the section.",
    targetType: "section",
    collections: ["cinematic-vfx", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.glass-shatter",
    paramSchemas: GLASS_SHATTER_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1200, delayMs: 0, easing: "snappy", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["glass", "shatter", "fracture", "vfx", "section", "reveal"],
  },
  {
    id: "section-paper-burn",
    version: 1,
    name: "Paper Burn Reveal",
    description: "Deterministic organic burn front with glowing ember edge unveiling underlying content.",
    targetType: "section",
    collections: ["cinematic-vfx", "organic-artistic"],
    kind: "procedural",
    effectId: "proc.paper-burn",
    paramSchemas: PAPER_BURN_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1500, delayMs: 0, easing: "ease-in-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["paper", "burn", "fire", "ember", "vfx", "section"],
  },
  {
    id: "section-ink-spread",
    version: 1,
    name: "Ink Spread Reveal",
    description: "Organic ink bloom mask unveils the section cleanly.",
    targetType: "section",
    collections: ["organic-artistic", "anime-manga"],
    kind: "procedural",
    effectId: "proc.ink-spread",
    paramSchemas: INK_SPREAD_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1100, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["ink", "spread", "sumi", "organic", "manga", "section"],
  },
  {
    id: "section-curtain-wipe",
    version: 1,
    name: "Editorial Curtain Wipe",
    description: "Crisp architectural curtain split unveiling the section.",
    targetType: "section",
    collections: ["elegant-luxury", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.curtain-wipe",
    paramSchemas: CURTAIN_WIPE_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 900, delayMs: 0, easing: "silk-out", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["curtain", "wipe", "editorial", "luxury", "section"],
  },
  {
    id: "section-ambient-particles",
    version: 1,
    name: "Ambient Particle Drift",
    description: "Bounded atmospheric overlay (petals, dust, embers, or manga speed lines).",
    targetType: "section",
    collections: ["anime-manga", "organic-artistic", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.ambient-particles",
    paramSchemas: AMBIENT_PARTICLES_PARAMS,
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 6000, delayMs: 0, easing: "linear", direction: "normal", iterations: "infinite", fillMode: "none" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "disable",
    tags: ["particles", "petals", "embers", "dust", "speed-lines", "loop"],
  },
];

const PRESET_BY_ID = new Map<string, MotionPresetDefinition>(
  MOTION_PRESET_REGISTRY.map((p) => [p.id, p])
);

export function getMotionPresetById(id: string): MotionPresetDefinition | undefined {
  return PRESET_BY_ID.get(id);
}

export function isMotionPresetImplemented(preset: MotionPresetDefinition): boolean {
  // Procedural VFX engines are scheduled for Checkpoint 5.4; motion-asset presets for Checkpoint 5.5.
  return preset.kind !== "procedural" && preset.targetType !== "motion-asset";
}

export function listMotionPresets(filters?: {
  targetType?: MotionTargetType | "all";
  collection?: MotionDesignCollection | "all";
  query?: string;
  onlyImplemented?: boolean;
}): MotionPresetDefinition[] {
  const q = filters?.query?.trim().toLowerCase() || "";
  return MOTION_PRESET_REGISTRY.filter((p) => {
    if (filters?.onlyImplemented && !isMotionPresetImplemented(p)) {
      return false;
    }
    if (filters?.targetType && filters.targetType !== "all" && p.targetType !== filters.targetType) {
      return false;
    }
    if (
      filters?.collection &&
      filters.collection !== "all" &&
      !p.collections.includes(filters.collection)
    ) {
      return false;
    }
    if (q) {
      const hay = `${p.name} ${p.description} ${p.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function createMotionBindingFromPreset(
  presetId: string,
  targetId: string,
  overrides: Partial<Pick<MotionBinding, "id" | "targetType" | "priority" | "label">> = {}
): MotionBinding | null {
  const def = getMotionPresetById(presetId);
  if (!def) return null;

  const effectParams: Record<string, number | string | boolean> = {};
  if (def.paramSchemas) {
    for (const ps of def.paramSchemas) {
      effectParams[ps.key] = ps.defaultValue;
    }
  }

  const id = overrides.id ?? `mot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    schemaVersion: MOTION_SCHEMA_VERSION,
    targetType: overrides.targetType ?? def.targetType,
    targetId,
    kind: def.kind,
    presetId: def.id,
    presetVersion: def.version,
    label: overrides.label ?? def.name,
    enabled: true,
    priority: overrides.priority ?? 0,
    trigger: { ...def.defaultTrigger },
    timing: { ...def.defaultTiming },
    tracks: def.defaultTracks.map((t) => ({
      ...t,
      keyframes: t.keyframes.map((kf) => ({ ...kf })),
    })),
    ...(def.effectId ? { effectId: def.effectId, effectSeed: 42, effectParams } : {}),
    reducedMotion: def.reducedMotion,
  };
}
