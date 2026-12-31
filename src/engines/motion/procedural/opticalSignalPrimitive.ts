import type {
  ProceduralEffectContext,
  ProceduralEffectInstance,
  ProceduralMathKernel,
  ProceduralParamMap,
  ProceduralPrimitiveFactory,
} from "./types";
import { PROCEDURAL_MATH_KERNEL } from "./prngAndNoise";

/**
 * Self-contained Cinematic Crossfade (`optical-compositor`, `proc.cinematic-crossfade`).
 * Restrained architectural tonal veil with warm editorial vignette dissolving smoothly on scroll.
 */
export function createCinematicCrossfadePrimitive(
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
    const peakOpacity = math.clamp(numParam(params, "peakOpacity", 82), 20, 95) / 100;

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
      const fade = 1 - math.easeInOutQuad(p);
      const baseA = peakOpacity * fade;
      if (baseA <= 0.004) {
        ctx.restore();
        return;
      }

      if (reducedMotion) {
        ctx.fillStyle = "rgba(" + vr + "," + vg + "," + vb + "," + baseA.toFixed(3) + ")";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        return;
      }

      // Subtle architectural center-to-perimeter warm editorial vignette
      const cx = width * 0.5;
      const cy = height * 0.48;
      const outerR = Math.hypot(width, height) * 0.62;
      const vgGrad = ctx.createRadialGradient(cx, cy, outerR * 0.08, cx, cy, outerR);
      vgGrad.addColorStop(
        0,
        "rgba(" +
          Math.min(255, vr + 12) +
          "," +
          Math.min(255, vg + 10) +
          "," +
          Math.min(255, vb + 6) +
          "," +
          (baseA * 0.84).toFixed(3) +
          ")"
      );
      vgGrad.addColorStop(
        0.65,
        "rgba(" + vr + "," + vg + "," + vb + "," + (baseA * 0.94).toFixed(3) + ")"
      );
      vgGrad.addColorStop(
        1,
        "rgba(" +
          Math.max(0, vr - 8) +
          "," +
          Math.max(0, vg - 8) +
          "," +
          Math.max(0, vb - 8) +
          "," +
          Math.min(1, baseA * 1.08).toFixed(3) +
          ")"
      );
      ctx.fillStyle = vgGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless optical shader
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.cinematic-crossfade",
    primitive: "optical-compositor",
    createInstance,
  };
}

export const CINEMATIC_CROSSFADE_PRIMITIVE: ProceduralPrimitiveFactory =
  createCinematicCrossfadePrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeCinematicCrossfadeSource(): string {
  return `(${createCinematicCrossfadePrimitive.toString()})`;
}

/**
 * Self-contained Soft Focus Transition (`optical-compositor`, `proc.soft-focus-transition`).
 * Luminous atmospheric frosted haze with delicate concentric lens-bloom rings dissolving into clarity.
 */
