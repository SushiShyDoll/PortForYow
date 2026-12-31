import { resolveCssEasing } from "./schema";
import type {
  AnimatableProperty,
  ChannelSample,
  ComposedChannelOutput,
  MotionBinding,
  MotionTrack,
  MotionTriggerType,
} from "./types";

const TRIGGER_PRIORITY_TIER: Record<MotionTriggerType, number> = {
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
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function cubicBezierAt(t: number, x1: number, y1: number, x2: number, y2: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // Newton-Raphson solve for parameter u where BezierX(u) === t
  const sampleX = (u: number) => ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
  const sampleDX = (u: number) => (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;
  const sampleY = (u: number) => ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;

  let u = t;
  for (let i = 0; i < 6; i += 1) {
    const err = sampleX(u) - t;
    const d = sampleDX(u);
    if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
    u = clamp01(u - err / d);
  }
  return sampleY(u);
}

export function evaluateEasing(easingRaw: string | undefined, tRaw: number): number {
  const t = clamp01(tRaw);
  const css = resolveCssEasing(easingRaw);
  if (css === "linear") return t;
  if (css === "ease") return cubicBezierAt(t, 0.25, 0.1, 0.25, 1);
  if (css === "ease-in") return cubicBezierAt(t, 0.42, 0, 1, 1);
  if (css === "ease-out") return cubicBezierAt(t, 0, 0, 0.58, 1);
  if (css === "ease-in-out") return cubicBezierAt(t, 0.42, 0, 0.58, 1);

  const cb = css.match(
    /^cubic-bezier\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)$/
  );
  if (cb) {
    return cubicBezierAt(t, Number(cb[1]), Number(cb[2]), Number(cb[3]), Number(cb[4]));
  }

  const st = css.match(/^steps\(\s*(\d+)/);
  if (st) {
    const count = Math.max(1, Number(st[1]));
    return Math.min(1, Math.floor(t * count) / count);
  }
  return t;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim();
  const m6 = clean.match(/^#([0-9a-f]{6})$/i);
  if (m6) {
    const n = parseInt(m6[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m3 = clean.match(/^#([0-9a-f]{3})$/i);
  if (m3) {
    const s = m3[1];
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)];
  }
  return null;
}

function interpolateValue(a: number | string, b: number | string, easedT: number): number | string {
  if (typeof a === "number" && typeof b === "number") {
    return Number((a + (b - a) * easedT).toFixed(4));
  }
  if (typeof a === "string" && typeof b === "string") {
    const ra = parseHexRgb(a);
    const rb = parseHexRgb(b);
    if (ra && rb) {
      const r = Math.round(ra[0] + (rb[0] - ra[0]) * easedT);
      const g = Math.round(ra[1] + (rb[1] - ra[1]) * easedT);
      const bl = Math.round(ra[2] + (rb[2] - ra[2]) * easedT);
      return `rgb(${r}, ${g}, ${bl})`;
    }
  }
  return easedT < 0.5 ? a : b;
}

/**
 * Evaluates a single keyframe track at normalized progress `p in [0..1]`.
 */
export function evaluateTrackAt(
  track: MotionTrack,
  progress: number,
  defaultEasing?: string
): number | string | undefined {
  if (track.enabled === false || track.keyframes.length === 0) return undefined;
  const kfs = [...track.keyframes].sort((a, b) => a.offset - b.offset);
  const p = clamp01(progress);

  if (p <= kfs[0].offset) return kfs[0].value;
  if (p >= kfs[kfs.length - 1].offset) return kfs[kfs.length - 1].value;

  for (let i = 0; i < kfs.length - 1; i += 1) {
    const cur = kfs[i];
    const next = kfs[i + 1];
    if (p >= cur.offset && p <= next.offset) {
      const span = next.offset - cur.offset;
      if (span <= 1e-6) return next.value;
      const localT = (p - cur.offset) / span;
      const easedT = evaluateEasing(cur.easing ?? defaultEasing, localT);
      return interpolateValue(cur.value, next.value, easedT);
    }
  }
  return kfs[kfs.length - 1].value;
}

/**
 * Evaluates all enabled tracks of a MotionBinding at progress `p in [0..1]`,
 * applying optional mobile intensity scaling to travel/rotation/scale deltas.
 */
export function evaluateBindingAt(
  binding: MotionBinding,
  progress: number,
  options: { intensityScale?: number } = {}
): Partial<Record<AnimatableProperty, number | string>> {
  const out: Partial<Record<AnimatableProperty, number | string>> = {};
  const intensity =
    options.intensityScale != null && Number.isFinite(options.intensityScale)
      ? Math.max(0, Math.min(2, options.intensityScale))
      : 1;

  for (const track of binding.tracks) {
    if (track.enabled === false) continue;
    const rawVal = evaluateTrackAt(track, progress, binding.timing.easing);
    if (rawVal === undefined) continue;

    if (typeof rawVal === "number" && intensity !== 1) {
      if (track.property === "x" || track.property === "y" || track.property === "rotate" || track.property === "blur") {
        out[track.property] = Number((rawVal * intensity).toFixed(4));
        continue;
      }
      if (track.property === "scaleX" || track.property === "scaleY") {
        out[track.property] = Number((1 + (rawVal - 1) * intensity).toFixed(4));
        continue;
      }
    }
    out[track.property] = rawVal;
  }

  return out;
}

function effectiveSampleWeight(sample: ChannelSample): number {
  const tier = TRIGGER_PRIORITY_TIER[sample.triggerType] ?? 200;
  return tier * 10000 + sample.priority * 100 + sample.orderIndex;
}

/**
 * Deterministic Channel-Level Motion Compositor (Amendment 2).
 *
 * Instead of relying on WAAPI property replacement across competing tracks,
 * this merges independent channels (`x` + `y` -> CSS `translate`,
 * `scaleX` + `scaleY` -> CSS `scale`, `rotate` -> CSS `rotate`,
 * `clipInset*` -> `clip-path: inset(...)`) while resolving same-channel conflicts
 * deterministically via trigger tier > binding.priority > declaration order.
 *
 * Because all motion transforms emit CSS Individual Transform Properties
 * (`translate`, `scale`, `rotate`), user base placement/rotation/flip on
 * `el.style.transform` is NEVER clobbered.
 */
export function composeChannelsForElement(samples: ChannelSample[]): ComposedChannelOutput {
  const merged: Partial<Record<AnimatableProperty, number | string>> = {};
  const winners: Partial<Record<AnimatableProperty, string>> = {};
  const seenCounts: Partial<Record<AnimatableProperty, number>> = {};
  let winningTransformOrigin: string | undefined;
  let bestOriginWeight = -Infinity;

  const sorted = [...samples].sort((a, b) => effectiveSampleWeight(a) - effectiveSampleWeight(b));

  for (const sample of sorted) {
    const w = effectiveSampleWeight(sample);
    if (sample.transformOrigin && w >= bestOriginWeight) {
      bestOriginWeight = w;
      winningTransformOrigin = sample.transformOrigin;
    }
    for (const [propKey, val] of Object.entries(sample.values) as Array<
      [AnimatableProperty, number | string]
    >) {
      if (val === undefined) continue;
      seenCounts[propKey] = (seenCounts[propKey] ?? 0) + 1;
      merged[propKey] = val;
      winners[propKey] = sample.bindingId;
    }
  }

  const conflicts = (Object.entries(seenCounts) as Array<[AnimatableProperty, number]>)
    .filter(([, count]) => count > 1)
    .map(([prop]) => prop);

  const out: ComposedChannelOutput = { winners, conflicts };

  if (merged.x !== undefined || merged.y !== undefined) {
    const tx = typeof merged.x === "number" ? merged.x : 0;
    const ty = typeof merged.y === "number" ? merged.y : 0;
    out.translate = `${tx}px ${ty}px`;
  }

  if (merged.scaleX !== undefined || merged.scaleY !== undefined) {
    const sx = typeof merged.scaleX === "number" ? merged.scaleX : 1;
    const sy = typeof merged.scaleY === "number" ? merged.scaleY : 1;
    out.scale = `${sx} ${sy}`;
  }

  if (merged.rotate !== undefined && typeof merged.rotate === "number") {
    out.rotate = `${merged.rotate}deg`;
  }

  if (merged.opacity !== undefined && typeof merged.opacity === "number") {
    out.opacity = String(Number((Math.max(0, Math.min(100, merged.opacity)) / 100).toFixed(4)));
  }

  if (merged.blur !== undefined && typeof merged.blur === "number") {
    out.filter = merged.blur > 0.01 ? `blur(${merged.blur}px)` : "none";
  }

  if (merged.radius !== undefined && typeof merged.radius === "number") {
    out.borderRadius = `${Math.max(0, merged.radius)}px`;
  }

  if (
    merged.clipInsetTop !== undefined ||
    merged.clipInsetRight !== undefined ||
    merged.clipInsetBottom !== undefined ||
    merged.clipInsetLeft !== undefined
  ) {
    const top = typeof merged.clipInsetTop === "number" ? merged.clipInsetTop : 0;
    const right = typeof merged.clipInsetRight === "number" ? merged.clipInsetRight : 0;
    const bottom = typeof merged.clipInsetBottom === "number" ? merged.clipInsetBottom : 0;
    const left = typeof merged.clipInsetLeft === "number" ? merged.clipInsetLeft : 0;
    out.clipPath = `inset(${top}% ${right}% ${bottom}% ${left}%)`;
  }

  if (typeof merged.color === "string") {
    out.color = merged.color;
  }

  if (typeof merged.bgColor === "string") {
    out.backgroundColor = merged.bgColor;
  }

  if (winningTransformOrigin) {
    out.transformOrigin = winningTransformOrigin;
  }

  return out;
}

/**
 * Converts a single MotionBinding's channel tracks into a WAAPI Keyframe array
 * using CSS Individual Transform Properties (`translate`, `scale`, `rotate`),
 * guaranteeing base `el.style.transform` (`x`, `y`, `rot`, `flipX`, `flipY`) is untouched.
 */
export function buildWaapiKeyframesForBinding(
  binding: MotionBinding,
  options: { intensityScale?: number; sampleCount?: number } = {}
): Keyframe[] {
  const offsetSet = new Set<number>([0, 1]);
  let hasCustomSegmentEasing = false;

  for (const track of binding.tracks) {
    if (track.enabled === false) continue;
    for (const kf of track.keyframes) {
      offsetSet.add(clamp01(kf.offset));
      if (kf.easing) hasCustomSegmentEasing = true;
    }
  }

  // If multiple tracks have staggered offsets or per-segment easings, add fine sampling
  // so WAAPI reproduces exact per-track easing curves without channel interference.
  if (hasCustomSegmentEasing || offsetSet.size > 2) {
    const steps = Math.max(8, Math.min(24, options.sampleCount ?? 12));
    for (let i = 1; i < steps; i += 1) {
      offsetSet.add(Number((i / steps).toFixed(4)));
    }
  }

  const offsets = Array.from(offsetSet).sort((a, b) => a - b);
  return offsets.map((offset) => {
    const values = evaluateBindingAt(binding, offset, options);
    const composed = composeChannelsForElement([
      {
        bindingId: binding.id,
        triggerType: binding.trigger.type,
        priority: binding.priority,
        orderIndex: 0,
        values,
        transformOrigin: binding.timing.transformOrigin,
      },
    ]);

    const frame: Keyframe = { offset };
    if (composed.translate !== undefined) frame.translate = composed.translate;
    if (composed.scale !== undefined) frame.scale = composed.scale;
    if (composed.rotate !== undefined) frame.rotate = composed.rotate;
    if (composed.opacity !== undefined) frame.opacity = Number(composed.opacity);
    if (composed.filter !== undefined) frame.filter = composed.filter;
    if (composed.borderRadius !== undefined) frame.borderRadius = composed.borderRadius;
    if (composed.clipPath !== undefined) frame.clipPath = composed.clipPath;
    if (composed.color !== undefined) frame.color = composed.color;
    if (composed.backgroundColor !== undefined) frame.backgroundColor = composed.backgroundColor;
    return frame;
  });
}
