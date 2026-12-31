import type { AnimatableProperty, ComposedChannelOutput } from "@/domain/motion/types";

export interface KernelTrack {
  property: AnimatableProperty;
  keyframes: Array<[number, number | string, string]>;
}

export interface KernelRunInput {
  bindingId: string;
  triggerType: string;
  priority: number;
  orderIndex: number;
  progress: number;
  defaultEasingCss: string;
  intensityScale: number;
  transformOrigin?: string;
  tracks: KernelTrack[];
}

export interface KernelSavedInlineStyles {
  translate: string;
  scale: string;
  rotate: string;
  opacity: string;
  filter: string;
  borderRadius: string;
  clipPath: string;
  color: string;
  backgroundColor: string;
  transformOrigin: string;
  hadExplicitClipPath: boolean;
}

export interface MotionCoreKernel {
  TIERS: Record<string, number>;
  clamp01(n: number): number;
  evalEase(css: string, tRaw: number): number;
  evalTrack(
    keyframes: Array<[number, number | string, string]>,
    progress: number,
    defaultEasingCss: string
  ): number | string | undefined;
  resolveProgress(
    elapsedMs: number,
    durationMs: number,
    delayMs: number,
    iterations: number | "infinite",
    direction: string
  ): { progress: number; finished: boolean };
  computeScrollProgress(
    rectTop: number,
    rectHeight: number,
    viewportHeight: number,
    rangeStart: number,
    rangeEnd: number
  ): number;
  composeRuns(runs: KernelRunInput[]): ComposedChannelOutput;
  captureInlineStyles(el: HTMLElement): KernelSavedInlineStyles;
  restoreInlineStyles(el: HTMLElement, saved: KernelSavedInlineStyles): void;
  applyComposedStyles(
    el: HTMLElement,
    composed: ComposedChannelOutput,
    saved: KernelSavedInlineStyles
  ): void;
}

/**
 * Self-contained, zero-external-dependency motion evaluation and channel-composition kernel.
 *
 * IMPORTANT: Keep this function body strictly self-contained (zero references to outer module
 * bindings) so it is BOTH executed directly by Studio Preview (`motionRuntime.ts`) AND
 * serialized verbatim into Standalone HTML / Offline ZIP exports (`motionExportEmitter.ts`),
 * guaranteeing single-source-of-truth parity with zero runtime divergence.
 */