export function createSoftFocusTransitionPrimitive(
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

    const hazeRgb = math.parseHexRgb(strParam(params, "hazeColor", "#F5F2EB"), [245, 242, 235]);
    const intensity = math.clamp(numParam(params, "intensity", 0.85), 0.2, 1.5);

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

      const [hr, hg, hb] = hazeRgb;
      const clearEase = 1 - math.easeOutCubic(p);
      const hazeAlpha = math.clamp01(0.76 * Math.min(1.25, intensity) * clearEase);
      if (hazeAlpha <= 0.004) {
        ctx.restore();
        return;
      }

      if (reducedMotion) {
        ctx.fillStyle = "rgba(" + hr + "," + hg + "," + hb + "," + (hazeAlpha * 0.85).toFixed(3) + ")";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        return;
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.62;

      // Atmospheric frosted optical veil clearing first in the focal center
      const focusInner = maxR * (0.08 + p * 0.48);
      const bg = ctx.createRadialGradient(cx, cy, focusInner * 0.2, cx, cy, maxR);
      bg.addColorStop(
        0,
        "rgba(" + hr + "," + hg + "," + hb + "," + (hazeAlpha * (0.72 - p * 0.32)).toFixed(3) + ")"
      );
      bg.addColorStop(
        0.58,
        "rgba(" + hr + "," + hg + "," + hb + "," + (hazeAlpha * 0.88).toFixed(3) + ")"
      );
      bg.addColorStop(
        1,
        "rgba(" +
          Math.max(0, hr - 10) +
          "," +
          Math.max(0, hg - 10) +
          "," +
          Math.max(0, hb - 8) +
          "," +
          Math.min(0.94, hazeAlpha * 1.05).toFixed(3) +
          ")"
      );
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Delicate concentric soft anamorphic lens-bloom rings expanding as focus locks
      const ringCount = 3;
      for (let i = 0; i < ringCount; i += 1) {
        const ringFrac = 0.24 + i * 0.22 + p * 0.34;
        const rMid = maxR * ringFrac;
        const bandW = maxR * 0.08;
        const r0 = Math.max(1, rMid - bandW);
        const r1 = rMid + bandW;
        const ringAlpha = clearEase * (0.14 - i * 0.03) * Math.min(1.2, intensity);
        if (ringAlpha <= 0.005) continue;

        const rg = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
        rg.addColorStop(0, "rgba(255,255,255,0)");
        rg.addColorStop(0.5, "rgba(255,255,255," + ringAlpha.toFixed(3) + ")");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless optical shader
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.soft-focus-transition",
    primitive: "optical-compositor",
    createInstance,
  };
}

export const SOFT_FOCUS_TRANSITION_PRIMITIVE: ProceduralPrimitiveFactory =
  createSoftFocusTransitionPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeSoftFocusTransitionSource(): string {
  return `(${createSoftFocusTransitionPrimitive.toString()})`;
}

/**
 * Self-contained Golden Light Sweep (`optical-compositor`, `proc.golden-light-sweep`).
 * Ambient Loop: Museum-grade angled champagne-gold caustic light bands gliding
 * seamlessly across `p in [0..1)` with zero loop-boundary jump.
 */
export function createGoldenLightSweepPrimitive(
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

    const lightRgb = math.parseHexRgb(strParam(params, "lightColor", "#E7C88B"), [231, 200, 139]);
    const angleDeg = math.clamp(numParam(params, "angleDeg", 28), -60, 60);
    const intensity = math.clamp(numParam(params, "intensity", 0.38), 0.1, 1);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function render(rawProgress: number): void {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Ambient loop: clear no-op under reduced motion
      if (reducedMotion) {
        ctx.restore();
        return;
      }

      // Wrap cleanly modulo 1 so p=0 and p=1 are pixel-identical
      const raw = Number.isFinite(rawProgress) ? rawProgress : 0;
      const p = ((raw % 1) + 1) % 1;
      const phase = p * Math.PI * 2;
      const [lr, lg, lb] = lightRgb;

      const rad = (angleDeg * Math.PI) / 180;
      const diag = Math.hypot(width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.translate(cx, cy);
      ctx.rotate(rad);

      // Periodic smooth gallery sunbeam sweep + harmonic caustic ribbon (zero seam at wrap)
      const sweepSpan = diag * 0.92;
      const primaryX = Math.sin(phase) * sweepSpan * 0.48;
      const primaryW = Math.max(120, diag * 0.34);
      const primaryBreath = 0.78 + 0.22 * Math.cos(phase);
      const primaryAlpha = Math.min(0.24, intensity * 0.26 * primaryBreath);

      const g1 = ctx.createLinearGradient(primaryX - primaryW, 0, primaryX + primaryW, 0);
      g1.addColorStop(0, "rgba(" + lr + "," + lg + "," + lb + ",0)");
      g1.addColorStop(0.34, "rgba(" + lr + "," + lg + "," + lb + "," + (primaryAlpha * 0.55).toFixed(3) + ")");
      g1.addColorStop(0.5, "rgba(255, 248, 232, " + (primaryAlpha * 0.95).toFixed(3) + ")");
      g1.addColorStop(0.66, "rgba(" + lr + "," + lg + "," + lb + "," + (primaryAlpha * 0.55).toFixed(3) + ")");
      g1.addColorStop(1, "rgba(" + lr + "," + lg + "," + lb + ",0)");
      ctx.fillStyle = g1;
      ctx.fillRect(-diag, -diag, diag * 2, diag * 2);

      // Secondary thinner counter-drifting champagne caustic filament
      const secX = Math.cos(phase + 0.85) * sweepSpan * 0.42;
      const secW = Math.max(52, diag * 0.14);
      const secAlpha = Math.min(0.16, intensity * 0.18 * (0.72 + 0.28 * Math.sin(phase * 2)));

      const g2 = ctx.createLinearGradient(secX - secW, 0, secX + secW, 0);
      g2.addColorStop(0, "rgba(" + lr + "," + lg + "," + lb + ",0)");
      g2.addColorStop(0.5, "rgba(" + lr + "," + lg + "," + lb + "," + secAlpha.toFixed(3) + ")");
      g2.addColorStop(1, "rgba(" + lr + "," + lg + "," + lb + ",0)");
      ctx.fillStyle = g2;
      ctx.fillRect(-diag, -diag, diag * 2, diag * 2);

      ctx.restore();
    }

    function resize(nextWidth: number, nextHeight: number, nextDpr: number): void {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      dpr = Math.max(0.5, nextDpr || 1);
    }

    function destroy(): void {
      // Stateless ambient loop
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.golden-light-sweep",
    primitive: "optical-compositor",
    createInstance,
  };
}

export const GOLDEN_LIGHT_SWEEP_PRIMITIVE: ProceduralPrimitiveFactory =
  createGoldenLightSweepPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeGoldenLightSweepSource(): string {
  return `(${createGoldenLightSweepPrimitive.toString()})`;
}

/**
 * Self-contained CRT Transition (`retro-signal`, `proc.crt-transition`).
 * Crisp retro CRT horizontal phosphor aperture opening vertically from a razor-bright
 * glowing center scan beam (`p = 0`) to full clear screen (`p = 1`) with fine scanlines.
 */
export function createCrtTransitionPrimitive(
  math: ProceduralMathKernel
): ProceduralPrimitiveFactory {
  function strParam(params: ProceduralParamMap, key: string, fallback: string): string {
    const v = params[key];
    return typeof v === "string" && v.trim() ? v.trim() : fallback;
  }

  function createInstance(context: ProceduralEffectContext): ProceduralEffectInstance {
    const ctx = context.ctx;
    const params = context.params || {};
    const reducedMotion = Boolean(context.reducedMotion);

    const phosphorRgb = math.parseHexRgb(strParam(params, "phosphorColor", "#7CE8D8"), [124, 232, 216]);
    const screenRgb = math.parseHexRgb(strParam(params, "screenColor", "#101418"), [16, 20, 24]);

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

      const [sr, sg, sb] = screenRgb;
      const [pr, pg, pb] = phosphorRgb;

      if (reducedMotion) {
        const a = 0.92 * (1 - math.easeOutCubic(p));
        if (a > 0.005) {
          ctx.fillStyle = "rgba(" + sr + "," + sg + "," + sb + "," + a.toFixed(3) + ")";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
        return;
      }

      const cy = height * 0.5;
      const beamPhaseEnd = 0.22;

      if (p <= beamPhaseEnd) {
        // Dark CRT housing + horizontal center phosphor beam snapping wide across width
        ctx.fillStyle = "rgba(" + sr + "," + sg + "," + sb + ",0.96)";
        ctx.fillRect(0, 0, width, height);

        const bp = math.easeOutCubic(p / beamPhaseEnd);
        const beamW = Math.max(10, width * (0.04 + bp * 0.96));
        const bx = (width - beamW) * 0.5;

        // Soft phosphor glow band around center horizontal scan beam
        const glowH = 14 + bp * 12;
        const glow = ctx.createLinearGradient(0, cy - glowH, 0, cy + glowH);
        glow.addColorStop(0, "rgba(" + pr + "," + pg + "," + pb + ",0)");
        glow.addColorStop(0.5, "rgba(" + pr + "," + pg + "," + pb + ",0.42)");
        glow.addColorStop(1, "rgba(" + pr + "," + pg + "," + pb + ",0)");
        ctx.fillStyle = glow;
        ctx.fillRect(bx, cy - glowH, beamW, glowH * 2);

        // Razor-crisp white-phosphor beam filament
        ctx.fillStyle = "rgba(242, 255, 252, 0.96)";
        ctx.fillRect(bx, cy - 1.25, beamW, 2.5);
        ctx.restore();
        return;
      }

      // Phase 2: Upper and lower CRT shutters open vertically from center outward
      const op = math.easeInOutQuad((p - beamPhaseEnd) / (1 - beamPhaseEnd));
      const openHalfH = op * (height * 0.5 + 4);
      const topShutterH = Math.max(0, cy - openHalfH);
      const botShutterY = Math.min(height, cy + openHalfH);
      const botShutterH = Math.max(0, height - botShutterY);
      const shutterAlpha = p > 0.88 ? Math.max(0, 1 - (p - 0.88) / 0.12) : 0.96;

      if (shutterAlpha > 0.005) {
        ctx.fillStyle = "rgba(" + sr + "," + sg + "," + sb + "," + shutterAlpha.toFixed(3) + ")";
        if (topShutterH > 0) ctx.fillRect(0, 0, width, topShutterH);
        if (botShutterH > 0) ctx.fillRect(0, botShutterY, width, botShutterH);

        // Subtle fine 3px CRT scanline texture inside the dark shutters
        ctx.fillStyle = "rgba(" + pr + "," + pg + "," + pb + "," + (0.06 * shutterAlpha).toFixed(3) + ")";
        for (let y = 0; y < topShutterH; y += 3) {
          ctx.fillRect(0, y, width, 1);
        }
        for (let y = Math.ceil(botShutterY / 3) * 3; y < height; y += 3) {
          ctx.fillRect(0, y, width, 1);
        }
      }

      // Crisp glowing phosphor aperture edge lips along opening top/bottom rails
      const lipAlpha = (1 - op * 0.85) * 0.92;
      if (lipAlpha > 0.02) {
        const edgeGlow = 10;
        if (topShutterH > 0 && topShutterH < height) {
          const tg = ctx.createLinearGradient(0, topShutterH - 2, 0, topShutterH + edgeGlow);
          tg.addColorStop(0, "rgba(" + pr + "," + pg + "," + pb + "," + (lipAlpha * 0.45).toFixed(3) + ")");
          tg.addColorStop(1, "rgba(" + pr + "," + pg + "," + pb + ",0)");
          ctx.fillStyle = tg;
          ctx.fillRect(0, topShutterH - 2, width, edgeGlow + 2);

          ctx.fillStyle = "rgba(235, 255, 250, " + lipAlpha.toFixed(3) + ")";
          ctx.fillRect(0, topShutterH - 1, width, 1.5);
        }
        if (botShutterY > 0 && botShutterY < height) {
          const bg = ctx.createLinearGradient(0, botShutterY - edgeGlow, 0, botShutterY + 2);
          bg.addColorStop(0, "rgba(" + pr + "," + pg + "," + pb + ",0)");
          bg.addColorStop(1, "rgba(" + pr + "," + pg + "," + pb + "," + (lipAlpha * 0.45).toFixed(3) + ")");
          ctx.fillStyle = bg;
          ctx.fillRect(0, botShutterY - edgeGlow, width, edgeGlow + 2);

          ctx.fillStyle = "rgba(235, 255, 250, " + lipAlpha.toFixed(3) + ")";
          ctx.fillRect(0, botShutterY - 0.5, width, 1.5);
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
      // Stateless retro-signal shader
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.crt-transition",
    primitive: "retro-signal",
    createInstance,
  };
}

export const CRT_TRANSITION_PRIMITIVE: ProceduralPrimitiveFactory =
  createCrtTransitionPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeCrtTransitionSource(): string {
  return `(${createCrtTransitionPrimitive.toString()})`;
}

/**
 * Self-contained Digital Glitch Section (`retro-signal`, `proc.digital-glitch-section`).
 * Precision editorial horizontal signal bars + subtle RGB chromatic offset stripes
 * peaking crisply at mid-transition (`sin(p * PI)`) and resolving 100% clear at `p >= 0.995`.
 */
export function createDigitalGlitchSectionPrimitive(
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
    const seed = context.seed;
    const reducedMotion = Boolean(context.reducedMotion);

    const accentRgb = math.parseHexRgb(strParam(params, "accentColor", "#4E7276"), [78, 114, 118]);
    const intensity = math.clamp(numParam(params, "intensity", 0.9), 0.2, 1.5);
    const sliceCount = Math.round(math.clamp(numParam(params, "sliceCount", 9), 4, 16));

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function render(rawProgress: number): void {
      const p = math.clamp01(rawProgress);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (p >= 0.995 || p <= 0.004) {
        ctx.restore();
        return;
      }

      const [ar, ag, ab] = accentRgb;
      const env = Math.sin(p * Math.PI);
      if (env <= 0.01) {
        ctx.restore();
        return;
      }

      if (reducedMotion) {
        const a = 0.22 * env * Math.min(1, intensity);
        ctx.fillStyle = "rgba(" + ar + "," + ag + "," + ab + "," + a.toFixed(3) + ")";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        return;
      }

      // Stepped editorial signal cadence (14 crisp deterministic frames across transition)
      const stepFrame = Math.floor(p * 14);
      const rand = math.createPrng((seed ^ 0x6117c401) + stepFrame * 997);
      const power = env * Math.min(1.4, intensity);

      // Subtle architectural signal veil pulse peaking gently mid-cut
      const veilA = Math.min(0.24, 0.14 * power);
      ctx.fillStyle = "rgba(15, 19, 24, " + veilA.toFixed(3) + ")";
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < sliceCount; i += 1) {
        const yNorm = (i + rand() * 0.72) / sliceCount;
        const sliceH = Math.max(2, (height / sliceCount) * (0.08 + rand() * 0.34) * (0.65 + 0.35 * env));
        const sy = Math.round(yNorm * height);
        const segW = width * (0.28 + rand() * 0.72);
        const sx = Math.round((rand() - 0.12) * (width - segW * 0.6));
        const rgbShift = (4 + rand() * 14) * power;
        const barAlpha = math.clamp01((0.18 + rand() * 0.34) * power);

        // Restrained cyan / crimson editorial chromatic offset stripes
        ctx.fillStyle = "rgba(68, 220, 232, " + (barAlpha * 0.42).toFixed(3) + ")";
        ctx.fillRect(sx - rgbShift, sy, segW, Math.max(1.5, sliceH * 0.65));

        ctx.fillStyle = "rgba(232, 72, 108, " + (barAlpha * 0.36).toFixed(3) + ")";
        ctx.fillRect(sx + rgbShift, sy + 1, segW, Math.max(1.5, sliceH * 0.65));

        // Primary precision editorial signal bar in accentColor or dark slate
        const useAccent = rand() < 0.58;
        ctx.fillStyle = useAccent
          ? "rgba(" + ar + "," + ag + "," + ab + "," + (barAlpha * 0.72).toFixed(3) + ")"
          : "rgba(18, 22, 28, " + (barAlpha * 0.68).toFixed(3) + ")";
        ctx.fillRect(sx, sy, segW, sliceH);

        // Crisp 1px bright horizontal telemetry hairline tick
        if (rand() < 0.6) {
          ctx.fillStyle = "rgba(255, 255, 255, " + (barAlpha * 0.65).toFixed(3) + ")";
          ctx.fillRect(0, sy, width, 1);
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
      // Stateless retro-signal shader
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.digital-glitch-section",
    primitive: "retro-signal",
    createInstance,
  };
}

export const DIGITAL_GLITCH_SECTION_PRIMITIVE: ProceduralPrimitiveFactory =
  createDigitalGlitchSectionPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeDigitalGlitchSectionSource(): string {
  return `(${createDigitalGlitchSectionPrimitive.toString()})`;
}

/**
 * Self-contained Scanline Sweep (`retro-signal`, `proc.scanline-sweep`).
 * Ambient Loop: Subtle crisp editorial micro-scanlines paired with a delicate
 * vertical telemetry sweep bar looping seamlessly (`0..1`) without obscuring copy.
 */
export function createScanlineSweepPrimitive(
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

    const lineRgb = math.parseHexRgb(strParam(params, "lineColor", "#4E7276"), [78, 114, 118]);
    const opacityPct = math.clamp(numParam(params, "opacity", 18), 5, 45);
    const beamIntensity = math.clamp(numParam(params, "beamIntensity", 0.45), 0, 1);

    let width = Math.max(1, context.width);
    let height = Math.max(1, context.height);
    let dpr = Math.max(0.5, context.dpr || 1);

    function render(rawProgress: number): void {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Ambient loop: clear no-op under reduced motion
      if (reducedMotion) {
        ctx.restore();
        return;
      }

      const raw = Number.isFinite(rawProgress) ? rawProgress : 0;
      const p = ((raw % 1) + 1) % 1;
      const [lr, lg, lb] = lineRgb;

      // Subtle crisp 4px micro-scanline field (restrained so typography always stays razor sharp)
      const lineAlpha = Math.min(0.16, (opacityPct / 100) * 0.36);
      if (lineAlpha > 0.005) {
        ctx.fillStyle = "rgba(" + lr + "," + lg + "," + lb + "," + lineAlpha.toFixed(3) + ")";
        const step = 4;
        for (let y = 0; y < height; y += step) {
          ctx.fillRect(0, y, width, 1);
        }
      }

      // Delicate vertical telemetry sweep bar wrapping cleanly from just above top to just below bottom
      if (beamIntensity > 0.02) {
        const beamH = Math.max(36, Math.min(140, height * 0.16));
        const beamTop = p * (height + beamH) - beamH;
        const beamPeakA = Math.min(0.22, beamIntensity * 0.24 * (0.45 + 0.55 * (opacityPct / 45)));

        const bg = ctx.createLinearGradient(0, beamTop, 0, beamTop + beamH);
        bg.addColorStop(0, "rgba(" + lr + "," + lg + "," + lb + ",0)");
        bg.addColorStop(0.76, "rgba(" + lr + "," + lg + "," + lb + "," + (beamPeakA * 0.65).toFixed(3) + ")");
        bg.addColorStop(0.96, "rgba(" + lr + "," + lg + "," + lb + "," + beamPeakA.toFixed(3) + ")");
        bg.addColorStop(1, "rgba(" + lr + "," + lg + "," + lb + ",0)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, beamTop, width, beamH);

        // Crisp 1px leading telemetry hairline at bottom of sweep beam
        const leadY = beamTop + beamH - 1.5;
        if (leadY >= 0 && leadY <= height) {
          ctx.fillStyle =
            "rgba(" +
            Math.min(255, lr + 55) +
            "," +
            Math.min(255, lg + 55) +
            "," +
            Math.min(255, lb + 55) +
            "," +
            Math.min(0.45, beamPeakA * 2.1).toFixed(3) +
            ")";
          ctx.fillRect(0, leadY, width, 1);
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
      // Stateless ambient loop
    }

    return { render, resize, destroy };
  }

  return {
    effectId: "proc.scanline-sweep",
    primitive: "retro-signal",
    createInstance,
  };
}

export const SCANLINE_SWEEP_PRIMITIVE: ProceduralPrimitiveFactory =
  createScanlineSweepPrimitive(PROCEDURAL_MATH_KERNEL);

export function serializeScanlineSweepSource(): string {
  return `(${createScanlineSweepPrimitive.toString()})`;
}
