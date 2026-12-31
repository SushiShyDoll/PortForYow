import {
  MOTION_SCHEMA_VERSION,
  type ApprovedProceduralEffectId,
  type EffectParamSchema,
  type EffectPrimitiveId,
  type MotionBinding,
  type MotionDesignCollection,
  type MotionPresetDefinition,
  type MotionTargetType,
  type MotionTrack,
  type SectionMotionCategory,
} from "@/domain/motion/types";

export interface SectionMotionCategoryMeta {
  id: SectionMotionCategory;
  name: string;
  shortLabel: string;
  description: string;
}

export const SECTION_MOTION_CATEGORIES: readonly SectionMotionCategoryMeta[] = [
  {
    id: "reveal",
    name: "Reveals",
    shortLabel: "Reveals",
    description: "Effects that introduce an individual section into view.",
  },
  {
    id: "transition",
    name: "Transitions",
    shortLabel: "Transitions",
    description: "Coordinated scroll-driven effects bridging adjacent sections.",
  },
  {
    id: "ambient",
    name: "Ambient",
    shortLabel: "Ambient",
    description: "Continuous decorative section motion and atmosphere.",
  },
] as const;

export interface SectionCatalogBlueprint {
  id: string;
  name: string;
  collection: MotionDesignCollection;
  category: SectionMotionCategory;
  primitive: EffectPrimitiveId;
  effectId?: ApprovedProceduralEffectId;
  implemented: boolean;
  plannedCheckpoint: "5.2" | "5.3" | "5.4" | "5.5" | "post-5.4";
  rolloutWave: "wave-1" | "wave-2" | "wave-3";
  storageImpact: "zero-assets";
  exportParity: "full-vanilla" | "canvas-fallback";
}

/**
 * Expanded 30-effect Section Motion Catalog across all 6 aesthetic collections
 * mapped onto 7 reusable effect primitives. Unimplemented entries stay strictly
 * hidden from active Motion Library cards until their target checkpoint lands.
 */