export function createMotionCoreKernel(): MotionCoreKernel {
  const TIERS: Record<string, number> = {
    onHover: 400,
    onClick: 400,
    onFocus: 400,
    onLoad: 300,
    onEnterViewport: 300,
    onLeaveViewport: 300,
    afterMotion: 300,
    manual: 300,
    scrollProgress: 200,
    loop: 100,
  };

  function clamp01(n: number): number {
    if (typeof n !== "number" || !Number.isFinite(n)) return 0;
    return n < 0 ? 0 : n > 1 ? 1 : n;
  }

  function bezier(t: number, x1: number, y1: number, x2: number, y2: number): number {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const sx = (u: number) =>
      ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
    const dx = (u: number) =>
      (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;
    const sy = (u: number) =>
      ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;
    let u = t;
    for (let i = 0; i < 6; i += 1) {
      const err = sx(u) - t;
      const d = dx(u);
      if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
      u = clamp01(u - err / d);
    }
    return sy(u);
  }

  function evalEase(css: string, tRaw: number): number {
    const t = clamp01(tRaw);
    if (!css || css === "linear") return t;
    if (css === "ease") return bezier(t, 0.25, 0.1, 0.25, 1);
    if (css === "ease-in") return bezier(t, 0.42, 0, 1, 1);
    if (css === "ease-out") return bezier(t, 0, 0, 0.58, 1);
    if (css === "ease-in-out") return bezier(t, 0.42, 0, 0.58, 1);
    const cb = css.match(
      /^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/
    );
    if (cb) return bezier(t, Number(cb[1]), Number(cb[2]), Number(cb[3]), Number(cb[4]));
    const st = css.match(/^steps\(\s*(\d+)(?:\s*,\s*([a-z-]+))?\s*\)/i);
    if (st) {
      const count = Math.max(1, Number(st[1]));
      const jump = (st[2] || "end").toLowerCase();
      if (jump === "start" || jump === "jump-start") {
        return t <= 0 ? 0 : Math.min(1, Math.ceil(t * count) / count);
      }
      return Math.min(1, Math.floor(t * count) / count);
    }
    return t;
  }

  function parseHexRgb(hex: string): [number, number, number] | null {
    const c = hex.trim();
    const m6 = c.match(/^#([0-9a-f]{6})$/i);
    if (m6) {
      const n = parseInt(m6[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const m3 = c.match(/^#([0-9a-f]{3})$/i);
    if (m3) {
      const s = m3[1];
      return [
        parseInt(s[0] + s[0], 16),
        parseInt(s[1] + s[1], 16),
        parseInt(s[2] + s[2], 16),
      ];
    }
    return null;
  }

  function evalTrack(
    keyframes: Array<[number, number | string, string]>,
    progress: number,
    defaultEasingCss: string
  ): number | string | undefined {
    if (!keyframes || keyframes.length === 0) return undefined;
    const p = clamp01(progress);
    if (p <= keyframes[0][0]) return keyframes[0][1];
    if (p >= keyframes[keyframes.length - 1][0]) return keyframes[keyframes.length - 1][1];
    for (let i = 0; i < keyframes.length - 1; i += 1) {
      const a = keyframes[i];
      const b = keyframes[i + 1];
      if (p >= a[0] && p <= b[0]) {
        const span = b[0] - a[0];
        if (span <= 1e-6) return b[1];
        const et = evalEase(a[2] || defaultEasingCss, (p - a[0]) / span);
        if (typeof a[1] === "number" && typeof b[1] === "number") {
          return Number((a[1] + (b[1] - a[1]) * et).toFixed(4));
        }
        if (typeof a[1] === "string" && typeof b[1] === "string") {
          const ra = parseHexRgb(a[1]);
          const rb = parseHexRgb(b[1]);
          if (ra && rb) {
            const r = Math.round(ra[0] + (rb[0] - ra[0]) * et);
            const g = Math.round(ra[1] + (rb[1] - ra[1]) * et);
            const bl = Math.round(ra[2] + (rb[2] - ra[2]) * et);
            return "rgb(" + r + ", " + g + ", " + bl + ")";
          }
        }
        return et < 0.5 ? a[1] : b[1];
      }
    }
    return keyframes[keyframes.length - 1][1];
  }

  function resolveProgress(
    elapsedMs: number,
    durationMs: number,
    delayMs: number,
    iterations: number | "infinite",
    direction: string
  ): { progress: number; finished: boolean } {
    const activeElapsed = elapsedMs - delayMs;
    if (activeElapsed < 0) {
      return {
        progress: direction === "reverse" || direction === "alternate-reverse" ? 1 : 0,
        finished: false,
      };
    }
    const dur = Math.max(1, durationMs);
    const rawCycle = activeElapsed / dur;
    const maxIter = iterations === "infinite" ? Infinity : Math.max(1, iterations);
    const finished = rawCycle >= maxIter;
    const clampedCycle = finished ? maxIter : rawCycle;
    const iterIndex = finished ? Math.max(0, Math.ceil(maxIter) - 1) : Math.floor(clampedCycle);
    let frac = finished ? 1 : clampedCycle - Math.floor(clampedCycle);

    if (direction === "reverse") {
      frac = 1 - frac;
    } else if (direction === "alternate") {
      if (iterIndex % 2 === 1) frac = 1 - frac;
    } else if (direction === "alternate-reverse") {
      if (iterIndex % 2 === 0) frac = 1 - frac;
    }
    return { progress: clamp01(frac), finished };
  }

  function computeScrollProgress(
    rectTop: number,
    rectHeight: number,
    viewportHeight: number,
    rangeStart: number,
    rangeEnd: number
  ): number {
    const vh = Math.max(1, viewportHeight);
    const span = Math.max(1, vh + Math.max(0, rectHeight));
    const raw = (vh - rectTop) / span;
    const s = clamp01(rangeStart);
    const e = Math.max(s + 0.01, clamp01(rangeEnd));
    return clamp01((raw - s) / (e - s));
  }

  function composeRuns(runs: KernelRunInput[]): ComposedChannelOutput {
    const sorted = runs.slice().sort((a, b) => {
      const wa = (TIERS[a.triggerType] || 200) * 10000 + a.priority * 100 + a.orderIndex;
      const wb = (TIERS[b.triggerType] || 200) * 10000 + b.priority * 100 + b.orderIndex;
      return wa - wb;
    });

    const merged: Record<string, number | string> = {};
    const winners: Partial<Record<AnimatableProperty, string>> = {};
    const counts: Record<string, number> = {};
    let transformOrigin: string | undefined;

    for (let i = 0; i < sorted.length; i += 1) {
      const run = sorted[i];
      if (run.transformOrigin) transformOrigin = run.transformOrigin;
      const intensity =
        typeof run.intensityScale === "number" && Number.isFinite(run.intensityScale)
          ? Math.max(0, Math.min(2, run.intensityScale))
          : 1;

      for (let t = 0; t < run.tracks.length; t += 1) {
        const tr = run.tracks[t];
        let val = evalTrack(tr.keyframes, run.progress, run.defaultEasingCss);
        if (val === undefined) continue;
        if (typeof val === "number" && intensity !== 1) {
          if (
            tr.property === "x" ||
            tr.property === "y" ||
            tr.property === "rotate" ||
            tr.property === "blur"
          ) {
            val = Number((val * intensity).toFixed(4));
          } else if (tr.property === "scaleX" || tr.property === "scaleY") {
            val = Number((1 + (val - 1) * intensity).toFixed(4));
          }
        }
        merged[tr.property] = val;
        winners[tr.property] = run.bindingId;
        counts[tr.property] = (counts[tr.property] || 0) + 1;
      }
    }

    const conflicts: AnimatableProperty[] = [];
    const countKeys = Object.keys(counts) as AnimatableProperty[];
    for (let i = 0; i < countKeys.length; i += 1) {
      if (counts[countKeys[i]] > 1) conflicts.push(countKeys[i]);
    }

    const out: ComposedChannelOutput = { winners, conflicts };
    if (merged.x !== undefined || merged.y !== undefined) {
      const x = typeof merged.x === "number" ? merged.x : 0;
      const y = typeof merged.y === "number" ? merged.y : 0;
      out.translate = x + "px " + y + "px";
    }
    if (merged.scaleX !== undefined || merged.scaleY !== undefined) {
      const sx = typeof merged.scaleX === "number" ? merged.scaleX : 1;
      const sy = typeof merged.scaleY === "number" ? merged.scaleY : 1;
      out.scale = sx + " " + sy;
    }
    if (typeof merged.rotate === "number") {
      out.rotate = merged.rotate + "deg";
    }
    if (typeof merged.opacity === "number") {
      out.opacity = String(Number((Math.max(0, Math.min(100, merged.opacity)) / 100).toFixed(4)));
    }
    if (typeof merged.blur === "number" && merged.blur > 0.01) {
      out.filter = "blur(" + merged.blur + "px)";
    }
    if (typeof merged.radius === "number") {
      out.borderRadius = Math.max(0, merged.radius) + "px";
    }
    if (
      merged.clipInsetTop !== undefined ||
      merged.clipInsetRight !== undefined ||
      merged.clipInsetBottom !== undefined ||
      merged.clipInsetLeft !== undefined
    ) {
      const ct = Math.max(0, Math.min(100, typeof merged.clipInsetTop === "number" ? merged.clipInsetTop : 0));
      const cr = Math.max(0, Math.min(100, typeof merged.clipInsetRight === "number" ? merged.clipInsetRight : 0));
      const cb = Math.max(0, Math.min(100, typeof merged.clipInsetBottom === "number" ? merged.clipInsetBottom : 0));
      const cl = Math.max(0, Math.min(100, typeof merged.clipInsetLeft === "number" ? merged.clipInsetLeft : 0));
      if (ct > 0.01 || cr > 0.01 || cb > 0.01 || cl > 0.01) {
        out.clipPath = "inset(" + ct + "% " + cr + "% " + cb + "% " + cl + "%)";
      }
    }
    if (typeof merged.color === "string") out.color = merged.color;
    if (typeof merged.bgColor === "string") out.backgroundColor = merged.bgColor;
    if (transformOrigin) out.transformOrigin = transformOrigin;
    return out;
  }

  function captureInlineStyles(el: HTMLElement): KernelSavedInlineStyles {
    return {
      translate: el.style.translate || "",
      scale: el.style.scale || "",
      rotate: el.style.rotate || "",
      opacity: el.style.opacity || "",
      filter: el.style.filter || "",
      borderRadius: el.style.borderRadius || "",
      clipPath: el.style.clipPath || "",
      color: el.style.color || "",
      backgroundColor: el.style.backgroundColor || "",
      transformOrigin: el.style.transformOrigin || "",
      hadExplicitClipPath: Boolean(el.style.clipPath),
    };
  }

  function restoreInlineStyles(el: HTMLElement, saved: KernelSavedInlineStyles): void {
    el.style.translate = saved.translate;
    el.style.scale = saved.scale;
    el.style.rotate = saved.rotate;
    el.style.opacity = saved.opacity;
    el.style.filter = saved.filter;
    el.style.borderRadius = saved.borderRadius;
    el.style.clipPath = saved.clipPath;
    el.style.color = saved.color;
    el.style.backgroundColor = saved.backgroundColor;
    el.style.transformOrigin = saved.transformOrigin;
  }

  function applyComposedStyles(
    el: HTMLElement,
    composed: ComposedChannelOutput,
    saved: KernelSavedInlineStyles
  ): void {
    // Strictly write CSS Individual Transform Properties; never touch `el.style.transform`.
    el.style.translate = composed.translate !== undefined ? composed.translate : saved.translate;
    el.style.scale = composed.scale !== undefined ? composed.scale : saved.scale;
    el.style.rotate = composed.rotate !== undefined ? composed.rotate : saved.rotate;
    el.style.opacity = composed.opacity !== undefined ? composed.opacity : saved.opacity;
    el.style.filter = composed.filter !== undefined ? composed.filter : saved.filter;
    el.style.borderRadius =
      composed.borderRadius !== undefined ? composed.borderRadius : saved.borderRadius;
    if (composed.clipPath !== undefined && !saved.hadExplicitClipPath) {
      el.style.clipPath = composed.clipPath;
    } else if (!saved.hadExplicitClipPath) {
      el.style.clipPath = "";
    }
    el.style.color = composed.color !== undefined ? composed.color : saved.color;
    el.style.backgroundColor =
      composed.backgroundColor !== undefined ? composed.backgroundColor : saved.backgroundColor;
    el.style.transformOrigin =
      composed.transformOrigin !== undefined ? composed.transformOrigin : saved.transformOrigin;
  }

  return {
    TIERS,
    clamp01,
    evalEase,
    evalTrack,
    resolveProgress,
    computeScrollProgress,
    composeRuns,
    captureInlineStyles,
    restoreInlineStyles,
    applyComposedStyles,
  };
}

export const MOTION_CORE_KERNEL: MotionCoreKernel = createMotionCoreKernel();

/**
 * Serializes `createMotionCoreKernel` into an immediately invoked vanilla JS expression
 * embedded directly inside exported Standalone HTML and Offline ZIP portfolios.
 */
export function serializeMotionCoreKernelSource(): string {
  return `(${createMotionCoreKernel.toString()})()`;
}
