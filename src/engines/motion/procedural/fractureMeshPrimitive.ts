import type {
  GlassDispersionDirection,
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Glass Shattering (`fracture-mesh`, `proc.glass-shatter`) factory.
 *
 * Renders a non-destructive tempered crystalline architectural glass overlay:
 * - Phase 1 (`0..crackDuration`): Per-facet tilted glass luminance variation catching
 *   studio light, micro-impact crater with concentric stress arcs, and distance-tapered
 *   double-edge crystalline refraction cracks (white specular + offset dark-slate stress).
 * - Phase 2 (`crackDuration..1`): Shockwave-staggered dispersion with rich shard size
 *   hierarchy, detached soft drop shadows for crisp contrast on bright/cream backgrounds,
 *   directional specular face-glints, dual-bevel thickness rims, 3D-projected tumble,
 *   and sparkling micro-splinters.
 *
 * IMPORTANT: Keep this function body strictly self-contained (zero outer module
 * value references) so it executes directly in Studio Preview AND serializes
 * verbatim into Standalone HTML / Offline ZIP exports via `.toString()`.
 */
export function createGlassShatterPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  interface ShardData {
    /** World polygon vertices for seamless Phase 1 in-place facet lighting */
    worldPoly: Array<[number, number]>;
    /** Local polygon vertices centered around (cx, cy) for Phase 2 transforms */
    localPoly: Array<[number, number]>;
    cx: number;
    cy: number;
    radius: number;
    dist: number;
    distNorm: number;
    launchDelay: number;
    vx: number;
    vy: number;
    spinZ: number;
    spinPitch: number;
    zPop: number;
    /** Subtle per-facet luminance shift (±6–10%) so adjacent panes read as tilted glass */
    facetLuma: number;
    facetCool: number;
    facetSheenAngle: number;
    facetPhase: number;
  }

  interface CrackSegment {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dStart: number;
    dEnd: number;
    startWeight: number;
    endWeight: number;
  }

  interface StressArc {
    radius: number;
    startAngle: number;
    endAngle: number;
    weight: number;
  }

  interface MicroSplinter {
    ox: number;
    oy: number;
    vx: number;
    vy: number;
    size: number;
    aspect: number;
    rot: number;
    spin: number;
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

  function resolveOriginNormalized(params: ProceduralParamMap): [number, number] {
    const preset = strParam(params, "origin", "center");
    const hasX = typeof params.originX === "number" && Number.isFinite(params.originX);
    const hasY = typeof params.originY === "number" && Number.isFinite(params.originY);

    let presetX = 50;
    let presetY = 50;
    if (preset === "top-left") {
      presetX = 18;
      presetY = 20;
    } else if (preset === "top-right") {
      presetX = 82;
      presetY = 20;
    } else if (preset === "bottom-center") {
      presetX = 50;
      presetY = 84;
    }

    if (hasX && hasY) {
      const ox = math.clamp(params.originX as number, 0, 100);
      const oy = math.clamp(params.originY as number, 0, 100);
      if (preset !== "center" && preset !== "custom" && ox === 50 && oy === 50) {
        return [presetX / 100, presetY / 100];
      }
      return [ox / 100, oy / 100];
    }

    return [presetX / 100, presetY / 100];
  }

  function resolveDirectionBias(dir: GlassDispersionDirection): [number, number, number] {
    if (dir === "down") return [0, 1, 0.64];
    if (dir === "up") return [0, -1, 0.64];
    if (dir === "left") return [-1, 0, 0.64];
    if (dir === "right") return [1, 0, 0.64];
    return [0, 0, 0];
  }

  function createInstance(context: ProceduralEffectContext): ProceduralEffectInstance {
    const ctx = context.ctx;
    const params = context.params || {};
    const device = context.device;
    const seed = context.seed;
    const reducedMotion = Boolean(context.reducedMotion);

    const rawShardCount = Math.round(math.clamp(numParam(params, "shardCount", 28), 8, 48));
    const targetShards = device === "mobile" ? Math.min(24, rawShardCount) : rawShardCount;
    const intensity = math.clamp(numParam(params, "intensity", 1), 0.3, 2);
    const gravity = math.clamp(numParam(params, "gravity", 1.1), 0, 2.5);
    const fragmentRotation = math.clamp(numParam(params, "fragmentRotation", 1), 0, 2);
    const shardVariation = math.clamp(numParam(params, "shardVariation", 0.65), 0, 1);
    const baseOpacity = math.clamp(numParam(params, "opacity", 92), 30, 100) / 100;
    const bevelGlow = math.clamp(numParam(params, "bevelGlow", 1), 0, 2);
    const crackDuration = math.clamp(numParam(params, "crackDuration", 0.18), 0.08, 0.45);
    const dispersionDir = strParam(
      params,
      "dispersionDirection",
      "radial"
    ) as GlassDispersionDirection;
    const tintRgb = math.parseHexRgb(strParam(params, "glassTint", "#E6F0F5"), [230, 240, 245]);
    const [originNormX, originNormY] = resolveOriginNormalized(params);
    const [biasX, biasY, biasWeight] = resolveDirectionBias(dispersionDir);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);
    let originX = width * originNormX;
    let originY = height * originNormY;
    let maxRadius = 1;
    let shards: ShardData[] = [];
    let cracks: CrackSegment[] = [];
    let stressArcs: StressArc[] = [];
    let splinters: MicroSplinter[] = [];

    function buildMesh(): void {
      const W = width;
      const H = height;
      originX = W * originNormX;
      originY = H * originNormY;

      const dTL = Math.hypot(originX, originY);
      const dTR = Math.hypot(W - originX, originY);
      const dBL = Math.hypot(originX, H - originY);
      const dBR = Math.hypot(W - originX, H - originY);
      maxRadius = Math.max(32, dTL, dTR, dBL, dBR) * 1.06;

      if (reducedMotion) {
        shards = [];
        cracks = [];
        stressArcs = [];
        splinters = [];
        return;
      }

      const rand = math.createPrng((seed ^ 0x51a77e12) + Math.round(W) * 13 + Math.round(H) * 7);

      // Rich size hierarchy: tighter angular wedge rings near impact hub + larger outer glass panes
      const numRings = Math.round(math.clamp(Math.sqrt(targetShards * 0.45), 3, 5));
      const numRays = Math.round(math.clamp(targetShards / (numRings * 0.78), 6, 14));
      const twoPi = Math.PI * 2;
      const angleStep = twoPi / numRays;
      const baseAngleOffset = rand() * twoPi;

      const rayAngles: number[] = [];
      for (let k = 0; k < numRays; k += 1) {
        const jitter = (rand() - 0.5) * angleStep * 0.48 * (0.35 + 0.65 * shardVariation);
        rayAngles.push(baseAngleOffset + k * angleStep + jitter);
      }
      rayAngles.sort((a, b) => a - b);

      // Concentric power-spaced rings (exponent 1.62 gives dense small hub shards + dramatic sweeping outer panes)
      const ringPts: Array<Array<[number, number]>> = [];
      for (let r = 1; r <= numRings; r += 1) {
        const pts: Array<[number, number]> = [];
        const isOuter = r === numRings;
        const frac = r / numRings;
        const baseR = isOuter ? maxRadius * 1.18 : maxRadius * Math.pow(frac, 1.62);
        for (let k = 0; k < numRays; k += 1) {
          const angJitter = isOuter
            ? 0
            : (rand() - 0.5) * angleStep * 0.28 * (0.3 + 0.7 * shardVariation);
          const radJitter = isOuter
            ? 1
            : 1 + (rand() - 0.5) * 0.42 * (0.35 + 0.65 * shardVariation);
          const a = rayAngles[k] + angJitter;
          const rad = Math.max(9, baseR * radJitter);
          pts.push([originX + Math.cos(a) * rad, originY + Math.sin(a) * rad]);
        }
        ringPts.push(pts);
      }

      const rawPolys: Array<Array<[number, number]>> = [];
      // Inner impact hub: razor-sharp triangular wedges radiating from the impact center
      const firstRing = ringPts[0];
      for (let k = 0; k < numRays; k += 1) {
        const nextK = (k + 1) % numRays;
        const p1 = firstRing[k];
        const p2 = firstRing[nextK];
        // Split selected inner wedges into crisp micro-shards near the impact crater
        if (rand() < 0.35 + 0.3 * shardVariation) {
          const midT = 0.36 + rand() * 0.28;
          const mx = p1[0] + (p2[0] - p1[0]) * midT;
          const my = p1[1] + (p2[1] - p1[1]) * midT;
          rawPolys.push([[originX, originY], p1, [mx, my]]);
          rawPolys.push([[originX, originY], [mx, my], p2]);
        } else {
          rawPolys.push([[originX, originY], p1, p2]);
        }
      }

      // Middle & outer rings: mix dramatic medium/large panes with sharp diagonal wedge splits
      const maxPolyTarget = Math.round(targetShards * 1.45);
      for (let r = 1; r < numRings; r += 1) {
        const prevRing = ringPts[r - 1];
        const currRing = ringPts[r];
        const ringSplitBias = r === 1 ? 0.52 : r === numRings - 1 ? 0.24 : 0.38;
        const splitProb = ringSplitBias * (0.45 + 0.75 * shardVariation);
        for (let k = 0; k < numRays; k += 1) {
          const nextK = (k + 1) % numRays;
          const p0 = prevRing[k];
          const p1 = currRing[k];
          const p2 = currRing[nextK];
          const p3 = prevRing[nextK];
          if (rawPolys.length < maxPolyTarget && rand() < splitProb) {
            if (rand() < 0.5) {
              rawPolys.push([p0, p1, p2]);
              rawPolys.push([p0, p2, p3]);
            } else {
              rawPolys.push([p0, p1, p3]);
              rawPolys.push([p1, p2, p3]);
            }
          } else {
            rawPolys.push([p0, p1, p2, p3]);
          }
        }
      }

      const builtShards: ShardData[] = [];
      const builtCracks: CrackSegment[] = [];
      const seenEdgeKeys = new Set<string>();
      const diag = Math.hypot(W, H);
      const borderEps = 1.5;

      function isBorderEdge(x1: number, y1: number, x2: number, y2: number): boolean {
        if (x1 <= borderEps && x2 <= borderEps) return true;
        if (x1 >= W - borderEps && x2 >= W - borderEps) return true;
        if (y1 <= borderEps && y2 <= borderEps) return true;
        if (y1 >= H - borderEps && y2 >= H - borderEps) return true;
        return false;
      }

      function weightAtRadius(distFromOrigin: number): number {
        const norm = math.clamp01(distFromOrigin / Math.max(1, maxRadius * 0.85));
        // Thickest near impact hub (~2.35px), tapering razor-thin (~0.55px) toward perimeter
        return 0.55 + Math.pow(1 - norm, 1.85) * 1.85;
      }

      for (let i = 0; i < rawPolys.length; i += 1) {
        const clipped = math.clipPolygonToRect(rawPolys[i], 0, 0, W, H);
        if (clipped.length < 3) continue;
        const { cx, cy, area } = math.polygonCentroidAndArea(clipped);
        if (area < 12) continue;

        let maxVertR = 0;
        const localPoly: Array<[number, number]> = [];
        for (let v = 0; v < clipped.length; v += 1) {
          const vx0 = clipped[v][0] - cx;
          const vy0 = clipped[v][1] - cy;
          localPoly.push([vx0, vy0]);
          const vr = Math.hypot(vx0, vy0);
          if (vr > maxVertR) maxVertR = vr;

          // Collect unique internal tapered crack segments for Phase 1
          const nextV = clipped[(v + 1) % clipped.length];
          const x1 = clipped[v][0];
          const y1 = clipped[v][1];
          const x2 = nextV[0];
          const y2 = nextV[1];
          if (!isBorderEdge(x1, y1, x2, y2)) {
            const k1x = Math.round(x1 * 2);
            const k1y = Math.round(y1 * 2);
            const k2x = Math.round(x2 * 2);
            const k2y = Math.round(y2 * 2);
            const edgeKey =
              k1x < k2x || (k1x === k2x && k1y <= k2y)
                ? k1x + "," + k1y + ":" + k2x + "," + k2y
                : k2x + "," + k2y + ":" + k1x + "," + k1y;
            if (!seenEdgeKeys.has(edgeKey)) {
              seenEdgeKeys.add(edgeKey);
              const d1 = Math.hypot(x1 - originX, y1 - originY);
              const d2 = Math.hypot(x2 - originX, y2 - originY);
              if (d1 <= d2) {
                builtCracks.push({
                  x1,
                  y1,
                  x2,
                  y2,
                  dStart: d1,
                  dEnd: d2,
                  startWeight: weightAtRadius(d1),
                  endWeight: weightAtRadius(d2),
                });
              } else {
                builtCracks.push({
                  x1: x2,
                  y1: y2,
                  x2: x1,
                  y2: y1,
                  dStart: d2,
                  dEnd: d1,
                  startWeight: weightAtRadius(d2),
                  endWeight: weightAtRadius(d1),
                });
              }
            }
          }
        }

        const dx = cx - originX;
        const dy = cy - originY;
        const dist = Math.hypot(dx, dy);
        const distNorm = math.clamp01(dist / Math.max(1, maxRadius * 0.92));

        let dirX = dist > 1e-3 ? dx / dist : Math.cos(rand() * twoPi);
        let dirY = dist > 1e-3 ? dy / dist : Math.sin(rand() * twoPi);

        if (biasWeight > 0) {
          dirX = dirX * (1 - biasWeight) + biasX * biasWeight;
          dirY = dirY * (1 - biasWeight) + biasY * biasWeight;
          const bLen = Math.hypot(dirX, dirY);
          if (bLen > 1e-4) {
            dirX /= bLen;
            dirY /= bLen;
          }
        }

        const scatter = (rand() - 0.5) * 0.34;
        const cosS = Math.cos(scatter);
        const sinS = Math.sin(scatter);
        const fdx = dirX * cosS - dirY * sinS;
        const fdy = dirX * sinS + dirY * cosS;

        // Smaller inner wedges burst noticeably faster than massive outer panes
        const sizeBoost = area < 2400 ? 1.18 : 0.94;
        const baseSpeed =
          diag *
          (0.27 + 0.34 * intensity) *
          (1.34 - 0.56 * distNorm) *
          sizeBoost *
          (0.84 + rand() * 0.38);
        const spinSign = rand() < 0.5 ? -1 : 1;

        builtShards.push({
          worldPoly: clipped,
          localPoly,
          cx,
          cy,
          radius: Math.max(10, maxVertR),
          dist,
          distNorm,
          launchDelay: distNorm * 0.088,
          vx: fdx * baseSpeed,
          vy: fdy * baseSpeed - diag * 0.055 * intensity * (1 - distNorm * 0.55),
          spinZ: spinSign * (1.35 + rand() * 3.1) * (area < 2400 ? 1.25 : 0.9),
          spinPitch: (rand() < 0.5 ? -1 : 1) * (1.7 + rand() * 3.5),
          zPop: (0.04 + rand() * 0.14) * (1.15 - distNorm * 0.6),
          // ±6–10% distinct per-facet studio-light luminance & cool/warm glass shift
          facetLuma: (rand() - 0.5) * 44,
          facetCool: (rand() - 0.5) * 18,
          facetSheenAngle: -0.6 + (rand() - 0.5) * 0.9,
          facetPhase: rand() * twoPi,
        });
      }

      // Micro-impact hub: jagged radial hairline stress fractures + concentric impact stress arcs
      const hubRadius = Math.min(width, height) * 0.095;
      const microCrackCount = Math.min(18, Math.max(8, Math.round(numRays * 1.15)));
      for (let m = 0; m < microCrackCount; m += 1) {
        const ang = rand() * twoPi;
        const len = Math.max(18, hubRadius * (0.55 + rand() * 1.35));
        builtCracks.push({
          x1: originX,
          y1: originY,
          x2: originX + Math.cos(ang) * len,
          y2: originY + Math.sin(ang) * len,
          dStart: 0,
          dEnd: len,
          startWeight: 1.7,
          endWeight: 0.45,
        });
      }

      // Broken concentric tempered-glass stress arcs right around the impact hub
      const builtArcs: StressArc[] = [];
      const arcRadii = [
        Math.max(8, hubRadius * 0.24),
        Math.max(16, hubRadius * 0.52),
        Math.max(26, hubRadius * 0.88),
      ];
      for (let aIdx = 0; aIdx < arcRadii.length; aIdx += 1) {
        const segs = 3 + Math.floor(rand() * 3);
        for (let s = 0; s < segs; s += 1) {
          const sa = (s / segs) * twoPi + rand() * 0.45;
          const span = (0.38 + rand() * 0.52) * (twoPi / segs);
          builtArcs.push({
            radius: arcRadii[aIdx] * (0.9 + rand() * 0.2),
            startAngle: sa,
            endAngle: sa + span,
            weight: 1.45 - aIdx * 0.32,
          });
        }
      }

      // Sparkling crisp diamond micro-splinters erupting from the impact hub
      const splinterCount = device === "mobile" ? 16 : 32;
      const builtSplinters: MicroSplinter[] = [];
      for (let s = 0; s < splinterCount; s += 1) {
        const a = rand() * twoPi;
        let sx = Math.cos(a);
        let sy = Math.sin(a);
        if (biasWeight > 0) {
          sx = sx * (1 - biasWeight * 0.7) + biasX * biasWeight * 0.7;
          sy = sy * (1 - biasWeight * 0.7) + biasY * biasWeight * 0.7;
        }
        const spd = diag * (0.28 + rand() * 0.46) * intensity;
        builtSplinters.push({
          ox: originX + (rand() - 0.5) * 18,
          oy: originY + (rand() - 0.5) * 18,
          vx: sx * spd,
          vy: sy * spd - diag * 0.065 * intensity,
          size: 2.2 + rand() * 5.2,
          aspect: 0.38 + rand() * 0.42,
          rot: rand() * twoPi,
          spin: (rand() - 0.5) * 13,
          phase: rand() * twoPi,
        });
      }

      shards = builtShards;
      cracks = builtCracks;
      stressArcs = builtArcs;
      splinters = builtSplinters;
    }

    function drawIntactFrostedPane(alpha: number): void {
      const [tr, tg, tb] = tintRgb;
      // Slightly deeper cool-slate architectural tint so glass reads cleanly even on pure white pages
      const br = Math.max(0, tr - 14);
      const bg = Math.max(0, tg - 10);
      const bb = Math.max(0, tb - 4);
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(
        0,
        "rgba(" +
          Math.min(255, br + 20) +
          "," +
          Math.min(255, bg + 22) +
          "," +
          Math.min(255, bb + 24) +
          "," +
          (alpha * 0.94).toFixed(3) +
          ")"
      );
      grad.addColorStop(
        0.5,
        "rgba(" + br + "," + bg + "," + bb + "," + (alpha * 0.88).toFixed(3) + ")"
      );
      grad.addColorStop(
        1,
        "rgba(" +
          Math.max(0, br - 24) +
          "," +
          Math.max(0, bg - 20) +
          "," +
          Math.max(0, bb - 14) +
          "," +
          (alpha * 0.94).toFixed(3) +
          ")"
      );
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Studio-lit diagonal frosted specular bands
      const sheen = ctx.createLinearGradient(width * 0.08, 0, width * 0.92, height);
      sheen.addColorStop(0, "rgba(255,255,255,0)");
      sheen.addColorStop(
        0.28,
        "rgba(255,255,255," + (0.24 * alpha * Math.min(1.4, bevelGlow)).toFixed(3) + ")"
      );
      sheen.addColorStop(0.42, "rgba(255,255,255," + (0.03 * alpha).toFixed(3) + ")");
      sheen.addColorStop(
        0.66,
        "rgba(255,255,255," + (0.15 * alpha * Math.min(1.4, bevelGlow)).toFixed(3) + ")"
      );
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height);

      // Architectural double-rim glass bevel border
      ctx.strokeStyle = "rgba(28, 46, 66, " + (0.24 * alpha).toFixed(3) + ")";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0.75, 0.75, Math.max(0, width - 1.5), Math.max(0, height - 1.5));
      ctx.strokeStyle = "rgba(255,255,255," + (0.55 * alpha).toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.strokeRect(2, 2, Math.max(0, width - 4), Math.max(0, height - 4));
    }

    function drawFacetedCrackedGlass(crackProgress: number): void {
      const [tr, tg, tb] = tintRgb;
      const waveR = math.easeOutCubic(crackProgress) * maxRadius * 1.1;

      // Render each glass facet in place with subtle tilted luminance & directional sheen once reached by stress wave
      for (let i = 0; i < shards.length; i += 1) {
        const sh = shards[i];
        const poly = sh.worldPoly;
        const reach = math.clamp01((waveR - sh.dist * 0.78) / Math.max(36, maxRadius * 0.16));
        // Smoothly introduce ±6–10% tilted facet luminance & cool/warm shift as cracks cleave adjacent panes
        const luma = sh.facetLuma * reach;
        const cool = sh.facetCool * reach;
        const rC = Math.round(math.clamp(tr - 12 + luma - cool * 0.35, 0, 255));
        const gC = Math.round(math.clamp(tg - 8 + luma + cool * 0.1, 0, 255));
        const bC = Math.round(math.clamp(tb - 2 + luma + cool * 0.55, 0, 255));

        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let v = 1; v < poly.length; v += 1) {
          ctx.lineTo(poly[v][0], poly[v][1]);
        }
        ctx.closePath();

        const dx = Math.cos(sh.facetSheenAngle) * sh.radius;
        const dy = Math.sin(sh.facetSheenAngle) * sh.radius;
        const fg = ctx.createLinearGradient(sh.cx - dx, sh.cy - dy, sh.cx + dx, sh.cy + dy);
        fg.addColorStop(
          0,
          "rgba(" +
            Math.min(255, rC + 22) +
            "," +
            Math.min(255, gC + 24) +
            "," +
            Math.min(255, bC + 26) +
            "," +
            (baseOpacity * 0.94).toFixed(3) +
            ")"
        );
        fg.addColorStop(
          0.52,
          "rgba(" + rC + "," + gC + "," + bC + "," + (baseOpacity * 0.87).toFixed(3) + ")"
        );
        fg.addColorStop(
          1,
          "rgba(" +
            Math.max(0, rC - 24) +
            "," +
            Math.max(0, gC - 18) +
            "," +
            Math.max(0, bC - 12) +
            "," +
            (baseOpacity * 0.93).toFixed(3) +
            ")"
        );
        ctx.fillStyle = fg;
        ctx.fill();

        // Subtle studio specular catch on tilted fractured facets
        if (reach > 0.25 && bevelGlow > 0.05 && sh.facetLuma > 4) {
          const highlightA = (sh.facetLuma / 22) * reach * 0.2 * baseOpacity * Math.min(1.4, bevelGlow);
          ctx.fillStyle = "rgba(255, 255, 255, " + highlightA.toFixed(3) + ")";
          ctx.fill();
        }
      }
    }

    function drawCrackPropagation(crackProgress: number): void {
      const waveR = math.easeOutCubic(crackProgress) * maxRadius * 1.1;
      const lineAlpha = math.clamp01(0.45 + crackProgress * 0.55);

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Distance-tapered crystalline double-edge refraction cracks:
      // 1) Dark-slate offset refraction shadow for crisp contrast against bright & cream templates
      // 2) Bright white specular fracture reflection line
      const darkStyle = "rgba(18, 32, 48, " + (0.56 * lineAlpha).toFixed(3) + ")";
      const iceStyle = "rgba(190, 224, 245, " + (0.48 * lineAlpha).toFixed(3) + ")";
      const whiteAlpha = Math.min(1, 0.84 + 0.16 * bevelGlow) * lineAlpha;
      const whiteStyle = "rgba(255, 255, 255, " + whiteAlpha.toFixed(3) + ")";

      for (let i = 0; i < cracks.length; i += 1) {
        const c = cracks[i];
        if (c.dStart >= waveR) continue;
        const span = Math.max(6, c.dEnd - c.dStart);
        const segT = math.clamp01((waveR - c.dStart) / span);
        const ex = c.x1 + (c.x2 - c.x1) * segT;
        const ey = c.y1 + (c.y2 - c.y1) * segT;
        const midW = math.lerp(c.startWeight, c.endWeight, segT * 0.5);

        // Dark-slate stress shadow offset (+1.05px, +1.15px)
        ctx.strokeStyle = darkStyle;
        ctx.lineWidth = midW * 1.15;
        ctx.beginPath();
        ctx.moveTo(c.x1 + 1.05, c.y1 + 1.15);
        ctx.lineTo(ex + 1.05, ey + 1.15);
        ctx.stroke();

        // Subtle cool internal ice refraction
        ctx.strokeStyle = iceStyle;
        ctx.lineWidth = midW * 1.5;
        ctx.beginPath();
        ctx.moveTo(c.x1, c.y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Razor-bright white specular fracture line (-0.35px, -0.35px)
        ctx.strokeStyle = whiteStyle;
        ctx.lineWidth = Math.max(0.55, midW * 0.78);
        ctx.beginPath();
        ctx.moveTo(c.x1 - 0.35, c.y1 - 0.35);
        ctx.lineTo(ex - 0.35, ey - 0.35);
        ctx.stroke();
      }

      // Micro-impact hub concentric stress arcs
      for (let a = 0; a < stressArcs.length; a += 1) {
        const arc = stressArcs[a];
        if (arc.radius >= waveR) continue;
        const arcAlpha = math.clamp01((waveR - arc.radius) / 24) * lineAlpha;
        ctx.strokeStyle = "rgba(18, 32, 48, " + (0.48 * arcAlpha).toFixed(3) + ")";
        ctx.lineWidth = arc.weight;
        ctx.beginPath();
        ctx.arc(originX + 0.9, originY + 0.9, arc.radius, arc.startAngle, arc.endAngle);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, " + (0.92 * arcAlpha).toFixed(3) + ")";
        ctx.lineWidth = Math.max(0.55, arc.weight * 0.72);
        ctx.beginPath();
        ctx.arc(originX - 0.3, originY - 0.3, arc.radius, arc.startAngle, arc.endAngle);
        ctx.stroke();
      }

      // Crisp fractured impact hub pinpoint + brief star flash
      const hubCoreAlpha = math.clamp01(crackProgress * 3.5);
      ctx.fillStyle = "rgba(255, 255, 255, " + (0.92 * hubCoreAlpha).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(originX, originY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(18, 34, 52, " + (0.55 * hubCoreAlpha).toFixed(3) + ")";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      if (crackProgress > 0.02 && crackProgress < 0.88 && bevelGlow > 0.05) {
        const flashBell = Math.sin(math.clamp01(crackProgress / 0.88) * Math.PI);
        const flashR = Math.min(width, height) * (0.06 + 0.1 * crackProgress);
        const fg = ctx.createRadialGradient(originX, originY, 0, originX, originY, flashR);
        fg.addColorStop(
          0,
          "rgba(255, 255, 255, " + (0.88 * flashBell * Math.min(1.2, bevelGlow)).toFixed(3) + ")"
        );
        fg.addColorStop(0.32, "rgba(214, 240, 255, " + (0.36 * flashBell).toFixed(3) + ")");
        fg.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(originX, originY, flashR, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    function render(rawProgress: number): void {
      const p = math.clamp01(rawProgress);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p >= 0.995) {
        ctx.restore();
        return;
      }

      if (reducedMotion) {
        const fadeAlpha = baseOpacity * (1 - math.easeOutCubic(p));
        if (fadeAlpha > 0.005) {
          drawIntactFrostedPane(fadeAlpha);
        }
        ctx.restore();
        return;
      }

      // Phase 1: Seamless intact glass at t=0 -> per-facet studio-lit glass + tapered crystalline cracks
      if (p <= crackDuration) {
        if (p <= 0.004) {
          drawIntactFrostedPane(baseOpacity);
        } else {
          const crackP = p / Math.max(0.01, crackDuration);
          drawFacetedCrackedGlass(crackP);
          drawCrackPropagation(crackP);
        }
        ctx.restore();
        return;
      }

      // Phase 2: Flying shards with detached soft drop shadows, dual-bevel thickness & specular glints
      const [tr, tg, tb] = tintRgb;
      const gravityPx = gravity * Math.max(height, 560) * 1.45;
      const burstSpan = Math.max(0.16, 0.985 - crackDuration);
      const globalBurstP = math.clamp01((p - crackDuration) / burstSpan);

      for (let i = 0; i < shards.length; i += 1) {
        const sh = shards[i];
        const localStart = crackDuration + sh.launchDelay;
        const ft =
          p <= localStart ? 0 : math.clamp01((p - localStart) / Math.max(0.15, 0.985 - localStart));
        if (ft >= 0.998) continue;

        const dragT = ft * (1.16 - 0.2 * ft);
        const tx = sh.cx + sh.vx * dragT;
        const ty = sh.cy + sh.vy * dragT + 0.5 * gravityPx * ft * ft;

        const pad = sh.radius * 1.6 + 24;
        if (tx < -pad || tx > width + pad || ty < -pad || ty > height + pad) continue;

        const rotZ = sh.spinZ * ft * fragmentRotation;
        const tumble = sh.spinPitch * ft * fragmentRotation;
        const cosT = Math.cos(tumble);
        const absCosT = Math.abs(cosT);
        const scaleY = (cosT >= 0 ? 1 : -1) * Math.max(0.1, absCosT);
        const zScale = 1 + sh.zPop * Math.sin(ft * Math.PI) - 0.1 * ft;

        const alphaFade = ft < 0.56 ? 1 : 1 - math.easeInCubic((ft - 0.56) / 0.44);
        const shardAlpha = baseOpacity * alphaFade;
        if (shardAlpha <= 0.008) continue;

        const poly = sh.localPoly;

        // 1. Detached soft drop shadow beneath moving shard (separates cleanly from bright/cream templates)
        if (ft > 0.01) {
          const lift = 3 + 18 * Math.sin(ft * Math.PI) + 10 * ft;
          const shAlpha = shardAlpha * math.clamp01(ft * 6) * 0.2;
          if (shAlpha > 0.006) {
            ctx.save();
            ctx.translate(tx + lift * 0.65, ty + lift);
            ctx.rotate(rotZ);
            ctx.scale(zScale * 1.02, zScale * scaleY * 1.02);
            ctx.beginPath();
            ctx.moveTo(poly[0][0], poly[0][1]);
            for (let v = 1; v < poly.length; v += 1) {
              ctx.lineTo(poly[v][0], poly[v][1]);
            }
            ctx.closePath();
            // Soft outer penumbra + crisp inner core shadow (fast, zero shadowBlur GPU stall)
            ctx.fillStyle = "rgba(15, 24, 38, " + (shAlpha * 0.45).toFixed(3) + ")";
            ctx.fill();
            ctx.translate(-lift * 0.18, -lift * 0.22);
            ctx.fillStyle = "rgba(15, 24, 38, " + (shAlpha * 0.65).toFixed(3) + ")";
            ctx.fill();
            ctx.restore();
          }
        }

        // 2. Main crystalline faceted shard body
        const fresnel = 1 - absCosT;
        const shadeBoost = sh.facetLuma + fresnel * 36 * Math.min(1.5, bevelGlow);
        const rC = Math.round(math.clamp(tr - 12 + shadeBoost - sh.facetCool * 0.35, 0, 255));
        const gC = Math.round(math.clamp(tg - 8 + shadeBoost + sh.facetCool * 0.1, 0, 255));
        const bC = Math.round(math.clamp(tb - 2 + shadeBoost + sh.facetCool * 0.55 + 6, 0, 255));

        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(rotZ);
        ctx.scale(zScale, zScale * scaleY);

        // Dark-slate bottom-right cut-glass thickness extrusion rim (+1.5px, +1.8px)
        ctx.beginPath();
        ctx.moveTo(poly[0][0] + 1.5, poly[0][1] + 1.8);
        for (let v = 1; v < poly.length; v += 1) {
          ctx.lineTo(poly[v][0] + 1.5, poly[v][1] + 1.8);
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(22, 38, 56, " + (shardAlpha * 0.34).toFixed(3) + ")";
        ctx.fill();

        // Shard front face polygon
        ctx.beginPath();
        ctx.moveTo(poly[0][0], poly[0][1]);
        for (let v = 1; v < poly.length; v += 1) {
          ctx.lineTo(poly[v][0], poly[v][1]);
        }
        ctx.closePath();

        // Studio-lit frosted refractive gradient
        const sg = ctx.createLinearGradient(-sh.radius, -sh.radius, sh.radius, sh.radius);
        sg.addColorStop(
          0,
          "rgba(" +
            Math.min(255, rC + 28) +
            "," +
            Math.min(255, gC + 30) +
            "," +
            Math.min(255, bC + 32) +
            "," +
            (shardAlpha * (0.95 - 0.1 * fresnel)).toFixed(3) +
            ")"
        );
        sg.addColorStop(
          0.52,
          "rgba(" + rC + "," + gC + "," + bC + "," + (shardAlpha * 0.88).toFixed(3) + ")"
        );
        sg.addColorStop(
          1,
          "rgba(" +
            Math.max(0, rC - 28) +
            "," +
            Math.max(0, gC - 22) +
            "," +
            Math.max(0, bC - 16) +
            "," +
            (shardAlpha * 0.94).toFixed(3) +
            ")"
        );
        ctx.fillStyle = sg;
        ctx.fill();

        // Directional diagonal specular face-glint sweeping across rotating facet
        if (bevelGlow > 0.05) {
          const glintOsc = Math.sin(tumble * 1.2 + rotZ * 0.85 + sh.facetPhase);
          const glintMag = Math.abs(glintOsc);
          if (glintMag > 0.48) {
            const glintStrength =
              ((glintMag - 0.48) / 0.52) * Math.min(1.6, bevelGlow) * shardAlpha;
            ctx.save();
            ctx.clip();
            const sweepPos = glintOsc * 0.72 * sh.radius;
            const gg = ctx.createLinearGradient(
              sweepPos - sh.radius * 0.36,
              -sh.radius,
              sweepPos + sh.radius * 0.36,
              sh.radius
            );
            gg.addColorStop(0, "rgba(255,255,255,0)");
            gg.addColorStop(
              0.42,
              "rgba(255,255,255," + Math.min(0.9, glintStrength * 0.78).toFixed(3) + ")"
            );
            gg.addColorStop(
              0.58,
              "rgba(232,248,255," + Math.min(0.85, glintStrength * 0.62).toFixed(3) + ")"
            );
            gg.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = gg;
            ctx.fillRect(-sh.radius * 1.5, -sh.radius * 1.5, sh.radius * 3, sh.radius * 3);
            ctx.restore();
          }
        }

        // Crisp dark-slate perimeter bevel + razor-bright white specular rim highlight
        ctx.lineWidth = 1.65;
        ctx.strokeStyle = "rgba(22, 38, 56, " + (shardAlpha * 0.42).toFixed(3) + ")";
        ctx.stroke();

        ctx.lineWidth = 1.05;
        ctx.strokeStyle =
          "rgba(255, 255, 255, " +
          Math.min(
            1,
            shardAlpha * (0.72 + 0.28 * fresnel) * Math.min(1.5, 0.45 + bevelGlow * 0.55)
          ).toFixed(3) +
          ")";
        ctx.stroke();

        ctx.restore();
      }

      // Sparkling crisp diamond micro-splinters near the impact hub (dual-toned so visible on white & dark themes)
      if (globalBurstP < 0.76 && bevelGlow > 0.05) {
        const dustT = globalBurstP / 0.76;
        const dustAlphaBase = (1 - math.easeInCubic(dustT)) * baseOpacity * Math.min(1.25, bevelGlow);
        if (dustAlphaBase > 0.02) {
          const dustDrag = dustT * (1.26 - 0.34 * dustT);
          for (let s = 0; s < splinters.length; s += 1) {
            const sp = splinters[s];
            const sx = sp.ox + sp.vx * dustDrag * 0.66;
            const sy = sp.oy + sp.vy * dustDrag * 0.66 + 0.45 * gravityPx * dustT * dustT * 0.52;
            if (sx < -14 || sx > width + 14 || sy < -14 || sy > height + 14) continue;
            const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(dustT * 16 + sp.phase));
            const a = dustAlphaBase * twinkle;
            const sz = sp.size * (1 - dustT * 0.42);
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(sp.rot + sp.spin * dustT);
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.lineTo(sz * sp.aspect, sz * 0.55);
            ctx.lineTo(-sz * sp.aspect * 1.15, sz * 0.32);
            ctx.closePath();
            ctx.fillStyle = "rgba(255, 255, 255, " + Math.min(1, a * 0.95).toFixed(3) + ")";
            ctx.fill();
            ctx.strokeStyle = "rgba(24, 42, 62, " + (a * 0.45).toFixed(3) + ")";
            ctx.lineWidth = 0.75;
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
      buildMesh();
    }

    function destroy(): void {
      shards = [];
      cracks = [];
      stressArcs = [];
      splinters = [];
    }

    buildMesh();

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.glass-shatter",
    primitive: "fracture-mesh",
    createInstance,
  };
}

export const GLASS_SHATTER_PRIMITIVE: ProceduralPrimitiveFactory =
  createGlassShatterPrimitive(PROCEDURAL_MATH_KERNEL);

/**
 * Serializes `createGlassShatterPrimitive` into a self-contained vanilla JS function
 * expression that takes `(mathKernel)` for Standalone HTML / Offline ZIP export parity.
 */
export function serializeGlassShatterSource(): string {
  return `(${createGlassShatterPrimitive.toString()})`;
}