export const EXPANDED_SECTION_CATALOG_BLUEPRINTS: readonly SectionCatalogBlueprint[] = [
  // Anime & Manga (5)
  { id: "section-manga-panel-wipe", name: "Manga Panel Wipe", collection: "anime-manga", category: "reveal", primitive: "clip-mask", effectId: "proc.manga-panel-wipe", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-sword-slash", name: "Sword Slash Reveal", collection: "anime-manga", category: "reveal", primitive: "clip-mask", effectId: "proc.sword-slash", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-speed-line-transition", name: "Speed-Line Transition", collection: "anime-manga", category: "transition", primitive: "particle-ribbon", effectId: "proc.speed-line-transition", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-comic-page-turn", name: "Comic Page Turn", collection: "anime-manga", category: "transition", primitive: "surface-fold", effectId: "proc.comic-page-turn", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "full-vanilla" },
  { id: "section-halftone-dissolve", name: "Halftone Dissolve", collection: "anime-manga", category: "reveal", primitive: "noise-erosion", effectId: "proc.halftone-dissolve", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "canvas-fallback" },

  // Elegant & Luxury (5)
  { id: "section-silk-curtain", name: "Silk Curtain Reveal", collection: "elegant-luxury", category: "reveal", primitive: "clip-mask", implemented: true, plannedCheckpoint: "5.2", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "full-vanilla" },
  { id: "section-circular-iris", name: "Circular Iris Reveal", collection: "elegant-luxury", category: "reveal", primitive: "clip-mask", effectId: "proc.circular-iris", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-cinematic-crossfade", name: "Cinematic Crossfade", collection: "elegant-luxury", category: "transition", primitive: "optical-compositor", effectId: "proc.cinematic-crossfade", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-soft-focus-transition", name: "Soft Focus Transition", collection: "elegant-luxury", category: "transition", primitive: "optical-compositor", effectId: "proc.soft-focus-transition", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-golden-light-sweep", name: "Golden Light Sweep", collection: "elegant-luxury", category: "ambient", primitive: "optical-compositor", effectId: "proc.golden-light-sweep", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },

  // Cinematic & VFX (5)
  { id: "section-glass-shatter", name: "Glass Shattering", collection: "cinematic-vfx", category: "reveal", primitive: "fracture-mesh", effectId: "proc.glass-shatter", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-paper-burn", name: "Paper Burning", collection: "cinematic-vfx", category: "reveal", primitive: "noise-erosion", effectId: "proc.paper-burn", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-smoke-dissolve", name: "Smoke Dissolve", collection: "cinematic-vfx", category: "transition", primitive: "noise-erosion", effectId: "proc.smoke-dissolve", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-camera-shutter", name: "Camera Shutter", collection: "cinematic-vfx", category: "transition", primitive: "clip-mask", effectId: "proc.camera-shutter", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-particle-disintegration", name: "Particle Disintegration", collection: "cinematic-vfx", category: "transition", primitive: "particle-ribbon", effectId: "proc.particle-disintegration", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "canvas-fallback" },

  // Experimental & Editorial (5)
  { id: "section-paper-tear", name: "Paper Tear", collection: "experimental-editorial", category: "reveal", primitive: "noise-erosion", effectId: "proc.paper-tear", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-poster-peel", name: "Poster Peel", collection: "experimental-editorial", category: "transition", primitive: "surface-fold", effectId: "proc.poster-peel", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-magazine-page-flip", name: "Magazine Page Flip", collection: "experimental-editorial", category: "transition", primitive: "surface-fold", effectId: "proc.magazine-page-flip", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "full-vanilla" },
  { id: "section-mosaic-tile-reveal", name: "Mosaic Tile Reveal", collection: "experimental-editorial", category: "reveal", primitive: "fracture-mesh", effectId: "proc.mosaic-tile-reveal", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-typography-mask", name: "Typography Mask", collection: "experimental-editorial", category: "reveal", primitive: "clip-mask", effectId: "proc.typography-mask", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "full-vanilla" },

  // Retro & Y2K (5)
  { id: "section-crt-transition", name: "CRT Transition", collection: "retro-y2k", category: "transition", primitive: "retro-signal", effectId: "proc.crt-transition", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-pixel-dissolve", name: "Pixel Dissolve", collection: "retro-y2k", category: "reveal", primitive: "retro-signal", effectId: "proc.pixel-dissolve", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-digital-glitch", name: "Digital Glitch", collection: "retro-y2k", category: "transition", primitive: "retro-signal", effectId: "proc.digital-glitch-section", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-scanline-sweep", name: "Scanline Sweep", collection: "retro-y2k", category: "ambient", primitive: "retro-signal", effectId: "proc.scanline-sweep", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-vhs-distortion", name: "VHS Distortion", collection: "retro-y2k", category: "ambient", primitive: "retro-signal", effectId: "proc.vhs-distortion", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "canvas-fallback" },

  // Organic & Artistic (5)
  { id: "section-ink-spread", name: "Ink Spreading", collection: "organic-artistic", category: "reveal", primitive: "noise-erosion", effectId: "proc.ink-spread", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-1", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-watercolor-bloom", name: "Watercolor Bloom", collection: "organic-artistic", category: "reveal", primitive: "noise-erosion", effectId: "proc.watercolor-bloom", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-brush-stroke-reveal", name: "Brush Stroke Reveal", collection: "organic-artistic", category: "reveal", primitive: "noise-erosion", effectId: "proc.brush-stroke-reveal", implemented: false, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-liquid-morph", name: "Liquid Morph", collection: "organic-artistic", category: "transition", primitive: "noise-erosion", effectId: "proc.liquid-morph", implemented: false, plannedCheckpoint: "post-5.4", rolloutWave: "wave-3", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
  { id: "section-petal-dispersion", name: "Petal Dispersion", collection: "organic-artistic", category: "ambient", primitive: "particle-ribbon", effectId: "proc.petal-dispersion", implemented: true, plannedCheckpoint: "5.4", rolloutWave: "wave-2", storageImpact: "zero-assets", exportParity: "canvas-fallback" },
] as const;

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
  { key: "originX", label: "Origin X", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "originY", label: "Origin Y", type: "number", defaultValue: 45, min: 0, max: 100, step: 1, unit: "%" },
  { key: "shardCount", label: "Shard Count", type: "number", defaultValue: 28, min: 8, max: 48, step: 2, mobileMax: 24 },
  { key: "intensity", label: "Burst Force", type: "number", defaultValue: 1.05, min: 0.3, max: 2, step: 0.05 },
  { key: "glassTint", label: "Glass Tint", type: "color", defaultValue: "#D8E8EE" },
  { key: "opacity", label: "Glass Opacity", type: "number", defaultValue: 88, min: 30, max: 100, step: 5, unit: "%" },
  {
    key: "dispersionDirection",
    label: "Dispersion",
    type: "select",
    defaultValue: "radial",
    options: [
      { value: "radial", label: "Radial Outward" },
      { value: "down", label: "Cascade Down" },
      { value: "left", label: "Sweep Left" },
      { value: "right", label: "Sweep Right" },
      { value: "up", label: "Lift Upward" },
    ],
  },
  { key: "shardVariation", label: "Shard Variation", type: "number", defaultValue: 0.7, min: 0, max: 1, step: 0.05 },
  { key: "gravity", label: "Gravity", type: "number", defaultValue: 1.1, min: 0, max: 2.5, step: 0.1 },
  { key: "fragmentRotation", label: "Fragment Spin", type: "number", defaultValue: 1, min: 0, max: 2, step: 0.1 },
  { key: "crackDuration", label: "Crack Phase", type: "number", defaultValue: 0.24, min: 0.08, max: 0.45, step: 0.02 },
  { key: "bevelGlow", label: "Bevel Glint", type: "number", defaultValue: 1, min: 0, max: 2, step: 0.1 },
];

export const PAPER_BURN_PARAMS: EffectParamSchema[] = [
  { key: "originX", label: "Origin X", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "originY", label: "Origin Y", type: "number", defaultValue: 88, min: 0, max: 100, step: 1, unit: "%" },
  {
    key: "burnDirection",
    label: "Burn Direction",
    type: "select",
    defaultValue: "bottom-to-top",
    options: [
      { value: "bottom-to-top", label: "Bottom to Top" },
      { value: "top-to-bottom", label: "Top to Bottom" },
      { value: "left-to-right", label: "Left to Right" },
      { value: "right-to-left", label: "Right to Left" },
      { value: "radial-out", label: "Radial Outward" },
      { value: "point-origin", label: "From Origin Point" },
    ],
  },
  { key: "burnSpeed", label: "Burn Speed", type: "number", defaultValue: 1, min: 0.5, max: 2, step: 0.05 },
  { key: "irregularity", label: "Burn Irregularity", type: "number", defaultValue: 0.68, min: 0.1, max: 1, step: 0.05 },
  { key: "edgeColor", label: "Ember Color", type: "color", defaultValue: "#FF6A1A" },
  { key: "paperColor", label: "Paper Color", type: "color", defaultValue: "#F2ECE1" },
  { key: "charWidth", label: "Char Rim", type: "number", defaultValue: 1, min: 0.2, max: 2, step: 0.1 },
  { key: "emberIntensity", label: "Ember Glow", type: "number", defaultValue: 1.1, min: 0, max: 2, step: 0.1 },
  { key: "smokeOpacity", label: "Smoke Haze", type: "number", defaultValue: 0.55, min: 0, max: 1, step: 0.05 },
];

export const INK_SPREAD_PARAMS: EffectParamSchema[] = [
  { key: "originX", label: "Origin X", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "originY", label: "Origin Y", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "inkColor", label: "Ink Color", type: "color", defaultValue: "#171A1E" },
  { key: "edgeTint", label: "Capillary Tint", type: "color", defaultValue: "#4E7276" },
  { key: "irregularity", label: "Organic Spread", type: "number", defaultValue: 0.7, min: 0.1, max: 1, step: 0.05 },
  { key: "bleedSoftness", label: "Edge Softness", type: "number", defaultValue: 0.45, min: 0, max: 1, step: 0.05 },
];

export const CIRCULAR_IRIS_PARAMS: EffectParamSchema[] = [
  { key: "originX", label: "Origin X", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "originY", label: "Origin Y", type: "number", defaultValue: 50, min: 0, max: 100, step: 1, unit: "%" },
  { key: "veilColor", label: "Veil Color", type: "color", defaultValue: "#141413" },
  { key: "ringColor", label: "Aperture Ring", type: "color", defaultValue: "#C8B08A" },
  { key: "opacity", label: "Veil Opacity", type: "number", defaultValue: 94, min: 30, max: 100, step: 5, unit: "%" },
  { key: "ringWidth", label: "Ring Weight", type: "number", defaultValue: 1.5, min: 0, max: 5, step: 0.5, unit: "px" },
];

export const MANGA_PANEL_WIPE_PARAMS: EffectParamSchema[] = [
  { key: "panelCount", label: "Panels", type: "number", defaultValue: 4, min: 3, max: 7, step: 1 },
  { key: "angleDeg", label: "Gutter Angle", type: "number", defaultValue: -10, min: -25, max: 25, step: 1, unit: "deg" },
  { key: "inkColor", label: "Ink Border", type: "color", defaultValue: "#111318" },
  { key: "paperTint", label: "Panel Fill", type: "color", defaultValue: "#F6F4EF" },
];

export const SWORD_SLASH_PARAMS: EffectParamSchema[] = [
  { key: "originX", label: "Origin X", type: "number", defaultValue: 50, min: 10, max: 90, step: 1, unit: "%" },
  { key: "originY", label: "Origin Y", type: "number", defaultValue: 50, min: 10, max: 90, step: 1, unit: "%" },
  { key: "slashAngle", label: "Slash Angle", type: "number", defaultValue: -24, min: -45, max: 45, step: 2, unit: "deg" },
  { key: "veilColor", label: "Veil Color", type: "color", defaultValue: "#121417" },
  { key: "flashColor", label: "Blade Flash", type: "color", defaultValue: "#FFFFFF" },
];

export const CAMERA_SHUTTER_PARAMS: EffectParamSchema[] = [
  { key: "bladeCount", label: "Blades", type: "number", defaultValue: 6, min: 5, max: 8, step: 1 },
  { key: "shutterColor", label: "Blade Color", type: "color", defaultValue: "#15171A" },
  { key: "rimColor", label: "Seam Highlight", type: "color", defaultValue: "#5A626B" },
];

export const CINEMATIC_CROSSFADE_PARAMS: EffectParamSchema[] = [
  { key: "veilColor", label: "Veil Tone", type: "color", defaultValue: "#141413" },
  { key: "peakOpacity", label: "Peak Density", type: "number", defaultValue: 82, min: 20, max: 95, step: 5, unit: "%" },
];

export const SOFT_FOCUS_TRANSITION_PARAMS: EffectParamSchema[] = [
  { key: "hazeColor", label: "Lens Haze", type: "color", defaultValue: "#F5F2EB" },
  { key: "intensity", label: "Bloom Strength", type: "number", defaultValue: 0.85, min: 0.2, max: 1.5, step: 0.05 },
];

export const GOLDEN_LIGHT_SWEEP_PARAMS: EffectParamSchema[] = [
  { key: "lightColor", label: "Light Tint", type: "color", defaultValue: "#E7C88B" },
  { key: "angleDeg", label: "Beam Angle", type: "number", defaultValue: 28, min: -60, max: 60, step: 2, unit: "deg" },
  { key: "intensity", label: "Luminance", type: "number", defaultValue: 0.38, min: 0.1, max: 1, step: 0.05 },
];

export const CRT_TRANSITION_PARAMS: EffectParamSchema[] = [
  { key: "phosphorColor", label: "Phosphor Beam", type: "color", defaultValue: "#7CE8D8" },
  { key: "screenColor", label: "CRT Matte", type: "color", defaultValue: "#101418" },
];

export const DIGITAL_GLITCH_SECTION_PARAMS: EffectParamSchema[] = [
  { key: "accentColor", label: "Signal Accent", type: "color", defaultValue: "#4E7276" },
  { key: "intensity", label: "Glitch Strength", type: "number", defaultValue: 0.9, min: 0.2, max: 1.5, step: 0.05 },
  { key: "sliceCount", label: "Signal Bars", type: "number", defaultValue: 9, min: 4, max: 16, step: 1 },
];

export const SCANLINE_SWEEP_PARAMS: EffectParamSchema[] = [
  { key: "lineColor", label: "Scanline Tint", type: "color", defaultValue: "#4E7276" },
  { key: "opacity", label: "Line Opacity", type: "number", defaultValue: 18, min: 5, max: 45, step: 2, unit: "%" },
  { key: "beamIntensity", label: "Sweep Beam", type: "number", defaultValue: 0.45, min: 0, max: 1, step: 0.05 },
];

export const POSTER_PEEL_PARAMS: EffectParamSchema[] = [
  {
    key: "peelCorner",
    label: "Peel Corner",
    type: "select",
    defaultValue: "bottom-right",
    options: [
      { value: "bottom-right", label: "Bottom Right" },
      { value: "top-right", label: "Top Right" },
      { value: "bottom-left", label: "Bottom Left" },
      { value: "top-left", label: "Top Left" },
    ],
  },
  { key: "paperColor", label: "Poster Front", type: "color", defaultValue: "#EFECE6" },
  { key: "backColor", label: "Paper Back", type: "color", defaultValue: "#DFDAD0" },
  { key: "shadowStrength", label: "Fold Shadow", type: "number", defaultValue: 0.65, min: 0, max: 1, step: 0.05 },
];

export const PETAL_DISPERSION_PARAMS: EffectParamSchema[] = [
  { key: "petalCount", label: "Petal Count", type: "number", defaultValue: 16, min: 6, max: 24, step: 2, mobileMax: 10 },
  { key: "petalColor", label: "Petal Tint", type: "color", defaultValue: "#E7C2B6" },
  { key: "driftAngle", label: "Drift Angle", type: "number", defaultValue: 18, min: -45, max: 45, step: 3, unit: "deg" },
  { key: "opacity", label: "Opacity", type: "number", defaultValue: 58, min: 15, max: 85, step: 5, unit: "%" },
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
    sectionCategory: "reveal",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.2",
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
    sectionCategory: "reveal",
    primitive: "clip-mask",
    implemented: true,
    plannedCheckpoint: "5.2",
    collections: ["elegant-luxury", "cinematic-vfx"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 950, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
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
    sectionCategory: "reveal",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.2",
    collections: ["cinematic-vfx", "anime-manga"],
    kind: "preset",
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 900, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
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
    sectionCategory: "reveal",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.2",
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

  // === SECTION PROCEDURAL VFX PRESET DEFINITIONS (Checkpoint 5.4A+) ===
  {
    id: "section-glass-shatter",
    version: 1,
    name: "Glass Shatter Reveal",
    description: "Non-destructive frosted glass overlay fractures into physics shards revealing the section.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "fracture-mesh",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["cinematic-vfx", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.glass-shatter",
    paramSchemas: GLASS_SHATTER_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1350, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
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
    sectionCategory: "reveal",
    primitive: "noise-erosion",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["cinematic-vfx", "organic-artistic"],
    kind: "procedural",
    effectId: "proc.paper-burn",
    paramSchemas: PAPER_BURN_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1650, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["paper", "burn", "fire", "ember", "vfx", "section"],
  },
  {
    id: "section-ink-spread",
    version: 1,
    name: "Ink Spreading",
    description: "Sumi-e archival ink veil recedes organically with capillary feather rings.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "noise-erosion",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["organic-artistic", "anime-manga"],
    kind: "procedural",
    effectId: "proc.ink-spread",
    paramSchemas: INK_SPREAD_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1300, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["ink", "spread", "sumi", "organic", "manga", "section", "reveal"],
  },
  {
    id: "section-circular-iris",
    version: 1,
    name: "Circular Iris Reveal",
    description: "Architectural circular aperture with warm metallic hairline ring unveiling the section.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "clip-mask",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["elegant-luxury", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.circular-iris",
    paramSchemas: CIRCULAR_IRIS_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1100, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["iris", "circle", "aperture", "luxury", "section", "reveal"],
  },
  {
    id: "section-manga-panel-wipe",
    version: 1,
    name: "Manga Panel Wipe",
    description: "Bold diagonal manga panel slats snapping open sequentially with crisp ink borders.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "clip-mask",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["anime-manga", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.manga-panel-wipe",
    paramSchemas: MANGA_PANEL_WIPE_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.18, once: true },
    defaultTiming: { durationMs: 1050, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["manga", "panel", "wipe", "anime", "comic", "section", "reveal"],
  },
  {
    id: "section-sword-slash",
    version: 1,
    name: "Sword Slash Reveal",
    description: "Razor-crisp diagonal blade flash splits the veil into two cleanly parting halves.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "clip-mask",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["anime-manga", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.sword-slash",
    paramSchemas: SWORD_SLASH_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.2, once: true },
    defaultTiming: { durationMs: 1150, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "fade",
    tags: ["sword", "slash", "katana", "anime", "split", "section", "reveal"],
  },
  // === NATIVE-FLOW SCROLL-DRIVEN INTER-SECTION TRANSITIONS (ZERO SCROLL-JACKING) ===
  {
    id: "section-cinematic-crossfade",
    version: 1,
    name: "Cinematic Crossfade",
    description: "Bidirectional scroll-driven architectural tonal crossfade between adjacent sections.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["elegant-luxury", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.cinematic-crossfade",
    paramSchemas: CINEMATIC_CROSSFADE_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.72] },
    defaultTiming: { durationMs: 900, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "up", reversible: true, scrollDriven: true, mobileFallback: "fade" },
    reducedMotion: "disable",
    tags: ["crossfade", "transition", "scroll", "luxury", "cinematic", "section"],
  },
  {
    id: "section-soft-focus-transition",
    version: 1,
    name: "Soft Focus Transition",
    description: "Optical lens-bloom haze dissolving smoothly into razor-sharp focus as you scroll.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["elegant-luxury", "organic-artistic"],
    kind: "procedural",
    effectId: "proc.soft-focus-transition",
    paramSchemas: SOFT_FOCUS_TRANSITION_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.72] },
    defaultTiming: { durationMs: 950, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "up", reversible: true, scrollDriven: true, mobileFallback: "fade" },
    reducedMotion: "disable",
    tags: ["focus", "lens", "haze", "transition", "scroll", "luxury", "section"],
  },
  {
    id: "section-camera-shutter",
    version: 1,
    name: "Camera Shutter",
    description: "Six-blade mechanical camera iris opening smoothly with native scroll progress.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "clip-mask",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["cinematic-vfx", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.camera-shutter",
    paramSchemas: CAMERA_SHUTTER_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.7] },
    defaultTiming: { durationMs: 950, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "radial", reversible: true, scrollDriven: true, mobileFallback: "fade" },
    reducedMotion: "disable",
    tags: ["camera", "shutter", "aperture", "iris", "transition", "scroll", "section"],
  },
  {
    id: "section-poster-peel",
    version: 1,
    name: "Poster Peel",
    description: "Gallery poster corner peels cleanly back on scroll with curved underside highlight and cast fold shadow.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "surface-fold",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["experimental-editorial", "organic-artistic"],
    kind: "procedural",
    effectId: "proc.poster-peel",
    paramSchemas: POSTER_PEEL_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.75] },
    defaultTiming: { durationMs: 1100, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "diagonal", reversible: true, scrollDriven: true, mobileFallback: "fade" },
    reducedMotion: "disable",
    tags: ["poster", "peel", "fold", "editorial", "gallery", "transition", "scroll"],
  },
  {
    id: "section-crt-transition",
    version: 1,
    name: "CRT Transition",
    description: "Retro phosphor beam aperture opening smoothly from center scanline on scroll.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "retro-signal",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["retro-y2k", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.crt-transition",
    paramSchemas: CRT_TRANSITION_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.7] },
    defaultTiming: { durationMs: 850, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "up", reversible: true, scrollDriven: true, mobileFallback: "instant" },
    reducedMotion: "disable",
    tags: ["crt", "retro", "y2k", "phosphor", "transition", "scroll", "section"],
  },
  {
    id: "section-digital-glitch",
    version: 1,
    name: "Digital Glitch",
    description: "Precision RGB chromatic slices and editorial signal bars peaking mid-transition.",
    targetType: "section",
    sectionCategory: "transition",
    primitive: "retro-signal",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["retro-y2k", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.digital-glitch-section",
    paramSchemas: DIGITAL_GLITCH_SECTION_PARAMS,
    defaultTrigger: { type: "scrollProgress", scrollRange: [0.05, 0.7] },
    defaultTiming: { durationMs: 800, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    defaultTransitionConfig: { adjacentTarget: "previous", direction: "left", reversible: true, scrollDriven: true, mobileFallback: "instant" },
    reducedMotion: "disable",
    tags: ["glitch", "rgb", "retro", "y2k", "transition", "scroll", "section"],
  },
  // === CONTINUOUS AMBIENT SECTION MOTION (OFFSCREEN-PAUSED & REDUCED-MOTION SAFE) ===
  {
    id: "section-golden-light-sweep",
    version: 1,
    name: "Golden Light Sweep",
    description: "Restrained warm champagne-gold diagonal light caustics gliding slowly across the section.",
    targetType: "section",
    sectionCategory: "ambient",
    primitive: "optical-compositor",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["elegant-luxury", "cinematic-vfx"],
    kind: "procedural",
    effectId: "proc.golden-light-sweep",
    paramSchemas: GOLDEN_LIGHT_SWEEP_PARAMS,
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 7200, delayMs: 0, easing: "linear", direction: "normal", iterations: "infinite", fillMode: "none" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "disable",
    tags: ["golden", "light", "sweep", "ambient", "luxury", "loop", "section"],
  },
  {
    id: "section-scanline-sweep",
    version: 1,
    name: "Scanline Sweep",
    description: "Subtle editorial micro-scanlines paired with a slow vertical telemetry sweep bar.",
    targetType: "section",
    sectionCategory: "ambient",
    primitive: "retro-signal",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["retro-y2k"],
    kind: "procedural",
    effectId: "proc.scanline-sweep",
    paramSchemas: SCANLINE_SWEEP_PARAMS,
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 5600, delayMs: 0, easing: "linear", direction: "normal", iterations: "infinite", fillMode: "none" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "disable",
    tags: ["scanline", "crt", "retro", "y2k", "ambient", "loop", "section"],
  },
  {
    id: "section-petal-dispersion",
    version: 1,
    name: "Petal Dispersion",
    description: "Bounded translucent botanical petals drifting lazily across the section (pauses off-screen).",
    targetType: "section",
    sectionCategory: "ambient",
    primitive: "particle-ribbon",
    implemented: true,
    plannedCheckpoint: "5.4",
    collections: ["organic-artistic", "anime-manga"],
    kind: "procedural",
    effectId: "proc.petal-dispersion",
    paramSchemas: PETAL_DISPERSION_PARAMS,
    defaultTrigger: { type: "loop" },
    defaultTiming: { durationMs: 8000, delayMs: 0, easing: "linear", direction: "normal", iterations: "infinite", fillMode: "none" },
    defaultTracks: [track("tr_fx", "effectProgress", "unitless", [[0, 0], [1, 1]])],
    reducedMotion: "disable",
    tags: ["petal", "botanical", "sakura", "organic", "ambient", "loop", "section"],
  },
  {
    id: "section-curtain-wipe",
    version: 1,
    name: "Editorial Curtain Wipe",
    description: "Crisp architectural curtain split unveiling the section.",
    targetType: "section",
    sectionCategory: "reveal",
    primitive: "clip-mask",
    implemented: false,
    plannedCheckpoint: "5.4",
    collections: ["elegant-luxury", "experimental-editorial"],
    kind: "procedural",
    effectId: "proc.curtain-wipe",
    paramSchemas: CURTAIN_WIPE_PARAMS,
    defaultTrigger: { type: "onEnterViewport", threshold: 0.15, once: true },
    defaultTiming: { durationMs: 900, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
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
    sectionCategory: "ambient",
    primitive: "particle-ribbon",
    implemented: false,
    plannedCheckpoint: "5.4",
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
  if (preset.implemented === false) return false;
  if (preset.targetType === "motion-asset") return false;
  if (preset.kind === "procedural") {
    return preset.implemented === true;
  }
  return true;
}

export function listMotionPresets(filters?: {
  targetType?: MotionTargetType | "all";
  collection?: MotionDesignCollection | "all";
  sectionCategory?: SectionMotionCategory | "all";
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
      filters?.sectionCategory &&
      filters.sectionCategory !== "all" &&
      p.targetType === "section" &&
      p.sectionCategory !== filters.sectionCategory
    ) {
      return false;
    }
    if (
      filters?.sectionCategory &&
      filters.sectionCategory !== "all" &&
      p.targetType !== "section"
    ) {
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
    ...(def.sectionCategory ? { sectionCategory: def.sectionCategory } : {}),
    ...(def.defaultTransitionConfig ? { transitionConfig: { ...def.defaultTransitionConfig } } : {}),
    reducedMotion: def.reducedMotion,
  };
}
