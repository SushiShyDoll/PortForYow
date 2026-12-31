import type {
  ApprovedProceduralEffectId,
  EffectPrimitiveId,
  MotionBinding,
} from "@/domain/motion/types";

export type ProceduralDevice = "desktop" | "mobile";

export type ProceduralParamValue = number | string | boolean;
export type ProceduralParamMap = Record<string, ProceduralParamValue>;

export type ImplementedProceduralEffectId =
  | "proc.glass-shatter"
  | "proc.paper-burn"
  | "proc.ink-spread"
  | "proc.circular-iris"
  | "proc.manga-panel-wipe"
  | "proc.sword-slash"
  | "proc.camera-shutter"
  | "proc.cinematic-crossfade"
  | "proc.soft-focus-transition"
  | "proc.golden-light-sweep"
  | "proc.crt-transition"
  | "proc.digital-glitch-section"
  | "proc.scanline-sweep"
  | "proc.poster-peel"
  | "proc.petal-dispersion";

export type GlassDispersionDirection = "radial" | "down" | "left" | "right" | "up";
export type PaperBurnDirection =
  | "bottom-to-top"
  | "top-to-bottom"
  | "left-to-right"
  | "right-to-left"
  | "radial-out"
  | "point-origin";

export interface ProceduralMathKernel {
  clamp(n: number, min: number, max: number): number;
  clamp01(n: number): number;
  lerp(a: number, b: number, t: number): number;
  easeOutCubic(t: number): number;
  easeInCubic(t: number): number;
  easeInOutQuad(t: number): number;
  createPrng(seed: number): () => number;
  createNoise2D(seed: number): {
    noise2D(x: number, y: number): number;
    fbm2D(x: number, y: number, octaves?: number, lacunarity?: number, gain?: number): number;
  };
  parseHexRgb(hex: string, fallback: [number, number, number]): [number, number, number];
  clipPolygonToRect(
    poly: Array<[number, number]>,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): Array<[number, number]>;
  polygonCentroidAndArea(poly: Array<[number, number]>): {
    cx: number;
    cy: number;
    area: number;
  };
}

export interface ProceduralEffectContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
  device: ProceduralDevice;
  seed: number;
  params: ProceduralParamMap;
  reducedMotion?: boolean;
}

export interface ProceduralEffectInstance {
  render(progress: number): void;
  resize(width: number, height: number, dpr: number): void;
  destroy(): void;
}

export interface ProceduralPrimitiveFactory {
  readonly effectId: ApprovedProceduralEffectId;
  readonly primitive: EffectPrimitiveId;
  createInstance(context: ProceduralEffectContext): ProceduralEffectInstance;
}

export interface ProceduralMountOptions {
  device: ProceduralDevice;
  reducedMotion?: boolean;
  /** Optional initial normalized progress to paint immediately upon mount (e.g. 0 for pre-reveal hold) */
  initialProgress?: number;
  /** Called if a procedural overlay encounters an error and fails open to keep underlying DOM visible */
  onFailOpen?: (bindingId: string, error: unknown) => void;
}

export interface ProceduralOverlayHost {
  mountBinding(binding: MotionBinding, targetEl: HTMLElement, opts: ProceduralMountOptions): boolean;
  renderBinding(bindingId: string, progress: number): void;
  completeBinding(bindingId: string): void;
  unmountBinding(bindingId: string): void;
  hasBinding(bindingId: string): boolean;
  destroy(): void;
}
