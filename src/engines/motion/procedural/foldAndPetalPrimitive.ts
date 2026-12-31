import type {
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Poster Peel (`surface-fold`, `proc.poster-peel`) factory.
 *
 * Architectural gallery poster peeling cleanly back from a selectable corner:
 * exact half-plane fold geometry with unpeeled matte archival paper, cylindrical
 * curled underside reflection with subtle crease highlight, and grounded cast shadows
 * onto both the live revealed section and the unpeeled front sheet.
 *
 * IMPORTANT: Strictly self-contained (zero outer module value references) for
 * verbatim `.toString()` serialization into Standalone HTML / Offline ZIP exports.
 */
export function createPosterPeelPrimitive(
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
    const reducedMotion = Boolean(context.reducedMotion);

    const peelCorner = strParam(params, "peelCorner", "bottom-right");
    const paperRgb = math.parseHexRgb(strParam(params, "paperColor", "#EFECE6"), [239, 236, 230]);
    const backRgb = math.parseHexRgb(strParam(params, "backColor", "#DFDAD0"), [223, 218, 208]);
    const shadowStrength = math.clamp(numParam(params, "shadowStrength", 0.65), 0, 1);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function clipHalfPlane(
      poly: Array<[number, number]>,
      ux: number,
      uy: number,
      W: number,
      H: number,
      cVal: number,
      keepAbove: boolean
    ): Array<[number, number]> {
      const out: Array<[number, number]> = [];
      if (poly.length < 3) return out;
      const evalS = (pt: [number, number]) => (W - pt[0]) * ux + (H - pt[1]) * uy;

      let prev = poly[poly.length - 1];
      let prevS = evalS(prev);
      let prevIn = keepAbove ? prevS >= cVal : prevS <= cVal;

      for (let i = 0; i < poly.length; i += 1) {
        const curr = poly[i];
        const currS = evalS(curr);
        const currIn = keepAbove ? currS >= cVal : currS <= cVal;

        if (currIn !== prevIn) {
          const denom = currS - prevS;
          const t = Math.abs(denom) > 1e-6 ? (cVal - prevS) / denom : 0;
          out.push([prev[0] + (curr[0] - prev[0]) * t, prev[1] + (curr[1] - prev[1]) * t]);
        }
        if (currIn) {
          out.push(curr);
        }
        prev = curr;
        prevS = currS;
        prevIn = currIn;
      }

      return out.length >= 3 ? out : [];
    }

    function tracePoly(poly: Array<[number, number]>): void {
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i += 1) {
        ctx.lineTo(poly[i][0], poly[i][1]);
      }
      ctx.closePath();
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

      const [pr, pg, pb] = paperRgb;
      const [br, bg, bb] = backRgb;

      if (reducedMotion) {
        const a = 0.96 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + pr + "," + pg + "," + pb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      // Mirror canvas so canonical geometry always peels from bottom-right (W, H)
      if (peelCorner === "bottom-left") {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      } else if (peelCorner === "top-right") {
        ctx.translate(0, height);
        ctx.scale(1, -1);
      } else if (peelCorner === "top-left") {
        ctx.translate(width, height);
        ctx.scale(-1, -1);
      }

      const W = width;
      const H = height;
      const diag = Math.max(1, Math.hypot(W, H));
      // Aspect-balanced architectural peel axis pointing from (W, H) toward (0, 0)
      const rawUx = (W / diag) * 0.68 + 0.7071 * 0.32;
      const rawUy = (H / diag) * 0.68 + 0.7071 * 0.32;
      const uLen = Math.max(1e-5, Math.hypot(rawUx, rawUy));
      const ux = rawUx / uLen;
      const uy = rawUy / uLen;

      const sMax = W * ux + H * uy;
      const peelEase = math.easeInOutQuad(p);
      // Sweep crease slightly past opposite corner so flap exits cleanly by p=1
      const c = peelEase * (sMax * 1.05);
      const exitFade = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.1) : 1;

      const rectPoly: Array<[number, number]> = [
        [0, 0],
        [W, 0],
        [W, H],
        [0, H],
      ];

      const frontPoly = clipHalfPlane(rectPoly, ux, uy, W, H, c, true);
      const peeledPoly = clipHalfPlane(rectPoly, ux, uy, W, H, c, false);

      // Reflect peeled corner polygon cleanly across crease line `s(x, y) = c`
      const flapPoly: Array<[number, number]> = [];
      let maxFlapDist = 0;
      for (let i = 0; i < peeledPoly.length; i += 1) {
        const vx = peeledPoly[i][0];
        const vy = peeledPoly[i][1];
        const sVal = (W - vx) * ux + (H - vy) * uy;
        const dist = Math.max(0, c - sVal);
        if (dist > maxFlapDist) maxFlapDist = dist;
        flapPoly.push([vx - 2 * dist * ux, vy - 2 * dist * uy]);
      }

      // Crease anchor point along the main peel diagonal
      const creasePx = W - c * ux;
      const creasePy = H - c * uy;

      // 1. Soft cast shadow cast onto the revealed live section right along the peeled edge of the crease
      if (shadowStrength > 0.02 && peeledPoly.length >= 3 && frontPoly.length >= 3) {
        const revealedShadowW = Math.min(48, Math.max(12, maxFlapDist * 0.24));
        ctx.save();
        tracePoly(peeledPoly);
        ctx.clip();
        const sg = ctx.createLinearGradient(
          creasePx,
          creasePy,
          creasePx + ux * revealedShadowW,
          creasePy + uy * revealedShadowW
        );
        sg.addColorStop(0, "rgba(18, 16, 14, " + (0.28 * shadowStrength * exitFade).toFixed(3) + ")");
        sg.addColorStop(0.45, "rgba(18, 16, 14, " + (0.09 * shadowStrength * exitFade).toFixed(3) + ")");
        sg.addColorStop(1, "rgba(18, 16, 14, 0)");
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 2. Untouched archival gallery front poster sheet
      if (frontPoly.length >= 3) {
        ctx.save();
        tracePoly(frontPoly);
        const fg = ctx.createLinearGradient(0, 0, W, H);
        fg.addColorStop(
          0,
          "rgba(" +
            Math.min(255, pr + 6) +
            "," +
            Math.min(255, pg + 6) +
            "," +
            Math.min(255, pb + 5) +
            "," +
            exitFade.toFixed(3) +
            ")"
        );
        fg.addColorStop(
          1,
          "rgba(" +
            Math.max(0, pr - 8) +
            "," +
            Math.max(0, pg - 8) +
            "," +
            Math.max(0, pb - 7) +
            "," +
            exitFade.toFixed(3) +
            ")"
        );
        ctx.fillStyle = fg;
        ctx.fill();

        // Crisp hairline paper border
        ctx.strokeStyle = "rgba(32, 28, 24, " + (0.12 * exitFade).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();

        // 3. Soft drop shadow cast by the curled flap onto the unpeeled front poster
        if (shadowStrength > 0.02 && flapPoly.length >= 3 && maxFlapDist > 1) {
          ctx.clip();
          const dropSpan = Math.min(82, Math.max(14, maxFlapDist * 0.42));
          const fsg = ctx.createLinearGradient(
            creasePx,
            creasePy,
            creasePx - ux * (maxFlapDist + dropSpan * 0.65),
            creasePy - uy * (maxFlapDist + dropSpan * 0.65)
          );
          fsg.addColorStop(0, "rgba(16, 14, 12, " + (0.32 * shadowStrength * exitFade).toFixed(3) + ")");
          fsg.addColorStop(0.38, "rgba(16, 14, 12, " + (0.14 * shadowStrength * exitFade).toFixed(3) + ")");
          fsg.addColorStop(1, "rgba(16, 14, 12, 0)");
          ctx.save();
          ctx.translate(-ux * Math.min(18, maxFlapDist * 0.14), -uy * Math.min(18, maxFlapDist * 0.14));
          tracePoly(flapPoly);
          ctx.fillStyle = fsg;
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // 4. Folded-back curled paper underside flap with cylindrical paper-curl highlight & crisp edge
      if (flapPoly.length >= 3 && maxFlapDist > 0.8) {
        const curlDepth = Math.max(12, maxFlapDist * 1.05);
        ctx.save();
        tracePoly(flapPoly);

        const bgGrad = ctx.createLinearGradient(
          creasePx,
          creasePy,
          creasePx - ux * curlDepth,
          creasePy - uy * curlDepth
        );
        // Darkened hinge crease -> bright cylindrical curl crest -> tactile matte backColor -> shaded corner tip
        bgGrad.addColorStop(
          0,
          "rgba(" +
            Math.max(0, br - 30) +
            "," +
            Math.max(0, bg - 28) +
            "," +
            Math.max(0, bb - 26) +
            "," +
            exitFade.toFixed(3) +
            ")"
        );
        bgGrad.addColorStop(
          0.18,
          "rgba(" +
            Math.min(255, br + 22) +
            "," +
            Math.min(255, bg + 22) +
            "," +
            Math.min(255, bb + 20) +
            "," +
            exitFade.toFixed(3) +
            ")"
        );
        bgGrad.addColorStop(
          0.56,
          "rgba(" + br + "," + bg + "," + bb + "," + exitFade.toFixed(3) + ")"
        );
        bgGrad.addColorStop(
          1,
          "rgba(" +
            Math.max(0, br - 14) +
            "," +
            Math.max(0, bg - 14) +
            "," +
            Math.max(0, bb - 12) +
            "," +
            exitFade.toFixed(3) +
            ")"
        );
        ctx.fillStyle = bgGrad;
        ctx.fill();

        // Crisp paper cut edge around the folded flap
        ctx.strokeStyle = "rgba(28, 24, 20, " + (0.2 * exitFade).toFixed(3) + ")";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless surface-fold geometry
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.poster-peel",
    primitive: "surface-fold",
    createInstance,
  };
}

export const POSTER_PEEL_PRIMITIVE: ProceduralPrimitiveFactory =
  createPosterPeelPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializePosterPeelSource(): string {
  return `(${createPosterPeelPrimitive.toString()})`;
}

/**
 * Self-contained Petal Dispersion (`particle-ribbon`, `proc.petal-dispersion`).
 * Ambient Loop: Delicate translucent botanical petals drifting lazily across the
 * section in a 100% seamless periodic loop (zero teleporting at `p = 0 <-> 1`).
 */
export function createPetalDispersionPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  interface PetalParticle {
    u0: number;
    v0: number;
    cyclesY: number;
    cyclesX: number;
    swayAmp: number;
    swayFreq: number;
    flutterFreq: number;
    spinCycles: number;
    rot0: number;
    phase: number;
    size: number;
    shade: number;
    alphaScale: number;
  }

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

    const rawCount = Math.round(math.clamp(numParam(params, "petalCount", 16), 6, 24));
    const petalCount = device === "mobile" ? Math.min(10, rawCount) : rawCount;
    const petalRgb = math.parseHexRgb(strParam(params, "petalColor", "#E7C2B6"), [231, 194, 182]);
    const driftAngle = math.clamp(numParam(params, "driftAngle", 18), -45, 45);
    const baseOpacity = math.clamp(numParam(params, "opacity", 58), 15, 85) / 100;

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);
    let petals: PetalParticle[] = [];

    function buildPetals(): void {
      if (reducedMotion) {
        petals = [];
        return;
      }

      const rand = math.createPrng(seed ^ 0x7e7a1b05);
      const driftTan = Math.tan((driftAngle * Math.PI) / 180);
      const list: PetalParticle[] = [];

      for (let i = 0; i < petalCount; i += 1) {
        // Integer cycle counts ensure exact periodic wrap at p = 0 and p = 1 (zero seam!)
        const cyclesY = rand() < 0.72 ? 1 : 2;
        const approxDrift = driftTan * cyclesY;
        const cyclesX =
          Math.abs(approxDrift) < 0.25 ? 0 : approxDrift > 0 ? Math.max(1, Math.round(approxDrift)) : Math.min(-1, Math.round(approxDrift));

        list.push({
          u0: (i + 0.15 + rand() * 0.7) / petalCount,
          v0: rand(),
          cyclesY,
          cyclesX,
          swayAmp: 12 + rand() * 24,
          swayFreq: rand() < 0.5 ? 1 : 2,
          flutterFreq: rand() < 0.5 ? 2 : 3,
          spinCycles: (rand() < 0.5 ? -1 : 1) * (rand() < 0.65 ? 1 : 2),
          rot0: rand() * Math.PI * 2,
          phase: rand() * Math.PI * 2,
          size: 6.5 + rand() * 7.5,
          shade: (rand() - 0.5) * 26,
          alphaScale: 0.65 + rand() * 0.35,
        });
      }
      petals = list;
    }

    function render(rawProgress: number): void {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Ambient loop: clear no-op under reduced motion
      if (reducedMotion || petals.length === 0) {
        ctx.restore();
        return;
      }

      const raw = Number.isFinite(rawProgress) ? rawProgress : 0;
      const p = ((raw % 1) + 1) % 1;
      const twoPi = Math.PI * 2;
      const [pr, pg, pb] = petalRgb;

      const pad = 28;
      const spanW = width + pad * 2;
      const spanH = height + pad * 2;

      for (let i = 0; i < petals.length; i += 1) {
        const pt = petals[i];
        const vWrap = (((pt.v0 + p * pt.cyclesY) % 1) + 1) % 1;
        const uWrap = (((pt.u0 + p * pt.cyclesX) % 1) + 1) % 1;

        const sway = Math.sin(twoPi * pt.swayFreq * p + pt.phase) * pt.swayAmp;
        const x = uWrap * spanW - pad + sway;
        const y = vWrap * spanH - pad;

        // Soft edge fade inside overscan margins so petals enter/exit gracefully with zero pop
        const edgeFadeY =
          vWrap < 0.08 ? vWrap / 0.08 : vWrap > 0.92 ? (1 - vWrap) / 0.08 : 1;
        const edgeFadeX =
          uWrap < 0.05 ? uWrap / 0.05 : uWrap > 0.95 ? (1 - uWrap) / 0.05 : 1;
        const alpha = baseOpacity * pt.alphaScale * edgeFadeY * edgeFadeX;
        if (alpha <= 0.015) continue;

        const rot =
          pt.rot0 +
          Math.sin(twoPi * pt.swayFreq * p + pt.phase) * 0.62 * pt.spinCycles +
          Math.cos(twoPi * p + pt.phase) * 0.28;
        const flutter = Math.cos(twoPi * pt.flutterFreq * p + pt.phase * 1.3);
        const tiltY = (flutter >= 0 ? 1 : -1) * Math.max(0.24, Math.abs(flutter));

        const rC = Math.round(math.clamp(pr + pt.shade, 0, 255));
        const gC = Math.round(math.clamp(pg + pt.shade * 0.88, 0, 255));
        const bC = Math.round(math.clamp(pb + pt.shade * 0.82, 0, 255));
        const sz = pt.size;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(1, tiltY);

        // Organic asymmetric botanical petal silhouette with delicate notched apex
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.92);
        ctx.bezierCurveTo(-sz * 0.88, sz * 0.42, -sz * 0.82, -sz * 0.56, -sz * 0.14, -sz * 0.92);
        ctx.quadraticCurveTo(0, -sz * 0.72, sz * 0.14, -sz * 0.92);
        ctx.bezierCurveTo(sz * 0.82, -sz * 0.56, sz * 0.88, sz * 0.42, 0, sz * 0.92);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, sz, 0, -sz);
        grad.addColorStop(
          0,
          "rgba(" +
            Math.max(0, rC - 18) +
            "," +
            Math.max(0, gC - 22) +
            "," +
            Math.max(0, bC - 16) +
            "," +
            (alpha * 0.95).toFixed(3) +
            ")"
        );
        grad.addColorStop(
          0.65,
          "rgba(" + rC + "," + gC + "," + bC + "," + (alpha * 0.86).toFixed(3) + ")"
        );
        grad.addColorStop(
          1,
          "rgba(" +
            Math.min(255, rC + 20) +
            "," +
            Math.min(255, gC + 18) +
            "," +
            Math.min(255, bC + 16) +
            "," +
            (alpha * 0.72).toFixed(3) +
            ")"
        );
        ctx.fillStyle = grad;
        ctx.fill();

        // Subtle botanical central vein highlight
        ctx.strokeStyle = "rgba(255, 255, 255, " + (alpha * 0.34).toFixed(3) + ")";
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(0, sz * 0.72);
        ctx.quadraticCurveTo(sz * 0.08, 0, 0, -sz * 0.62);
        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      petals = [];
    }

    buildPetals();

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.petal-dispersion",
    primitive: "particle-ribbon",
    createInstance,
  };
}

export const PETAL_DISPERSION_PRIMITIVE: ProceduralPrimitiveFactory =
  createPetalDispersionPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializePetalDispersionSource(): string {
  return `(${createPetalDispersionPrimitive.toString()})`;
}
