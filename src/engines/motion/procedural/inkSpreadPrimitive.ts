import type {
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Ink Spreading Reveal (`noise-erosion`, `proc.ink-spread`) factory.
 *
 * Sumi-e archival ink veil receding organically outward from `(originX%, originY%)`
 * with crisp sumi-e capillary rings, delicate wet-ink feathering, and subtle
 * brush-wash pigment grain on an adaptive offscreen `Uint32Array` buffer
 * (`<= 96k` cells desktop, `<= 42k` mobile).
 *
 * IMPORTANT: Strictly self-contained (zero outer module value references) for
 * verbatim `.toString()` serialization into Standalone HTML / Offline ZIP exports.
 */
export function createInkSpreadPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  function numParam(params: ProceduralParamMap, key: string, fallback: number): number {
    const v = params[key];
    return typeof v === "number" && Number.isFinite(v) ? v : fallback;
  }

  function strParam(params: ProceduralParamMap, key: string, fallback: string): string {
    const v = params[key];
    return typeof v === "string" && v.trim() ? v.trim() : fallback;
  }

  function createInstance(context: ProceduralEffectContext): ProceduralEffectInstance {
    const ctx = context.ctx;
    const params = context.params || {};
    const device = context.device;
    const seed = context.seed;
    const reducedMotion = Boolean(context.reducedMotion);

    const inkRgb = math.parseHexRgb(strParam(params, "inkColor", "#171A1E"), [23, 26, 30]);
    const edgeRgb = math.parseHexRgb(strParam(params, "edgeTint", "#4E7276"), [78, 114, 118]);
    const originXNorm = math.clamp(numParam(params, "originX", 50), 0, 100) / 100;
    const originYNorm = math.clamp(numParam(params, "originY", 50), 0, 100) / 100;
    const irregularity = math.clamp(numParam(params, "irregularity", 0.7), 0.1, 1);
    const bleedSoftness = math.clamp(numParam(params, "bleedSoftness", 0.45), 0, 1);

    const isLittleEndian =
      new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;

    function packRgba(r: number, g: number, b: number, a: number): number {
      const cr = r < 0 ? 0 : r > 255 ? 255 : r | 0;
      const cg = g < 0 ? 0 : g > 255 ? 255 : g | 0;
      const cb = b < 0 ? 0 : b > 255 ? 255 : b | 0;
      const ca = a < 0 ? 0 : a > 255 ? 255 : a | 0;
      return isLittleEndian
        ? ((ca << 24) | (cb << 16) | (cg << 8) | cr) >>> 0
        : ((cr << 24) | (cg << 16) | (cb << 8) | ca) >>> 0;
    }

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    let simW = 160;
    let simH = 120;
    let spreadField: Float32Array | null = null;
    let washField: Uint8Array | null = null;
    let capillaryField: Uint8Array | null = null;
    let offCanvas: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let imageData: ImageData | null = null;
    let buf32: Uint32Array | null = null;

    function buildFields(): void {
      if (reducedMotion || typeof document === "undefined") {
        spreadField = null;
        washField = null;
        capillaryField = null;
        return;
      }

      const maxCells = device === "mobile" ? 42_000 : 96_000;
      const aspect = Math.max(0.25, Math.min(4.5, width / Math.max(1, height)));
      const rawH = Math.sqrt(maxCells / aspect);
      const rawW = rawH * aspect;
      simW = Math.round(math.clamp(rawW, 104, Math.min(440, Math.max(104, Math.round(width)))));
      simH = Math.round(math.clamp(rawH, 72, Math.min(380, Math.max(72, Math.round(height)))));
      if (simW * simH > maxCells) {
        const shrink = Math.sqrt(maxCells / (simW * simH));
        simW = Math.max(72, Math.floor(simW * shrink));
        simH = Math.max(56, Math.floor(simH * shrink));
      }

      const total = simW * simH;
      const sField = new Float32Array(total);
      const wField = new Uint8Array(total);
      const cField = new Uint8Array(total);

      const lobeNoise = math.createNoise2D(seed ^ 0x3a61f09b);
      const capNoise = math.createNoise2D(seed ^ 0x6c82d41e);

      const aspectNorm = Math.min(2.2, Math.max(0.55, aspect));
      const freqX = 3.6 * Math.min(1.8, Math.max(0.75, aspect));
      const freqY = 3.6 * Math.min(1.8, Math.max(0.75, 1 / aspect));
      const irregWeight = 0.12 + irregularity * 0.36;
      const ox = originXNorm;
      const oy = originYNorm;

      let minRaw = Infinity;
      let maxRaw = -Infinity;

      for (let iy = 0; iy < simH; iy += 1) {
        const v = simH > 1 ? iy / (simH - 1) : 0;
        for (let ix = 0; ix < simW; ix += 1) {
          const u = simW > 1 ? ix / (simW - 1) : 0;
          const idx = iy * simW + ix;

          const radial = Math.hypot((u - ox) * aspectNorm, v - oy);
          // Domain-warped organic sumi-e ink lobes + fine washi capillary tendrils
          const wx = lobeNoise.fbm2D(u * freqX * 0.72 + 3.4, v * freqY * 0.72 + 1.9, 2);
          const wy = lobeNoise.fbm2D(u * freqX * 0.72 + 10.2, v * freqY * 0.72 + 6.7, 2);
          const nLobe = lobeNoise.fbm2D(
            u * freqX + (wx - 0.5) * 0.75,
            v * freqY + (wy - 0.5) * 0.75,
            3,
            2.04,
            0.52
          );
          const nCapillary = capNoise.fbm2D(u * freqX * 4.4, v * freqY * 4.4, 3, 2.12, 0.5);
          const noiseMix = nLobe * 0.68 + nCapillary * 0.32;

          const raw = radial * (1 - irregWeight) + noiseMix * irregWeight;
          sField[idx] = raw;
          if (raw < minRaw) minRaw = raw;
          if (raw > maxRaw) maxRaw = raw;

          // Subtle organic brush-wash pigment depth
          const wash = lobeNoise.noise2D(u * 14 + 2.1, v * 14 + 5.7);
          const paperGrain = capNoise.noise2D(u * 62, v * 62);
          wField[idx] = Math.round(
            math.clamp(128 + (wash - 0.5) * 52 + (paperGrain - 0.5) * 24, 0, 255)
          );
          cField[idx] = Math.round(nCapillary * 255);
        }
      }

      const invRange = 1 / Math.max(1e-5, maxRaw - minRaw);
      for (let i = 0; i < total; i += 1) {
        sField[i] = math.clamp01((sField[i] - minRaw) * invRange);
      }

      spreadField = sField;
      washField = wField;
      capillaryField = cField;

      if (!offCanvas) {
        offCanvas = document.createElement("canvas");
      }
      offCanvas.width = simW;
      offCanvas.height = simH;
      offCtx = offCanvas.getContext("2d");
      if (offCtx) {
        imageData = offCtx.createImageData(simW, simH);
        buf32 = new Uint32Array(imageData.data.buffer);
      } else {
        imageData = null;
        buf32 = null;
      }
    }

    function render(rawProgress: number): void {
      const p = math.clamp01(rawProgress);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p >= 0.996) {
        ctx.restore();
        return;
      }

      const [ir, ig, ib] = inkRgb;
      const [er, eg, eb] = edgeRgb;

      if (
        reducedMotion ||
        !spreadField ||
        !washField ||
        !capillaryField ||
        !offCanvas ||
        !offCtx ||
        !imageData ||
        !buf32
      ) {
        const a = 0.95 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + ir + "," + ig + "," + ib + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      // Crisp pixel-calibrated sumi-e capillary rings & wet-ink feathering (never muddy blobs)
      const diagPx = Math.max(260, Math.hypot(width, height) * 0.65);
      const pxUnit = 1 / diagPx;
      const featherW = math.clamp((2.5 + bleedSoftness * 7.5) * pxUnit, 0.002, 0.024);
      const tideRingW = featherW + math.clamp((4.0 + bleedSoftness * 4.5) * pxUnit, 0.003, 0.022);
      const haloW = tideRingW + math.clamp((7.0 + bleedSoftness * 6.0) * pxUnit, 0.005, 0.032);

      const effP = math.easeOutCubic(p);
      const threshold = -haloW * 1.04 + effP * (1.04 + haloW * 1.04);

      const invFeather = 1 / Math.max(1e-5, featherW);
      const invTide = 1 / Math.max(1e-5, tideRingW - featherW);
      const invHalo = 1 / Math.max(1e-5, haloW - tideRingW);
      const total = simW * simH;

      for (let i = 0; i < total; i += 1) {
        const d = spreadField[i] - threshold;

        // Band 1: Revealed underlying section
        if (d <= 0) {
          buf32[i] = 0;
          continue;
        }

        const washDelta = (washField[i] - 128) * 0.14;

        // Band 4: Deep matte sumi-e pigment veil (fast path)
        if (d > haloW) {
          buf32[i] = packRgba(ir + washDelta, ig + washDelta, ib + washDelta * 1.05, 250);
          continue;
        }

        const cap = capillaryField[i] / 255;

        // Band 3: Subtle outer capillary pigment halo transitioning into matte sumi-e veil
        if (d > tideRingW) {
          const u = (d - tideRingW) * invHalo;
          const blend = u * (2 - u);
          const r = er * 0.48 + (ir - er * 0.48) * blend + washDelta;
          const g = eg * 0.48 + (ig - eg * 0.48) * blend + washDelta;
          const b = eb * 0.48 + (ib - eb * 0.48) * blend + washDelta;
          buf32[i] = packRgba(r, g, b, 250);
          continue;
        }

        // Band 2: Crisp sumi-e "coffee-ring" concentrated pigment tide line
        if (d > featherW) {
          const u = (d - featherW) * invTide;
          // Slight dark-slate/edgeTint pooling ridge characteristic of wet sumi-e on washi
          const ridge = Math.sin(u * Math.PI);
          const tintMix = 0.42 + 0.34 * ridge * (0.6 + 0.4 * cap);
          const r = ir * (1 - tintMix) + er * tintMix - ridge * 10;
          const g = ig * (1 - tintMix) + eg * tintMix - ridge * 8;
          const b = ib * (1 - tintMix) + eb * tintMix - ridge * 6;
          buf32[i] = packRgba(r, g, b, 248);
          continue;
        }

        // Band 1b: Delicate wet-ink capillary feathering right along the receding edge
        const u = d * invFeather;
        const alphaCurve = Math.pow(u, 0.72) * (0.82 + 0.18 * cap);
        const a = Math.round(math.clamp01(alphaCurve) * 242);
        const r = er * (0.85 + 0.15 * cap);
        const g = eg * (0.85 + 0.15 * cap);
        const b = eb * (0.85 + 0.15 * cap);
        buf32[i] = packRgba(r, g, b, a);
      }

      offCtx.putImageData(imageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offCanvas, 0, 0, width, height);
      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
      buildFields();
    }

    function destroy(): void {
      spreadField = null;
      washField = null;
      capillaryField = null;
      imageData = null;
      buf32 = null;
      offCtx = null;
      offCanvas = null;
    }

    buildFields();

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.ink-spread",
    primitive: "noise-erosion",
    createInstance,
  };
}

export const INK_SPREAD_PRIMITIVE: ProceduralPrimitiveFactory =
  createInkSpreadPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeInkSpreadSource(): string {
  return `(${createInkSpreadPrimitive.toString()})`;
}
