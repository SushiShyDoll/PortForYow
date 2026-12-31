import type { ProceduralMathKernel } from "./types";

/**
 * Self-contained deterministic PRNG, 2D Perlin gradient fBm noise, color parsing,
 * and Sutherland-Hodgman polygon clipping kernel for procedural VFX primitives.
 *
 * IMPORTANT: Keep this function body strictly self-contained (zero outer module
 * value references) so it executes directly in Studio Preview AND serializes
 * verbatim into Standalone HTML / Offline ZIP exports via `.toString()`.
 */
export function createProceduralMathKernel(): ProceduralMathKernel {
  function clamp(n: number, min: number, max: number): number {
    if (typeof n !== "number" || !Number.isFinite(n)) return min;
    return n < min ? min : n > max ? max : n;
  }

  function clamp01(n: number): number {
    if (typeof n !== "number" || !Number.isFinite(n)) return 0;
    return n < 0 ? 0 : n > 1 ? 1 : n;
  }

  function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
  }

  function easeOutCubic(t: number): number {
    const u = 1 - clamp01(t);
    return 1 - u * u * u;
  }

  function easeInCubic(t: number): number {
    const u = clamp01(t);
    return u * u * u;
  }

  function easeInOutQuad(t: number): number {
    const u = clamp01(t);
    return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  }

  function createPrng(seed: number): () => number {
    let a = ((Math.floor(Number.isFinite(seed) ? seed : 42) >>> 0) || 1) >>> 0;
    return function next(): number {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createNoise2D(seed: number): {
    noise2D(x: number, y: number): number;
    fbm2D(x: number, y: number, octaves?: number, lacunarity?: number, gain?: number): number;
  } {
    const rand = createPrng(seed ^ 0x9e3779b9);
    const perm = new Uint8Array(512);
    const base = new Uint8Array(256);
    for (let i = 0; i < 256; i += 1) base[i] = i;
    for (let i = 255; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = base[i];
      base[i] = base[j];
      base[j] = tmp;
    }
    for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];

    // 8 balanced unit-length 2D gradients to avoid grid-axis bias
    const GX = [1, -1, 0, 0, 0.70710678, -0.70710678, 0.70710678, -0.70710678];
    const GY = [0, 0, 1, -1, 0.70710678, 0.70710678, -0.70710678, -0.70710678];

    function fade(t: number): number {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function gradDot(hash: number, dx: number, dy: number): number {
      const g = hash & 7;
      return GX[g] * dx + GY[g] * dy;
    }

    function noise2D(x: number, y: number): number {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const X = xi & 255;
      const Y = yi & 255;

      const u = fade(xf);
      const v = fade(yf);

      const aa = perm[perm[X] + Y];
      const ab = perm[perm[X] + Y + 1];
      const ba = perm[perm[X + 1] + Y];
      const bb = perm[perm[X + 1] + Y + 1];

      const x1 = lerp(gradDot(aa, xf, yf), gradDot(ba, xf - 1, yf), u);
      const x2 = lerp(gradDot(ab, xf, yf - 1), gradDot(bb, xf - 1, yf - 1), u);
      // Map approximate [-0.71, 0.71] Perlin gradient range cleanly to [0, 1]
      return clamp01(lerp(x1, x2, v) * 0.7 + 0.5);
    }

    function fbm2D(
      x: number,
      y: number,
      octaves = 4,
      lacunarity = 2.04,
      gain = 0.5
    ): number {
      const oct = Math.max(1, Math.min(6, Math.round(octaves)));
      let sum = 0;
      let amp = 1;
      let norm = 0;
      let px = x;
      let py = y;
      for (let i = 0; i < oct; i += 1) {
        sum += noise2D(px, py) * amp;
        norm += amp;
        amp *= gain;
        // 36.87-degree orthonormal rotation between octaves removes cardinal grid alignment
        const nx = (px * 0.8 - py * 0.6) * lacunarity + 17.31;
        const ny = (px * 0.6 + py * 0.8) * lacunarity + 9.17;
        px = nx;
        py = ny;
      }
      return norm > 0 ? clamp01(sum / norm) : 0.5;
    }

    return { noise2D, fbm2D };
  }

  function parseHexRgb(
    hex: string,
    fallback: [number, number, number]
  ): [number, number, number] {
    if (typeof hex !== "string") return [fallback[0], fallback[1], fallback[2]];
    const c = hex.trim();
    const m6 = c.match(/^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i);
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
    return [fallback[0], fallback[1], fallback[2]];
  }

  function clipPolygonToRect(
    poly: Array<[number, number]>,
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): Array<[number, number]> {
    let pts = poly;
    if (!pts || pts.length < 3) return [];

    // 4 half-planes: 0=left(x>=minX), 1=right(x<=maxX), 2=top(y>=minY), 3=bottom(y<=maxY)
    for (let edge = 0; edge < 4; edge += 1) {
      if (pts.length === 0) return [];
      const out: Array<[number, number]> = [];
      let prev = pts[pts.length - 1];
      let prevInside =
        edge === 0
          ? prev[0] >= minX
          : edge === 1
            ? prev[0] <= maxX
            : edge === 2
              ? prev[1] >= minY
              : prev[1] <= maxY;

      for (let i = 0; i < pts.length; i += 1) {
        const curr = pts[i];
        const currInside =
          edge === 0
            ? curr[0] >= minX
            : edge === 1
              ? curr[0] <= maxX
              : edge === 2
                ? curr[1] >= minY
                : curr[1] <= maxY;

        if (currInside !== prevInside) {
          const dx = curr[0] - prev[0];
          const dy = curr[1] - prev[1];
          let t = 0;
          if (edge === 0 && Math.abs(dx) > 1e-7) t = (minX - prev[0]) / dx;
          else if (edge === 1 && Math.abs(dx) > 1e-7) t = (maxX - prev[0]) / dx;
          else if (edge === 2 && Math.abs(dy) > 1e-7) t = (minY - prev[1]) / dy;
          else if (edge === 3 && Math.abs(dy) > 1e-7) t = (maxY - prev[1]) / dy;
          const ix = edge === 0 ? minX : edge === 1 ? maxX : prev[0] + dx * t;
          const iy = edge === 2 ? minY : edge === 3 ? maxY : prev[1] + dy * t;
          out.push([ix, iy]);
        }
        if (currInside) {
          out.push(curr);
        }
        prev = curr;
        prevInside = currInside;
      }
      pts = out;
    }

    return pts.length >= 3 ? pts : [];
  }

  function polygonCentroidAndArea(poly: Array<[number, number]>): {
    cx: number;
    cy: number;
    area: number;
  } {
    const n = poly.length;
    if (n < 3) return { cx: 0, cy: 0, area: 0 };
    let twiceArea = 0;
    let cxAcc = 0;
    let cyAcc = 0;
    for (let i = 0; i < n; i += 1) {
      const a = poly[i];
      const b = poly[(i + 1) % n];
      const cross = a[0] * b[1] - b[0] * a[1];
      twiceArea += cross;
      cxAcc += (a[0] + b[0]) * cross;
      cyAcc += (a[1] + b[1]) * cross;
    }
    const area = Math.abs(twiceArea) * 0.5;
    if (Math.abs(twiceArea) < 1e-5) {
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < n; i += 1) {
        sx += poly[i][0];
        sy += poly[i][1];
      }
      return { cx: sx / n, cy: sy / n, area: 0 };
    }
    const inv = 1 / (3 * twiceArea);
    return { cx: cxAcc * inv, cy: cyAcc * inv, area };
  }

  return {
    clamp,
    clamp01,
    lerp,
    easeOutCubic,
    easeInCubic,
    easeInOutQuad,
    createPrng,
    createNoise2D,
    parseHexRgb,
    clipPolygonToRect,
    polygonCentroidAndArea,
  };
}

export const PROCEDURAL_MATH_KERNEL: ProceduralMathKernel = createProceduralMathKernel();

/**
 * Serializes `createProceduralMathKernel` into a self-contained vanilla JS IIFE
 * for Standalone HTML / Offline ZIP export parity.
 */
export function serializeProceduralMathKernelSource(): string {
  return `(${createProceduralMathKernel.toString()})()`;
}
