import type {
  PaperBurnDirection,
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Paper Burning (`noise-erosion`, `proc.paper-burn`) factory.
 *
 * Renders razor-crisp editorial charred archival paper physics:
 * - Precomputes a high-detail 4-octave domain-warped 2D fBm + fibrous paper-tear
 *   burn-time field on an adaptive offscreen grid (`<= 110k` cells desktop,
 *   `<= 48k` mobile), normalized strictly to `[0, 1]`.
 * - Pixel-calibrated tight thermal bands via `Uint32Array` `ImageData` blit:
 *   transparent revealed content -> razor-tight incandescent hairline ember filament
 *   (~2–4px with pinpoint white-hot `#FFF3D1` micro-hotspots) -> crisp carbonized
 *   charcoal ash edge (~4–7px `#161210` with mottled ash pores) -> restrained warm
 *   sepia scorch halo (~10–16px) -> crisp laid archival `paperColor`.
 * - Full-DPR atmospheric pass: whisper-thin translucent smoke wisps (`alpha <= 0.14`)
 *   + fine pinpoint ember sparks & tiny dark charred ash flecks hugging the live front.
 *
 * IMPORTANT: Keep this function body strictly self-contained (zero outer module
 * value references) so it executes directly in Studio Preview AND serializes
 * verbatim into Standalone HTML / Offline ZIP exports via `.toString()`.
 */
export function createPaperBurnPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  interface FrontAnchor {
    u: number;
    v: number;
    ignitionT: number;
    driftX: number;
    riseSpeed: number;
    size: number;
    phase: number;
    isAsh: boolean;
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

    const burnDirection = strParam(
      params,
      "burnDirection",
      "bottom-to-top"
    ) as PaperBurnDirection;
    const originXNorm = math.clamp(numParam(params, "originX", 50), 0, 100) / 100;
    const originYNorm = math.clamp(numParam(params, "originY", 85), 0, 100) / 100;
    const burnSpeed = math.clamp(numParam(params, "burnSpeed", 1), 0.5, 2);
    const irregularity = math.clamp(numParam(params, "irregularity", 0.65), 0.1, 1);
    const charWidthScale = math.clamp(numParam(params, "charWidth", 1), 0.2, 2);
    const emberIntensity = math.clamp(numParam(params, "emberIntensity", 1), 0, 2);
    const smokeOpacity = math.clamp(numParam(params, "smokeOpacity", 0.45), 0, 1);
    const paperRgb = math.parseHexRgb(strParam(params, "paperColor", "#F2EAE0"), [242, 234, 224]);
    const edgeRgb = math.parseHexRgb(strParam(params, "edgeColor", "#FF6A1A"), [255, 106, 26]);

    // Endianness check for portable 1-write-per-pixel Uint32Array ImageData packing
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
    let burnField: Float32Array | null = null;
    let fiberField: Uint8Array | null = null;
    let charPoreField: Uint8Array | null = null;
    let offCanvas: HTMLCanvasElement | null = null;
    let offCtx: CanvasRenderingContext2D | null = null;
    let imageData: ImageData | null = null;
    let buf32: Uint32Array | null = null;
    let anchors: FrontAnchor[] = [];

    function buildFields(): void {
      if (reducedMotion || typeof document === "undefined") {
        burnField = null;
        fiberField = null;
        charPoreField = null;
        anchors = [];
        return;
      }

      // Higher adaptive grid budget (~110k desktop / ~48k mobile) for razor-crisp charred edges at 60fps
      const maxCells = device === "mobile" ? 32_000 : 110_000;
      const aspect = Math.max(0.25, Math.min(4.5, width / Math.max(1, height)));
      const rawH = Math.sqrt(maxCells / aspect);
      const rawW = rawH * aspect;
      simW = Math.round(math.clamp(rawW, 112, Math.min(480, Math.max(112, Math.round(width)))));
      simH = Math.round(math.clamp(rawH, 80, Math.min(420, Math.max(80, Math.round(height)))));
      if (simW * simH > maxCells) {
        const shrink = Math.sqrt(maxCells / (simW * simH));
        simW = Math.max(80, Math.floor(simW * shrink));
        simH = Math.max(60, Math.floor(simH * shrink));
      }

      const total = simW * simH;
      const bField = new Float32Array(total);
      const fField = new Uint8Array(total);
      const poreField = new Uint8Array(total);

      const macroNoise = math.createNoise2D(seed ^ 0x4b72e113);
      const detailNoise = math.createNoise2D(seed ^ 0x1a9d5c07);
      const tearNoise = math.createNoise2D(seed ^ 0x7c391b4f);
      const rand = math.createPrng(seed ^ 0x6f23a9b1);

      const freqX = 4.4 * Math.min(1.8, Math.max(0.75, aspect));
      const freqY = 4.4 * Math.min(1.8, Math.max(0.75, 1 / aspect));
      // Keep organic waves refined rather than blobby while honoring user irregularity slider
      const irregWeight = 0.1 + irregularity * 0.34;
      const ox = originXNorm;
      const oy = originYNorm;
      const aspectNorm = Math.min(2.2, Math.max(0.55, aspect));

      let minRaw = Infinity;
      let maxRaw = -Infinity;

      for (let iy = 0; iy < simH; iy += 1) {
        const v = simH > 1 ? iy / (simH - 1) : 0;
        const laidBand = Math.sin(v * simH * 1.45) * 0.5 + 0.5;
        for (let ix = 0; ix < simW; ix += 1) {
          const u = simW > 1 ? ix / (simW - 1) : 0;
          const idx = iy * simW + ix;

          let dirVal = 0;
          if (burnDirection === "top-to-bottom") {
            dirVal = v * 0.88 + Math.hypot((u - ox) * 0.72, v * 0.32) * 0.12;
          } else if (burnDirection === "left-to-right") {
            dirVal = u * 0.88 + Math.hypot(u * 0.32, (v - oy) * 0.72) * 0.12;
          } else if (burnDirection === "right-to-left") {
            dirVal = (1 - u) * 0.88 + Math.hypot((1 - u) * 0.32, (v - oy) * 0.72) * 0.12;
          } else if (burnDirection === "radial-out" || burnDirection === "point-origin") {
            dirVal = Math.hypot((u - ox) * aspectNorm, v - oy);
          } else {
            // Default: "bottom-to-top"
            dirVal = (1 - v) * 0.88 + Math.hypot((u - ox) * 0.72, (1 - v) * 0.32) * 0.12;
          }

          // Multi-scale fibrous burn front:
          // 1) Gentle domain-warped macro flame lobes
          // 2) Crisp mid-scale scalloped paper burn bays
          // 3) High-frequency fibrous paper-tear octave for serrated micro-edges
          const warpX = macroNoise.fbm2D(u * freqX * 0.65 + 4.1, v * freqY * 0.65 + 2.3, 2);
          const warpY = macroNoise.fbm2D(u * freqX * 0.65 + 11.7, v * freqY * 0.65 + 7.9, 2);
          const nMacro = macroNoise.fbm2D(
            u * freqX + (warpX - 0.5) * 0.62,
            v * freqY + (warpY - 0.5) * 0.62,
            3,
            2.05,
            0.5
          );
          const nScallop = detailNoise.fbm2D(u * freqX * 2.6, v * freqY * 2.6, 3, 2.08, 0.52);
          const nFiberTear = tearNoise.fbm2D(u * freqX * 6.8, v * freqY * 6.8, 2, 2.15, 0.5);
          const noiseMix = nMacro * 0.58 + nScallop * 0.27 + nFiberTear * 0.15;

          const raw = dirVal * (1 - irregWeight) + noiseMix * irregWeight;
          bField[idx] = raw;
          if (raw < minRaw) minRaw = raw;
          if (raw > maxRaw) maxRaw = raw;

          // Fine crisp laid archival paper fiber grain (centered at 128)
          const grain = detailNoise.noise2D(u * 54 + 3.1, v * 54 + 8.4);
          const ragFiber = detailNoise.noise2D(u * 12, v * 84);
          const microSpeck = tearNoise.noise2D(u * 96 + 1.7, v * 96 + 5.2);
          const edgeDist = Math.min(u, 1 - u, v, 1 - v);
          const vignette = edgeDist < 0.05 ? (0.05 - edgeDist) * 110 : 0;
          const texByte = math.clamp(
            Math.round(
              128 +
                (grain - 0.5) * 34 +
                (ragFiber - 0.5) * 22 +
                (microSpeck - 0.5) * 18 +
                (laidBand - 0.5) * 10 -
                vignette
            ),
            0,
            255
          );
          fField[idx] = texByte;
          // High-frequency ash pore & pinpoint ember hotspot modulator
          poreField[idx] = Math.round((nFiberTear * 0.6 + microSpeck * 0.4) * 255);
        }
      }

      // Strictly normalize burnField to [0, 1] so t=0 is 100% intact and t=1 is 100% burned away
      const invRange = 1 / Math.max(1e-5, maxRaw - minRaw);
      for (let i = 0; i < total; i += 1) {
        bField[i] = math.clamp01((bField[i] - minRaw) * invRange);
      }

      // Deterministic burn-front anchors tightly sampled along iso-contours for sparks, ash flecks & whisper smoke
      const anchorCount = device === "mobile" ? 28 : 54;
      const bucketCandidates: Array<Array<number>> = [];
      for (let b = 0; b < anchorCount; b += 1) bucketCandidates.push([]);

      const stride = Math.max(1, Math.floor(total / 3400));
      for (let i = 0; i < total; i += stride) {
        const val = bField[i];
        if (val < 0.03 || val > 0.94) continue;
        const bIdx = Math.min(anchorCount - 1, Math.floor(((val - 0.03) / 0.91) * anchorCount));
        if (bucketCandidates[bIdx].length < 28) {
          bucketCandidates[bIdx].push(i);
        }
      }

      const builtAnchors: FrontAnchor[] = [];
      for (let b = 0; b < anchorCount; b += 1) {
        const pool = bucketCandidates[b];
        if (pool.length === 0) continue;
        const cellIdx = pool[Math.floor(rand() * pool.length)];
        const cy = Math.floor(cellIdx / simW);
        const cx = cellIdx - cy * simW;
        builtAnchors.push({
          u: cx / Math.max(1, simW - 1),
          v: cy / Math.max(1, simH - 1),
          ignitionT: bField[cellIdx],
          driftX: (rand() - 0.5) * 1.15,
          riseSpeed: 0.65 + rand() * 0.65,
          size: 0.72 + rand() * 0.62,
          phase: rand() * Math.PI * 2,
          isAsh: rand() < 0.36,
        });
      }

      burnField = bField;
      fiberField = fField;
      charPoreField = poreField;
      anchors = builtAnchors;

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

    function drawArchivalVeil(alpha: number): void {
      const [pr, pg, pb] = paperRgb;
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(
        0,
        "rgba(" +
          Math.min(255, pr + 5) +
          "," +
          Math.min(255, pg + 4) +
          "," +
          Math.min(255, pb + 3) +
          "," +
          alpha.toFixed(3) +
          ")"
      );
      g.addColorStop(
        1,
        "rgba(" +
          Math.max(0, pr - 10) +
          "," +
          Math.max(0, pg - 10) +
          "," +
          Math.max(0, pb - 8) +
          "," +
          alpha.toFixed(3) +
          ")"
      );
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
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

      if (
        reducedMotion ||
        !burnField ||
        !fiberField ||
        !charPoreField ||
        !offCanvas ||
        !offCtx ||
        !imageData ||
        !buf32
      ) {
        const fadeAlpha = 1 - math.easeOutCubic(p);
        if (fadeAlpha > 0.005) {
          drawArchivalVeil(fadeAlpha);
        }
        ctx.restore();
        return;
      }

      // Shape burn progression curve via burnSpeed while preserving exact 0 -> 0 and 1 -> 1 endpoints
      const effP = p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(p, 1 / burnSpeed);

      // Calibrate thermal transition widths tightly in CSS-pixel equivalents scaled by charWidth multiplier (0.2..2.0):
      // At default charWidth=1.0: ~3px hairline ember, ~5.5px crisp carbon char, ~13px delicate sepia halo
      const primarySpanPx =
        burnDirection === "left-to-right" || burnDirection === "right-to-left"
          ? Math.max(260, width)
          : burnDirection === "radial-out" || burnDirection === "point-origin"
            ? Math.max(260, Math.hypot(width, height) * 0.65)
            : Math.max(260, height);
      const pxUnit = 1 / primarySpanPx;

      const emberW = math.clamp(3.0 * charWidthScale * pxUnit, 0.0014, 0.018);
      const charW = emberW + math.clamp(5.4 * charWidthScale * pxUnit, 0.0024, 0.032);
      const scorchW = charW + math.clamp(13.0 * charWidthScale * pxUnit, 0.006, 0.068);

      const threshold = -scorchW * 1.04 + effP * (1.04 + scorchW * 1.04);

      const [pr, pg, pb] = paperRgb;
      const [er, eg, eb] = edgeRgb;
      const total = simW * simH;
      const flickerTime = p * 52;
      const emberBoost = emberIntensity;
      const invEmberW = 1 / Math.max(1e-5, emberW);
      const invCharSpan = 1 / Math.max(1e-5, charW - emberW);
      const invScorchSpan = 1 / Math.max(1e-5, scorchW - charW);

      for (let i = 0; i < total; i += 1) {
        const d = burnField[i] - threshold;

        // Band 1: Burned away -> clean transparent opening revealing real portfolio section
        if (d <= 0) {
          buf32[i] = 0;
          continue;
        }

        const fiberDelta = (fiberField[i] - 128) * 0.13;

        // Band 5: Crisp laid archival paper (fast path for unburned area)
        if (d > scorchW) {
          buf32[i] = packRgba(pr + fiberDelta, pg + fiberDelta * 0.94, pb + fiberDelta * 0.86, 255);
          continue;
        }

        const pore = charPoreField[i];

        // Band 4: Restrained warm sepia scorch halo (~10–16px) fading smoothly into crisp archival paper
        if (d > charW) {
          const u = (d - charW) * invScorchSpan;
          // Sharp concave falloff so scorching hugs the char rim cleanly rather than staining deep into paper
          const easeU = 1 - (1 - u) * (1 - u);
          let r = 0;
          let g = 0;
          let b = 0;
          if (u < 0.34) {
            const k = u / 0.34;
            // Warm toasted umber (#5B3C22) -> delicate parchment sepia (#B89268)
            r = 91 + (184 - 91) * k;
            g = 60 + (146 - 60) * k;
            b = 34 + (104 - 34) * k;
          } else {
            const k = (u - 0.34) / 0.66;
            const kSmooth = k * (2 - k);
            // Delicate sepia (#B89268) -> crisp archival paperColor
            r = 184 + (pr - 184) * kSmooth;
            g = 146 + (pg - 146) * kSmooth;
            b = 104 + (pb - 104) * kSmooth;
          }
          const texMod = fiberDelta * (0.5 + 0.5 * easeU);
          buf32[i] = packRgba(r + texMod, g + texMod * 0.92, b + texMod * 0.84, 255);
          continue;
        }

        // Band 3: Razor-crisp carbonized black/charcoal ash edge (~4–7px) with mottled ash pores
        if (d > emberW) {
          const u = (d - emberW) * invCharSpan;
          const poreMod = (pore - 128) * 0.095;
          // Deep crisp charcoal (#161210) -> dark charred fiber edge (#29201B)
          let r = 22 + 19 * u + poreMod;
          let g = 18 + 14 * u + poreMod * 0.88;
          let b = 16 + 11 * u + poreMod * 0.78;
          // Subtle glowing micro-seam right against the incandescent filament
          if (u < 0.24 && emberBoost > 0.02 && pore > 132) {
            const sparkSeam = (1 - u / 0.24) * ((pore - 132) / 123) * Math.min(1.3, emberBoost) * 0.55;
            r += er * sparkSeam * 0.65;
            g += eg * sparkSeam * 0.32;
            b += eb * sparkSeam * 0.12;
          }
          buf32[i] = packRgba(r, g, b, 255);
          continue;
        }

        // Band 2: Tight incandescent hairline ember rim (~2–4px) with pinpoint white-hot micro-hotspots
        const u = d * invEmberW;
        const alphaTip = u < 0.2 ? Math.round((u / 0.2) * 255) : 255;
        if (emberBoost <= 0.02) {
          buf32[i] = packRgba(22, 18, 16, alphaTip);
          continue;
        }

        // High-frequency spatial-temporal crackling filament so only active micro-hotspots flare white-hot
        const crackle = 0.62 + 0.38 * Math.sin(flickerTime + pore * 0.14);
        const hotspot = pore > 170 ? ((pore - 170) / 85) * crackle : 0;
        const heat = Math.min(1.75, emberBoost) * (0.72 + 0.28 * crackle);

        let r = 0;
        let g = 0;
        let b = 0;
        if (u < 0.44 && hotspot > 0.28) {
          // Pinpoint incandescent white-gold micro-hotspot (#FFF3D1) -> glowing edgeColor
          const hk = math.clamp01(hotspot * 1.15);
          r = (er + (255 - er) * hk) * Math.min(1.18, 0.78 + 0.36 * heat);
          g = (eg + (243 - eg) * hk) * Math.min(1.16, 0.74 + 0.38 * heat);
          b = (eb + (209 - eb) * hk) * Math.min(1.12, 0.68 + 0.36 * heat);
        } else if (u < 0.65) {
          // Tight glowing ember filament in edgeColor (#FF6A1A)
          const k = u / 0.65;
          r = (er * (1.06 - 0.18 * k)) * Math.min(1.22, 0.72 + 0.42 * heat);
          g = (eg * (1.02 - 0.32 * k)) * Math.min(1.18, 0.68 + 0.4 * heat);
          b = (eb * (0.95 - 0.45 * k)) * Math.min(1.12, 0.62 + 0.36 * heat);
        } else {
          // Crisp filament -> dark glowing crimson-char transition into black ash edge
          const k = (u - 0.65) / 0.35;
          r = (er * 0.85 + (28 - er * 0.85) * k) * Math.min(1.15, 0.75 + 0.32 * heat);
          g = (eg * 0.62 + (19 - eg * 0.62) * k) * Math.min(1.12, 0.7 + 0.3 * heat);
          b = (eb * 0.45 + (16 - eb * 0.45) * k) * Math.min(1.1, 0.65 + 0.25 * heat);
        }
        buf32[i] = packRgba(r, g, b, alphaTip);
      }

      offCtx.putImageData(imageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offCanvas, 0, 0, width, height);

      // Full-DPR restrained atmospheric pass:
      // 1) Whisper-thin translucent smoke wisps hugging above the active burn front (never blotchy brown)
      // 2) Delicate pinpoint ember sparks & tiny dark charred ash flecks closely following the live front
      if (effP > 0.01 && effP < 0.99 && anchors.length > 0) {
        const smokeRisePx = Math.min(72, Math.max(28, height * 0.095));
        const sparkRisePx = Math.min(54, Math.max(20, height * 0.075));

        // 1. Whisper-thin smoke wisps (strictly capped at alpha <= 0.14 * smokeOpacity)
        if (smokeOpacity > 0.01) {
          for (let i = 0; i < anchors.length; i += 2) {
            const an = anchors[i];
            const age = (threshold - an.ignitionT) / 0.17;
            if (age <= 0 || age >= 1) continue;
            const bell = Math.sin(age * Math.PI);
            const alpha = bell * Math.min(0.13, 0.13 * smokeOpacity);
            if (alpha < 0.004) continue;

            const sx = an.u * width + Math.sin(age * 3.6 + an.phase) * 11 + an.driftX * age * 14;
            const sy = an.v * height - age * smokeRisePx * an.riseSpeed;
            const rad = (10 + age * 24) * an.size;

            const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
            sg.addColorStop(0, "rgba(74, 70, 68, " + alpha.toFixed(3) + ")");
            sg.addColorStop(0.55, "rgba(96, 92, 90, " + (alpha * 0.4).toFixed(3) + ")");
            sg.addColorStop(1, "rgba(96, 92, 90, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(sx, sy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 2. Tiny dark charred ash flecks lifting delicately off the burnt edge
        for (let i = 0; i < anchors.length; i += 1) {
          const an = anchors[i];
          if (!an.isAsh) continue;
          const aAge = (threshold - an.ignitionT) / 0.13;
          if (aAge <= 0 || aAge >= 1) continue;
          const fade = (1 - aAge) * (aAge < 0.15 ? aAge / 0.15 : 1);
          const alpha = fade * 0.62;
          if (alpha < 0.02) continue;

          const ax = an.u * width + Math.sin(aAge * 6.4 + an.phase) * 10 + an.driftX * aAge * 20;
          const ay = an.v * height - aAge * sparkRisePx * 0.9 * an.riseSpeed;
          const aw = (1.6 + an.size * 1.1) * (1 - aAge * 0.35);
          const ah = aw * 0.55;

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(an.phase + aAge * 5.2);
          ctx.fillStyle = "rgba(26, 21, 18, " + alpha.toFixed(3) + ")";
          ctx.fillRect(-aw * 0.5, -ah * 0.5, aw, ah);
          ctx.restore();
        }

        // 3. Delicate pinpoint ember sparks tightly hugging the active burn front
        if (emberIntensity > 0.05) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const sparkBoost = Math.min(1.4, emberIntensity);
          for (let i = 0; i < anchors.length; i += 1) {
            const an = anchors[i];
            if (an.isAsh) continue;
            const sAge = (threshold - an.ignitionT) / 0.105;
            if (sAge <= 0 || sAge >= 1) continue;

            const fade = (1 - sAge) * (sAge < 0.14 ? sAge / 0.14 : 1);
            const twinkle = 0.58 + 0.42 * Math.sin(sAge * 22 + an.phase);
            const alpha = math.clamp01(fade * twinkle * 0.88 * sparkBoost);
            if (alpha < 0.025) continue;

            const sx =
              an.u * width +
              Math.sin(sAge * 6.5 + an.phase) * 8 +
              an.driftX * sAge * 18;
            const sy = an.v * height - sAge * sparkRisePx * an.riseSpeed;
            // Pinpoint spark diameter (0.9..1.9px core, crisp tight glow — never big blurry yellow blobs)
            const coreR = (0.95 + an.size * 0.65) * (1 - sAge * 0.5);
            const haloR = coreR * 1.9;

            const spGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
            spGrad.addColorStop(0, "rgba(255, 243, 209, " + alpha.toFixed(3) + ")");
            spGrad.addColorStop(
              0.42,
              "rgba(" + er + "," + eg + "," + eb + "," + (alpha * 0.72).toFixed(3) + ")"
            );
            spGrad.addColorStop(1, "rgba(" + er + "," + eg + "," + eb + ",0)");
            ctx.fillStyle = spGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
            ctx.fill();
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
      buildFields();
    }

    function destroy(): void {
      burnField = null;
      fiberField = null;
      charPoreField = null;
      imageData = null;
      buf32 = null;
      offCtx = null;
      offCanvas = null;
      anchors = [];
    }

    buildFields();

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.paper-burn",
    primitive: "noise-erosion",
    createInstance,
  };
}

export const PAPER_BURN_PRIMITIVE: ProceduralPrimitiveFactory =
  createPaperBurnPrimitive(PROCEDURAL_MATH_KERNEL);

/**
 * Serializes `createPaperBurnPrimitive` into a self-contained vanilla JS function
 * expression that takes `(mathKernel)` for Standalone HTML / Offline ZIP export parity.
 */
export function serializePaperBurnSource(): string {
  return `(${createPaperBurnPrimitive.toString()})`;
}
