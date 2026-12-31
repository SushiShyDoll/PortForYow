import type {
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Circular Iris Reveal (`clip-mask`, `proc.circular-iris`) factory.
 *
 * Matte editorial veil pierced cleanly by an expanding circular aperture using
 * even-odd winding, accented by a razor-thin metallic/brass aperture hairline ring.
 *
 * IMPORTANT: Strictly self-contained (zero outer module value references) for
 * verbatim `.toString()` serialization into Standalone HTML / Offline ZIP exports.
 */
export function createCircularIrisPrimitive(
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

    const veilRgb = math.parseHexRgb(strParam(params, "veilColor", "#141413"), [20, 20, 19]);
    const ringRgb = math.parseHexRgb(strParam(params, "ringColor", "#C8B08A"), [200, 176, 138]);
    const baseOpacity = math.clamp(numParam(params, "opacity", 94), 30, 100) / 100;
    const originXNorm = math.clamp(numParam(params, "originX", 50), 0, 100) / 100;
    const originYNorm = math.clamp(numParam(params, "originY", 50), 0, 100) / 100;
    const ringWidth = math.clamp(numParam(params, "ringWidth", 1.5), 0, 6);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function render(rawProgress: number): void {
      const p = math.clamp01(rawProgress);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p >= 0.996) {
        ctx.restore();
        return;
      }

      const [vr, vg, vb] = veilRgb;

      if (reducedMotion) {
        const a = baseOpacity * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + vr + "," + vg + "," + vb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      const ox = width * originXNorm;
      const oy = height * originYNorm;
      const maxR =
        Math.max(
          Math.hypot(ox, oy),
          Math.hypot(width - ox, oy),
          Math.hypot(ox, height - oy),
          Math.hypot(width - ox, height - oy)
        ) * 1.04;

      const openP = Math.pow(math.easeInOutQuad(p), 0.94);
      const radius = openP * maxR;
      const veilAlpha = p > 0.88 ? baseOpacity * (1 - (p - 0.88) / 0.12) : baseOpacity;

      // Subtle architectural tonal matte veil with even-odd circular aperture cutout
      const veilGrad = ctx.createRadialGradient(ox, oy, Math.max(4, radius * 0.6), ox, oy, maxR);
      veilGrad.addColorStop(
        0,
        "rgba(" +
          Math.min(255, vr + 10) +
          "," +
          Math.min(255, vg + 10) +
          "," +
          Math.min(255, vb + 9) +
          "," +
          veilAlpha.toFixed(3) +
          ")"
      );
      veilGrad.addColorStop(
        1,
        "rgba(" +
          Math.max(0, vr - 6) +
          "," +
          Math.max(0, vg - 6) +
          "," +
          Math.max(0, vb - 6) +
          "," +
          veilAlpha.toFixed(3) +
          ")"
      );

      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      if (radius > 0.5) {
        ctx.moveTo(ox + radius, oy);
        ctx.arc(ox, oy, radius, 0, Math.PI * 2, false);
      }
      ctx.fillStyle = veilGrad;
      ctx.fill("evenodd");

      // Razor-thin luxury metallic brass aperture hairline + delicate outer concentric accent
      if (ringWidth > 0.05 && radius > 2 && radius < maxR * 0.99) {
        const ringAlpha =
          (p < 0.08 ? p / 0.08 : p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 1) * 0.92;
        if (ringAlpha > 0.01) {
          const [rr, rg, rb] = ringRgb;
          // Subtle inner contact rim grounding the aperture against light/dark surfaces
          ctx.strokeStyle = "rgba(0, 0, 0, " + (ringAlpha * 0.24).toFixed(3) + ")";
          ctx.lineWidth = ringWidth + 1.4;
          ctx.beginPath();
          ctx.arc(ox, oy, radius + 0.6, 0, Math.PI * 2);
          ctx.stroke();

          // Primary metallic hairline ring
          ctx.strokeStyle = "rgba(" + rr + "," + rg + "," + rb + "," + ringAlpha.toFixed(3) + ")";
          ctx.lineWidth = ringWidth;
          ctx.beginPath();
          ctx.arc(ox, oy, radius, 0, Math.PI * 2);
          ctx.stroke();

          // Delicate outer secondary horology hairline
          if (radius > 24) {
            ctx.strokeStyle =
              "rgba(" + rr + "," + rg + "," + rb + "," + (ringAlpha * 0.28).toFixed(3) + ")";
            ctx.lineWidth = Math.max(0.65, ringWidth * 0.5);
            ctx.beginPath();
            ctx.arc(ox, oy, radius + 5.5, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless geometry; nothing to dispose
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.circular-iris",
    primitive: "clip-mask",
    createInstance,
  };
}

export const CIRCULAR_IRIS_PRIMITIVE: ProceduralPrimitiveFactory =
  createCircularIrisPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeCircularIrisSource(): string {
  return `(${createCircularIrisPrimitive.toString()})`;
}

/**
 * Self-contained Manga Panel Wipe (`clip-mask`, `proc.manga-panel-wipe`) factory.
 *
 * Crisp multi-panel diagonal manga gutter slats snapping open sequentially with
 * bold graphic ink borders and subtle diagonal speed-tone hatching.
 */
export function createMangaPanelWipePrimitive(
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

    const panelCount = Math.round(math.clamp(numParam(params, "panelCount", 4), 3, 7));
    const angleDeg = math.clamp(numParam(params, "angleDeg", -10), -25, 25);
    const inkRgb = math.parseHexRgb(strParam(params, "inkColor", "#111318"), [17, 19, 24]);
    const paperRgb = math.parseHexRgb(strParam(params, "paperTint", "#F6F4EF"), [246, 244, 239]);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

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
      const [ir, ig, ib] = inkRgb;

      if (reducedMotion) {
        const a = 0.94 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + pr + "," + pg + "," + pb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      const tanA = Math.tan((angleDeg * Math.PI) / 180);
      const skewX = tanA * height;
      const overscan = Math.abs(skewX) + 12;
      const totalSpan = width + overscan * 2;
      const slatW = totalSpan / panelCount;
      const staggerSpan = 0.44;
      const panelDur = 1 - staggerSpan;

      for (let i = 0; i < panelCount; i += 1) {
        const startT = panelCount > 1 ? (i / (panelCount - 1)) * staggerSpan : 0;
        const localP = math.clamp01((p - startT) / Math.max(0.18, panelDur));
        if (localP >= 0.995) continue;

        const openP = math.easeOutCubic(localP);
        // Slat snaps closed-to-open along its width, alternating direction slightly for kinetic manga energy
        const remFrac = 1 - openP;
        const baseLeft = -overscan + i * slatW;
        const slideFromRight = i % 2 === 1;
        const curW = slatW * remFrac;
        const xLeft = slideFromRight ? baseLeft + slatW - curW : baseLeft;
        const xRight = xLeft + curW;

        // Top edge shifted by -skewX*0.5, bottom edge by +skewX*0.5
        const halfSkew = skewX * 0.5;
        const tlX = xLeft - halfSkew;
        const trX = xRight - halfSkew;
        const brX = xRight + halfSkew;
        const blX = xLeft + halfSkew;

        const panelAlpha = localP > 0.86 ? 1 - (localP - 0.86) / 0.14 : 1;

        // Subtle crisp graphic drop shadow cast onto revealed content behind moving gutter edge
        if (openP > 0.02) {
          const shOff = slideFromRight ? -6 : 6;
          ctx.fillStyle = "rgba(" + ir + "," + ig + "," + ib + "," + (0.14 * panelAlpha).toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(tlX + shOff, -2);
          ctx.lineTo(trX + shOff, -2);
          ctx.lineTo(brX + shOff, height + 2);
          ctx.lineTo(blX + shOff, height + 2);
          ctx.closePath();
          ctx.fill();
        }

        // Main manga paper panel body
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(tlX, -2);
        ctx.lineTo(trX, -2);
        ctx.lineTo(brX, height + 2);
        ctx.lineTo(blX, height + 2);
        ctx.closePath();

        // Slight per-panel archival paper shade contrast
        const shade = i % 2 === 0 ? 0 : -6;
        ctx.fillStyle =
          "rgba(" +
          Math.max(0, pr + shade) +
          "," +
          Math.max(0, pg + shade) +
          "," +
          Math.max(0, pb + shade) +
          "," +
          panelAlpha.toFixed(3) +
          ")";
        ctx.fill();

        // Crisp subtle manga speed-tone diagonal hatching clipped strictly inside panel
        if (curW > 14) {
          ctx.save();
          ctx.clip();
          ctx.strokeStyle =
            "rgba(" + ir + "," + ig + "," + ib + "," + (0.075 * panelAlpha).toFixed(3) + ")";
          ctx.lineWidth = 1;
          const hatchStep = 14;
          const minX = Math.min(tlX, blX) - height * 0.25;
          const maxX = Math.max(trX, brX) + height * 0.25;
          ctx.beginPath();
          for (let hx = minX; hx <= maxX; hx += hatchStep) {
            ctx.moveTo(hx, 0);
            ctx.lineTo(hx + height * 0.22, height);
          }
          ctx.stroke();

          // Crisp bold manga ink frame margin lines along panel interior edges
          ctx.strokeStyle =
            "rgba(" + ir + "," + ig + "," + ib + "," + (0.9 * panelAlpha).toFixed(3) + ")";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(tlX, -2);
          ctx.lineTo(blX, height + 2);
          ctx.moveTo(trX, -2);
          ctx.lineTo(brX, height + 2);
          ctx.stroke();
          ctx.restore();
        } else {
          // Thin ink leading edge as panel snaps out
          ctx.strokeStyle =
            "rgba(" + ir + "," + ig + "," + ib + "," + (0.85 * panelAlpha).toFixed(3) + ")";
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }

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
      // Stateless geometry; nothing to dispose
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.manga-panel-wipe",
    primitive: "clip-mask",
    createInstance,
  };
}

export const MANGA_PANEL_WIPE_PRIMITIVE: ProceduralPrimitiveFactory =
  createMangaPanelWipePrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeMangaPanelWipeSource(): string {
  return `(${createMangaPanelWipePrimitive.toString()})`;
}

/**
 * Self-contained Sword Slash Reveal (`clip-mask`, `proc.sword-slash`) factory.
 *
 * Phase 1 (`0..0.28`): Razor-crisp tapered katana glint races across the veil
 * along the diagonal cut line.
 * Phase 2 (`0.28..1`): Upper & lower severed halves shear apart cleanly with
 * beveled steel cut edges and fine steel glint sparks.
 */
export function createSwordSlashPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  interface SteelSpark {
    lineT: number;
    vx: number;
    vy: number;
    len: number;
    phase: number;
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
    const seed = context.seed;
    const device = context.device;
    const reducedMotion = Boolean(context.reducedMotion);

    const slashAngle = math.clamp(numParam(params, "slashAngle", -24), -45, 45);
    const originXNorm = math.clamp(numParam(params, "originX", 50), 0, 100) / 100;
    const originYNorm = math.clamp(numParam(params, "originY", 50), 0, 100) / 100;
    const veilRgb = math.parseHexRgb(strParam(params, "veilColor", "#121417"), [18, 20, 23]);
    const flashRgb = math.parseHexRgb(strParam(params, "flashColor", "#FFFFFF"), [255, 255, 255]);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    let upperPoly: Array<[number, number]> = [];
    let lowerPoly: Array<[number, number]> = [];
    let cutStart: [number, number] = [0, 0];
    let cutEnd: [number, number] = [1, 0];
    let tx = 1;
    let ty = 0;
    let nx = 0;
    let ny = 1;
    let sparks: SteelSpark[] = [];

    function buildGeometry(): void {
      const W = width;
      const H = height;
      const ox = W * originXNorm;
      const oy = H * originYNorm;
      const rad = (slashAngle * Math.PI) / 180;
      tx = Math.cos(rad);
      ty = Math.sin(rad);
      // Normal pointing toward lower-right side of slash
      nx = -ty;
      ny = tx;

      const span = Math.hypot(W, H) * 1.4;
      const pA: [number, number] = [ox - tx * span, oy - ty * span];
      const pB: [number, number] = [ox + tx * span, oy + ty * span];

      const upperHalfRaw: Array<[number, number]> = [
        pA,
        pB,
        [pB[0] - nx * span, pB[1] - ny * span],
        [pA[0] - nx * span, pA[1] - ny * span],
      ];
      const lowerHalfRaw: Array<[number, number]> = [
        pA,
        pB,
        [pB[0] + nx * span, pB[1] + ny * span],
        [pA[0] + nx * span, pA[1] + ny * span],
      ];

      upperPoly = math.clipPolygonToRect(upperHalfRaw, 0, 0, W, H);
      lowerPoly = math.clipPolygonToRect(lowerHalfRaw, 0, 0, W, H);

      // Find exact visible entry/exit points of the cut line across [0, W] x [0, H]
      const hits: Array<[number, number, number]> = [];
      function tryT(tVal: number): void {
        const hx = ox + tx * tVal;
        const hy = oy + ty * tVal;
        if (hx >= -0.5 && hx <= W + 0.5 && hy >= -0.5 && hy <= H + 0.5) {
          hits.push([tVal, math.clamp(hx, 0, W), math.clamp(hy, 0, H)]);
        }
      }
      if (Math.abs(tx) > 1e-5) {
        tryT((0 - ox) / tx);
        tryT((W - ox) / tx);
      }
      if (Math.abs(ty) > 1e-5) {
        tryT((0 - oy) / ty);
        tryT((H - oy) / ty);
      }
      hits.sort((a, b) => a[0] - b[0]);
      if (hits.length >= 2) {
        cutStart = [hits[0][1], hits[0][2]];
        cutEnd = [hits[hits.length - 1][1], hits[hits.length - 1][2]];
      } else {
        cutStart = [0, oy];
        cutEnd = [W, oy];
      }

      const rand = math.createPrng((seed ^ 0x50d51a54) + Math.round(W) * 11);
      const count = device === "mobile" ? 9 : 16;
      const list: SteelSpark[] = [];
      for (let i = 0; i < count; i += 1) {
        const side = i % 2 === 0 ? 1 : -1;
        const spd = 28 + rand() * 78;
        list.push({
          lineT: 0.08 + (i / Math.max(1, count - 1)) * 0.84 + (rand() - 0.5) * 0.06,
          vx: (nx * side * 0.72 + tx * (0.2 + rand() * 0.6)) * spd,
          vy: (ny * side * 0.72 + ty * (0.2 + rand() * 0.6)) * spd,
          len: 5 + rand() * 11,
          phase: rand() * Math.PI * 2,
        });
      }
      sparks = list;
    }

    function fillPoly(poly: Array<[number, number]>): void {
      if (poly.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i += 1) {
        ctx.lineTo(poly[i][0], poly[i][1]);
      }
      ctx.closePath();
      ctx.fill();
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

      const [vr, vg, vb] = veilRgb;
      const [fr, fg, fb] = flashRgb;

      if (reducedMotion) {
        const a = 0.95 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + vr + "," + vg + "," + vb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      const phase1End = 0.28;

      if (p <= phase1End) {
        // Intact matte editorial dark veil
        const vgGrad = ctx.createLinearGradient(0, 0, width, height);
        vgGrad.addColorStop(
          0,
          "rgba(" + Math.min(255, vr + 10) + "," + Math.min(255, vg + 10) + "," + Math.min(255, vb + 12) + ",0.96)"
        );
        vgGrad.addColorStop(1, "rgba(" + vr + "," + vg + "," + vb + ",0.97)");
        ctx.fillStyle = vgGrad;
        ctx.fillRect(0, 0, width, height);

        // Razor-crisp tapered specular katana flash racing across the diagonal cut line
        if (p > 0.01) {
          const bp = math.easeOutCubic(p / phase1End);
          const cx0 = cutStart[0];
          const cy0 = cutStart[1];
          const cdx = cutEnd[0] - cx0;
          const cdy = cutEnd[1] - cy0;
          const tipX = cx0 + cdx * bp;
          const tipY = cy0 + cdy * bp;
          const tailStart = Math.max(0, bp - 0.72);
          const tailX = cx0 + cdx * tailStart;
          const tailY = cy0 + cdy * tailStart;

          // Subtle steel-blue outer refraction filament
          ctx.strokeStyle = "rgba(186, 224, 255, " + (0.52 * (0.5 + 0.5 * bp)).toFixed(3) + ")";
          ctx.lineWidth = 4.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(tipX, tipY);
          ctx.stroke();

          // Tapered diamond specular blade core
          const midX = tailX + (tipX - tailX) * 0.76;
          const midY = tailY + (tipY - tailY) * 0.76;
          const halfThick = 2.6 * (0.65 + 0.35 * Math.sin(bp * Math.PI));
          ctx.fillStyle = "rgba(" + fr + "," + fg + "," + fb + ",0.98)";
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(midX + nx * halfThick, midY + ny * halfThick);
          ctx.lineTo(tipX, tipY);
          ctx.lineTo(midX - nx * halfThick, midY - ny * halfThick);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
        return;
      }

      // Phase 2: Upper & lower severed halves shear apart cleanly with beveled steel cut edge
      const sp = math.clamp01((p - phase1End) / (1 - phase1End));
      const shearEase = math.easeOutCubic(sp);
      const maxSep = Math.hypot(width, height) * 0.58;
      const sepDist = shearEase * maxSep;
      const slideDist = shearEase * Math.min(width, height) * 0.14;
      const halfAlpha = sp > 0.72 ? Math.max(0, 1 - (sp - 0.72) / 0.28) : 1;

      if (halfAlpha > 0.008) {
        const halfFill = "rgba(" + vr + "," + vg + "," + vb + "," + (0.96 * halfAlpha).toFixed(3) + ")";
        const shadowFill = "rgba(0, 0, 0, " + (0.2 * halfAlpha).toFixed(3) + ")";
        const bevelStroke = "rgba(" + fr + "," + fg + "," + fb + "," + (0.85 * halfAlpha).toFixed(3) + ")";

        // Upper half shears toward (-nx, -ny) + subtle forward slip along (+tx, +ty)
        const uOffX = -nx * sepDist + tx * slideDist;
        const uOffY = -ny * sepDist + ty * slideDist;
        if (upperPoly.length >= 3) {
          ctx.save();
          ctx.translate(uOffX + nx * 6, uOffY + ny * 8);
          ctx.fillStyle = shadowFill;
          fillPoly(upperPoly);
          ctx.restore();

          ctx.save();
          ctx.translate(uOffX, uOffY);
          ctx.fillStyle = halfFill;
          fillPoly(upperPoly);
          // Crisp severed specular blade edge
          ctx.strokeStyle = bevelStroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cutStart[0], cutStart[1]);
          ctx.lineTo(cutEnd[0], cutEnd[1]);
          ctx.stroke();
          ctx.restore();
        }

        // Lower half shears oppositely toward (+nx, +ny) + subtle counter-slip along (-tx, -ty)
        const lOffX = nx * sepDist - tx * slideDist;
        const lOffY = ny * sepDist - ty * slideDist;
        if (lowerPoly.length >= 3) {
          ctx.save();
          ctx.translate(lOffX - nx * 4, lOffY + ny * 8);
          ctx.fillStyle = shadowFill;
          fillPoly(lowerPoly);
          ctx.restore();

          ctx.save();
          ctx.translate(lOffX, lOffY);
          ctx.fillStyle = halfFill;
          fillPoly(lowerPoly);
          ctx.strokeStyle = bevelStroke;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cutStart[0], cutStart[1]);
          ctx.lineTo(cutEnd[0], cutEnd[1]);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Fine steel glint sparks flashing along the diagonal severance line
      if (sp < 0.56) {
        const sparkT = sp / 0.56;
        const sparkAlphaBase = (1 - math.easeInCubic(sparkT)) * 0.92;
        if (sparkAlphaBase > 0.02) {
          ctx.save();
          ctx.lineCap = "round";
          for (let i = 0; i < sparks.length; i += 1) {
            const sk = sparks[i];
            const bx = cutStart[0] + (cutEnd[0] - cutStart[0]) * sk.lineT;
            const by = cutStart[1] + (cutEnd[1] - cutStart[1]) * sk.lineT;
            const drag = sparkT * (1.2 - 0.3 * sparkT);
            const sx = bx + sk.vx * drag;
            const sy = by + sk.vy * drag;
            const twinkle = 0.55 + 0.45 * Math.abs(Math.sin(sparkT * 12 + sk.phase));
            const a = sparkAlphaBase * twinkle;
            const len = sk.len * (1 - sparkT * 0.55);
            const vLen = Math.max(1, Math.hypot(sk.vx, sk.vy));
            const ux = sk.vx / vLen;
            const uy = sk.vy / vLen;

            ctx.strokeStyle = "rgba(" + fr + "," + fg + "," + fb + "," + a.toFixed(3) + ")";
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(sx - ux * len * 0.5, sy - uy * len * 0.5);
            ctx.lineTo(sx + ux * len * 0.5, sy + uy * len * 0.5);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
      buildGeometry();
    }

    function destroy(): void {
      upperPoly = [];
      lowerPoly = [];
      sparks = [];
    }

    buildGeometry();

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.sword-slash",
    primitive: "clip-mask",
    createInstance,
  };
}

export const SWORD_SLASH_PRIMITIVE: ProceduralPrimitiveFactory =
  createSwordSlashPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeSwordSlashSource(): string {
  return `(${createSwordSlashPrimitive.toString()})`;
}

/**
 * Self-contained Camera Shutter (`clip-mask`, `proc.camera-shutter`) factory.
 *
 * Precision mechanical multi-blade optical camera iris opening smoothly &
 * bidirectionally from closed (`p = 0`) to wide open (`p = 1`) with overlapping
 * matte-graphite beveled blades and fine metallic seam lines.
 */
export function createCameraShutterPrimitive(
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

    const bladeCount = Math.round(math.clamp(numParam(params, "bladeCount", 6), 5, 8));
    const shutterRgb = math.parseHexRgb(strParam(params, "shutterColor", "#15171A"), [21, 23, 26]);
    const rimRgb = math.parseHexRgb(strParam(params, "rimColor", "#5A626B"), [90, 98, 107]);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function render(rawProgress: number): void {
      const p = math.clamp01(rawProgress);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p >= 0.996) {
        ctx.restore();
        return;
      }

      const [sr, sg, sb] = shutterRgb;
      const [rr, rg, rb] = rimRgb;

      if (reducedMotion) {
        const a = 0.92 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + sr + "," + sg + "," + sb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const outerR = Math.hypot(width, height) * 0.62;
      const openEase = math.easeInOutQuad(p);
      // Inner mechanical aperture radius grows smoothly from 0 (fully closed) to outerR * 1.04
      const apR = openEase * outerR * 1.05;
      const rotOffset = openEase * 0.48;
      const step = (Math.PI * 2) / bladeCount;
      const bladeAlpha = p > 0.88 ? Math.max(0, 1 - (p - 0.88) / 0.12) : 1;

      if (bladeAlpha <= 0.005) {
        ctx.restore();
        return;
      }

      // Draw each overlapping optical iris leaf tangentially around the polygonal aperture
      for (let i = 0; i < bladeCount; i += 1) {
        const a = i * step + rotOffset;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        // Tangent unit vector perpendicular to radial outward direction
        const tanX = -sinA;
        const tanY = cosA;

        // Inner leading edge sits tangent to the circle of radius `apR`
        const baseX = cx + cosA * apR;
        const baseY = cy + sinA * apR;

        // Blade polygon extends far along +tan and outward along +radial so adjacent blades interlock cleanly
        const span = outerR * 1.55;
        const backOverlap = outerR * 0.42;

        const p0x = baseX - tanX * backOverlap;
        const p0y = baseY - tanY * backOverlap;
        const p1x = baseX + tanX * span;
        const p1y = baseY + tanY * span;
        const p2x = p1x + cosA * span;
        const p2y = p1y + sinA * span;
        const p3x = p0x + cosA * span;
        const p3y = p0y + sinA * span;

        // Subtle per-blade brushed-graphite tone variation so overlapping leaves clearly separate
        const tone = (i % 2 === 0 ? 4 : -4) + ((i % 3) - 1) * 2;
        const r0 = Math.round(math.clamp(sr + tone + 8, 0, 255));
        const g0 = Math.round(math.clamp(sg + tone + 9, 0, 255));
        const b0 = Math.round(math.clamp(sb + tone + 11, 0, 255));
        const r1 = Math.round(math.clamp(sr + tone - 6, 0, 255));
        const g1 = Math.round(math.clamp(sg + tone - 6, 0, 255));
        const b1 = Math.round(math.clamp(sb + tone - 5, 0, 255));

        const grad = ctx.createLinearGradient(
          baseX,
          baseY,
          baseX + cosA * outerR * 0.75,
          baseY + sinA * outerR * 0.75
        );
        grad.addColorStop(0, "rgba(" + r0 + "," + g0 + "," + b0 + "," + bladeAlpha.toFixed(3) + ")");
        grad.addColorStop(1, "rgba(" + r1 + "," + g1 + "," + b1 + "," + bladeAlpha.toFixed(3) + ")");

        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.lineTo(p1x, p1y);
        ctx.lineTo(p2x, p2y);
        ctx.lineTo(p3x, p3y);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Thin dark mechanical overlap shadow just under the leading edge
        ctx.strokeStyle = "rgba(0, 0, 0, " + (0.45 * bladeAlpha).toFixed(3) + ")";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p0x - cosA * 1.1, p0y - sinA * 1.1);
        ctx.lineTo(p1x - cosA * 1.1, p1y - sinA * 1.1);
        ctx.stroke();

        // Crisp metallic bevel seam highlight along each blade's inner optical rim
        ctx.strokeStyle =
          "rgba(" + rr + "," + rg + "," + rb + "," + (0.86 * bladeAlpha).toFixed(3) + ")";
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(p0x + cosA * 0.6, p0y + sinA * 0.6);
        ctx.lineTo(p1x + cosA * 0.6, p1y + sinA * 0.6);
        ctx.stroke();
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless geometry; nothing to dispose
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.camera-shutter",
    primitive: "clip-mask",
    createInstance,
  };
}

export const CAMERA_SHUTTER_PRIMITIVE: ProceduralPrimitiveFactory =
  createCameraShutterPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeCameraShutterSource(): string {
  return `(${createCameraShutterPrimitive.toString()})`;
}
