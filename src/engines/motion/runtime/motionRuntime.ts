import { resolveMotionDependencies } from "@/domain/motion/dependencyGraph";
import { resolveCssEasing, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import {
  MOTION_CORE_KERNEL,
  type KernelRunInput,
  type KernelSavedInlineStyles,
} from "@/engines/motion/runtime/sharedMotionKernel";
import type {
  ComposedChannelOutput,
  MotionBinding,
  MotionTriggerConfig,
} from "@/domain/motion/types";
import type { ProceduralOverlayHost } from "@/engines/motion/procedural/types";

export interface SectionStaggerEntry {
  enabled: boolean;
  intervalMs: number;
}

export interface MotionRuntimeOptions {
  device: "desktop" | "mobile";
  reducedMotion?: boolean;
  continuousPaused?: boolean;
  /** Explicit scroll container for IntersectionObserver & scrollProgress (falls back to nearest scrollable ancestor or document viewport) */
  scrollRoot?: HTMLElement | null;
  /** Optional per-section child entrance stagger config (disabled by default) */
  sectionStaggerBySecId?: Record<string, SectionStaggerEntry>;
  /** Optional hook notified when a binding finishes (useful for diagnostics & tests) */
  onBindingComplete?: (bindingId: string) => void;
}

export interface MotionRuntimeController {
  pauseContinuous(): void;
  resumeContinuous(): void;
  replayTarget(targetId: string): void;
  replayAll(): void;
  /** Deterministic scrub for a single binding at elapsed milliseconds `timeMs` */
  scrubBinding(bindingId: string, timeMs: number): ComposedChannelOutput | null;
  getComposedStateForTarget(targetId: string): ComposedChannelOutput | null;
  destroy(): void;
}

type SavedInlineStyles = KernelSavedInlineStyles;

interface ActiveRun {
  binding: MotionBinding;
  trigger: MotionTriggerConfig;
  orderIndex: number;
  startTimeMs: number;
  durationMs: number;
  delayMs: number;
  iterations: number | "infinite";
  direction: MotionBinding["timing"]["direction"];
  fillMode: MotionBinding["timing"]["fillMode"];
  intensityScale: number;
  pausedAtMs: number | null;
  completed: boolean;
  isContinuous: boolean;
  /** Current normalized progress in [0..1] */
  progress: number;
}

function findTargetElement(rootEl: HTMLElement, binding: MotionBinding): HTMLElement | null {
  const esc =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(binding.targetId)
      : binding.targetId.replace(/"/g, '\\"');
  if (binding.targetType === "section") {
    return rootEl.querySelector<HTMLElement>(`.pf-section-wrap[data-sec-id="${esc}"]`);
  }
  return rootEl.querySelector<HTMLElement>(`[data-el-id="${esc}"]`);
}

function resolveScrollContainer(rootEl: HTMLElement, explicit?: HTMLElement | null): HTMLElement | null {
  if (explicit) return explicit;
  if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") return null;
  let cur: HTMLElement | null = rootEl.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if (oy === "auto" || oy === "scroll" || cur.classList.contains("canvas-viewport")) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function resolveEffectiveBinding(
  binding: MotionBinding,
  device: "desktop" | "mobile",
  reducedMotion: boolean
): {
  enabled: boolean;
  durationMs: number;
  delayMs: number;
  iterations: number | "infinite";
  intensityScale: number;
  effectiveBinding: MotionBinding;
} {
  const mobileOv = device === "mobile" ? binding.responsive?.mobile : undefined;
  const enabled = mobileOv?.enabled !== undefined ? mobileOv.enabled : binding.enabled;
  if (!enabled) {
    return {
      enabled: false,
      durationMs: binding.timing.durationMs,
      delayMs: binding.timing.delayMs,
      iterations: binding.timing.iterations,
      intensityScale: 1,
      effectiveBinding: binding,
    };
  }

  const durationMs = mobileOv?.timing?.durationMs ?? binding.timing.durationMs;
  const delayMs = mobileOv?.timing?.delayMs ?? binding.timing.delayMs;
  const iterations = mobileOv?.timing?.iterations ?? binding.timing.iterations;
  const intensityScale = mobileOv?.intensityScale ?? 1;

  if (reducedMotion) {
    if (
      binding.reducedMotion === "disable" ||
      binding.trigger.type === "loop" ||
      binding.trigger.type === "scrollProgress" ||
      iterations === "infinite"
    ) {
      return {
        enabled: false,
        durationMs: 0,
        delayMs: 0,
        iterations: 1,
        intensityScale: 0,
        effectiveBinding: binding,
      };
    }
    if (binding.reducedMotion === "instant") {
      return {
        enabled: true,
        durationMs: 1,
        delayMs: 0,
        iterations: 1,
        intensityScale: 0,
        effectiveBinding:
          binding.kind === "procedural"
            ? binding
            : {
                ...binding,
                tracks: binding.tracks.filter((t) => t.property === "opacity"),
              },
      };
    }
    // "fade": gentle <= 180ms opacity-only transition (or gentle procedural veil fade <= 260ms)
    if (binding.kind === "procedural") {
      return {
        enabled: true,
        durationMs: Math.min(260, durationMs),
        delayMs: Math.min(120, delayMs),
        iterations: 1,
        intensityScale: 0,
        effectiveBinding: binding,
      };
    }
    return {
      enabled: true,
      durationMs: Math.min(180, durationMs),
      delayMs: Math.min(120, delayMs),
      iterations: 1,
      intensityScale: 0,
      effectiveBinding: {
        ...binding,
        tracks: [
          {
            id: `${binding.id}_rm_fade`,
            property: "opacity",
            unit: "%",
            enabled: true,
            keyframes: [
              { id: `${binding.id}_rm_0`, offset: 0, value: 0 },
              { id: `${binding.id}_rm_1`, offset: 1, value: 100 },
            ],
          },
        ],
      },
    };
  }

  return {
    enabled: true,
    durationMs,
    delayMs,
    iterations,
    intensityScale,
    effectiveBinding: binding,
  };
}

/**
 * Framework-independent Motion Runtime (zero React/Zustand imports).
 * Shared identically between React Studio Preview, Showcase Inspect,
 * and Standalone HTML / Offline ZIP exports.
 */
export function mountMotionRuntime(
  rootEl: HTMLElement,
  rawBindings: MotionBinding[],
  options: MotionRuntimeOptions
): MotionRuntimeController {
  const { slice } = sanitizeMotionDocumentSlice({ version: 1, bindings: rawBindings });
  const graph = resolveMotionDependencies(slice.bindings);
  const device = options.device;

  const prefersReducedMq =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  let reducedMotion = options.reducedMotion ?? Boolean(prefersReducedMq?.matches);
  let continuousPaused = Boolean(options.continuousPaused);

  const isCoarsePointer =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(hover: none)").matches
      : false;

  const savedByEl = new Map<HTMLElement, SavedInlineStyles>();
  const runsByEl = new Map<HTMLElement, ActiveRun[]>();
  const lastComposedByTarget = new Map<string, ComposedChannelOutput>();
  const bindingToEl = new Map<string, HTMLElement>();
  const bindingById = new Map<string, MotionBinding>();
  const orderIndexById = new Map<string, number>();
  const staggerDelayByBindingId = new Map<string, number>();
  const pendingSectionRevealIds = new Set<string>();
  const revealedSectionIds = new Set<string>();
  const waitingForParentSec = new Map<string, string[]>();
  const cleanups: Array<() => void> = [];
  const offscreenEls = new Set<HTMLElement>();
  const scrollRoot = resolveScrollContainer(rootEl, options.scrollRoot);

  // Lazy-loaded Procedural Canvas 2D overlay host (0 bytes loaded unless >= 1 procedural binding exists)
  let proceduralHost: ProceduralOverlayHost | null = null;
  let proceduralHostLoading = false;
  const pendingProceduralOps = new Map<
    string,
    { binding: MotionBinding; el: HTMLElement; progress: number; complete: boolean }
  >();

  const evalProceduralProgress = (binding: MotionBinding, rawProgress: number): number => {
    const defaultEasingCss = resolveCssEasing(binding.timing.easing);
    const fxTrack = binding.tracks.find((t) => t.enabled !== false && t.property === "effectProgress");
    if (fxTrack && fxTrack.keyframes.length > 0) {
      const kfs: Array<[number, number | string, string]> = fxTrack.keyframes.map((kf) => [
        kf.offset,
        kf.value,
        kf.easing ? resolveCssEasing(kf.easing) : "",
      ]);
      const v = MOTION_CORE_KERNEL.evalTrack(kfs, rawProgress, defaultEasingCss);
      if (typeof v === "number" && Number.isFinite(v)) {
        return Math.max(0, Math.min(1, v));
      }
    }
    return Math.max(0, Math.min(1, MOTION_CORE_KERNEL.evalEase(defaultEasingCss, rawProgress)));
  };

  const ensureProceduralHost = () => {
    if (destroyed || proceduralHost || proceduralHostLoading) return;
    proceduralHostLoading = true;
    void import("@/engines/motion/procedural/proceduralRuntime")
      .then(({ ProceduralOverlayManager }) => {
        if (destroyed) return;
        proceduralHost = new ProceduralOverlayManager();
        for (const [bid, op] of pendingProceduralOps.entries()) {
          if (op.complete) {
            proceduralHost.completeBinding(bid);
            continue;
          }
          const mounted = proceduralHost.mountBinding(op.binding, op.el, {
            device,
            reducedMotion,
            initialProgress: op.progress,
            onFailOpen: (failedId) => failOpenBinding(failedId),
          });
          if (!mounted) {
            failOpenBinding(bid);
          }
        }
        pendingProceduralOps.clear();
      })
      .catch(() => {
        proceduralHostLoading = false;
        const failedIds = Array.from(pendingProceduralOps.keys());
        pendingProceduralOps.clear();
        for (const fid of failedIds) failOpenBinding(fid);
      });
  };

  const renderProceduralBindingNow = (
    binding: MotionBinding,
    el: HTMLElement,
    easedProgress: number
  ) => {
    if (destroyed) return;
    if (!proceduralHost) {
      pendingProceduralOps.set(binding.id, {
        binding,
        el,
        progress: easedProgress,
        complete: false,
      });
      ensureProceduralHost();
      return;
    }
    if (!proceduralHost.hasBinding(binding.id)) {
      const mounted = proceduralHost.mountBinding(binding, el, {
        device,
        reducedMotion,
        initialProgress: easedProgress,
        onFailOpen: (failedId) => failOpenBinding(failedId),
      });
      if (!mounted) {
        failOpenBinding(binding.id);
      }
      return;
    }
    proceduralHost.renderBinding(binding.id, easedProgress);
  };

  const completeProceduralBindingNow = (bindingId: string) => {
    pendingProceduralOps.delete(bindingId);
    proceduralHost?.completeBinding(bindingId);
  };

  const unmountProceduralBindingNow = (bindingId: string) => {
    pendingProceduralOps.delete(bindingId);
    proceduralHost?.unmountBinding(bindingId);
  };

  let rafId: number | null = null;
  let destroyed = false;

  const ensureSaved = (el: HTMLElement): SavedInlineStyles => {
    let saved = savedByEl.get(el);
    if (!saved) {
      saved = MOTION_CORE_KERNEL.captureInlineStyles(el);
      savedByEl.set(el, saved);
    }
    return saved;
  };

  const renderElementNow = (el: HTMLElement): ComposedChannelOutput | null => {
    const runs = runsByEl.get(el);
    const saved = savedByEl.get(el);
    if (!saved) return null;
    if (!runs || runs.length === 0) {
      MOTION_CORE_KERNEL.restoreInlineStyles(el, saved);
      return null;
    }

    const cssRuns: ActiveRun[] = [];
    for (const run of [...runs]) {
      if (run.binding.kind === "procedural") {
        const fxProg = evalProceduralProgress(run.binding, run.progress);
        renderProceduralBindingNow(run.binding, el, fxProg);
      } else {
        cssRuns.push(run);
      }
    }

    if (cssRuns.length === 0) {
      return null;
    }

    const kernelRuns: KernelRunInput[] = cssRuns.map((run) => ({
      bindingId: run.binding.id,
      triggerType: run.trigger.type,
      priority: run.binding.priority,
      orderIndex: run.orderIndex,
      progress: run.progress,
      defaultEasingCss: resolveCssEasing(run.binding.timing.easing),
      intensityScale: run.intensityScale,
      transformOrigin: run.binding.timing.transformOrigin,
      tracks: run.binding.tracks
        .filter((t) => t.enabled !== false)
        .map((t) => ({
          property: t.property,
          keyframes: t.keyframes.map((kf) => [
            kf.offset,
            kf.value,
            kf.easing ? resolveCssEasing(kf.easing) : "",
          ]),
        })),
    }));

    const composed = MOTION_CORE_KERNEL.composeRuns(kernelRuns);
    MOTION_CORE_KERNEL.applyComposedStyles(el, composed, saved);
    const targetId = el.dataset.elId || el.dataset.secId || "";
    if (targetId) lastComposedByTarget.set(targetId, composed);
    return composed;
  };

  const triggerDependents = (completedBindingId: string) => {
    const deps = graph.dependentsById[completedBindingId] || [];
    for (const depId of deps) {
      startBindingById(depId);
    }
  };

  const scheduleTick = () => {
    if (destroyed || rafId !== null) return;
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") return;
    rafId = window.requestAnimationFrame(tick);
  };

  const tick = (nowMs: number) => {
    rafId = null;
    if (destroyed) return;
    let needsNextFrame = false;

    for (const [el, runs] of runsByEl.entries()) {
      const isOffscreen = offscreenEls.has(el);
      const completedNow: string[] = [];
      let dirty = false;

      for (let i = runs.length - 1; i >= 0; i -= 1) {
        const run = runs[i];
        if (run.completed) continue;

        if (run.isContinuous && (continuousPaused || isOffscreen)) {
          if (run.pausedAtMs === null) run.pausedAtMs = nowMs;
          continue;
        }
        if (run.pausedAtMs !== null) {
          run.startTimeMs += nowMs - run.pausedAtMs;
          run.pausedAtMs = null;
        }

        const { progress, finished } = MOTION_CORE_KERNEL.resolveProgress(
          nowMs - run.startTimeMs,
          run.durationMs,
          run.delayMs,
          run.iterations,
          run.direction
        );
        run.progress = progress;
        dirty = true;

        if (finished) {
          run.completed = true;
          completedNow.push(run.binding.id);
          if (run.binding.kind === "procedural") {
            runs.splice(i, 1);
            completeProceduralBindingNow(run.binding.id);
          } else if (run.fillMode === "none" || run.fillMode === "backwards") {
            runs.splice(i, 1);
          }
        } else {
          needsNextFrame = true;
        }
      }

      if (dirty) {
        renderElementNow(el);
      }

      for (const doneId of completedNow) {
        options.onBindingComplete?.(doneId);
        triggerDependents(doneId);
      }
    }

    if (needsNextFrame && !destroyed) {
      scheduleTick();
    }
  };

  const isClipProp = (p: string) =>
    p === "clipInsetTop" || p === "clipInsetRight" || p === "clipInsetBottom" || p === "clipInsetLeft";

  const failOpenBinding = (bindingId: string) => {
    const raw = bindingById.get(bindingId);
    const el = bindingToEl.get(bindingId);
    unmountProceduralBindingNow(bindingId);
    if (el) {
      const list = runsByEl.get(el);
      if (list) {
        const idx = list.findIndex((r) => r.binding.id === bindingId);
        if (idx >= 0) list.splice(idx, 1);
      }
      const saved = savedByEl.get(el);
      if (saved) {
        try {
          if (!list || list.length === 0) MOTION_CORE_KERNEL.restoreInlineStyles(el, saved);
          else renderElementNow(el);
        } catch {
          MOTION_CORE_KERNEL.restoreInlineStyles(el, saved);
        }
      }
    }
    if (raw?.targetType === "section") {
      releaseChildrenWaitingForSection(raw.targetId);
    }
    triggerDependents(bindingId);
  };

  /**
   * Applies pre-reveal initial pose WITHOUT clip-path (QA-001):
   * Chromium clips IntersectionObserverEntry.intersectionRect by CSS clip-path, so applying
   * `clip-path: inset(0% 0% 100% 0%)` before observing collapses intersectionRatio to 0 and
   * deadlocks reveals. We hide via opacity/non-clip channels while awaiting intersection,
   * and engage clip-path the instant active playback starts in `startBindingById`.
   */
  const applyPreRevealPose = (bindingId: string) => {
    const raw = bindingById.get(bindingId);
    const el = bindingToEl.get(bindingId);
    if (!raw || !el) return;
    try {
      const eff = resolveEffectiveBinding(raw, device, reducedMotion);
      if (!eff.enabled) return;
      if (raw.timing.fillMode === "none" || raw.timing.fillMode === "forwards") return;
      if (reducedMotion && (raw.reducedMotion === "instant" || raw.reducedMotion === "disable")) return;
      if (eff.iterations === "infinite" && reducedMotion) return;

      const trigger = graph.effectiveTriggerById[bindingId] ?? raw.trigger;
      const initProgress =
        raw.timing.direction === "reverse" || raw.timing.direction === "alternate-reverse" ? 1 : 0;

      if (eff.effectiveBinding.kind === "procedural") {
        // Non-destructive procedural pre-reveal: keep underlying DOM visible (`opacity: 1`).
        // Checkpoint 5.4C perf hardening: defer heavy Canvas 2D / noise-field allocation for
        // far below-the-fold sections until they approach or enter the viewport.
        if (typeof window !== "undefined") {
          const r = el.getBoundingClientRect();
          const rootRect = scrollRoot ? scrollRoot.getBoundingClientRect() : null;
          const rootH = rootRect ? rootRect.height || window.innerHeight || 800 : window.innerHeight || 800;
          const rootBottom = rootRect ? rootRect.bottom : rootH;
          if (r.height > 0 && r.top > rootBottom + rootH * 0.5) {
            return;
          }
        }
        const fxProg = evalProceduralProgress(eff.effectiveBinding, initProgress);
        renderProceduralBindingNow(eff.effectiveBinding, el, fxProg);
        return;
      }

      const nonClipTracks = eff.effectiveBinding.tracks.filter((t) => !isClipProp(t.property));
      const hasOpacityTrack = nonClipTracks.some((t) => t.property === "opacity");
      const preTracks = hasOpacityTrack
        ? nonClipTracks
        : [
            ...nonClipTracks,
            {
              id: `${bindingId}_pre_op`,
              property: "opacity" as const,
              unit: "%" as const,
              enabled: true,
              keyframes: [
                { id: `${bindingId}_pre_op0`, offset: 0, value: 0 },
                { id: `${bindingId}_pre_op1`, offset: 1, value: 100 },
              ],
            },
          ];

      const holdRun: ActiveRun = {
        binding: { ...eff.effectiveBinding, tracks: preTracks },
        trigger,
        orderIndex: orderIndexById.get(bindingId) ?? 0,
        startTimeMs: 0,
        durationMs: eff.durationMs,
        delayMs: eff.delayMs,
        iterations: eff.iterations,
        direction: raw.timing.direction,
        fillMode: raw.timing.fillMode,
        intensityScale: eff.intensityScale,
        pausedAtMs: 0,
        completed: true,
        isContinuous: false,
        progress: initProgress,
      };
      ensureSaved(el);
      const list = runsByEl.get(el) ?? [];
      const existingIdx = list.findIndex((r) => r.binding.id === bindingId);
      if (existingIdx >= 0) list[existingIdx] = holdRun;
      else list.push(holdRun);
      runsByEl.set(el, list);
      renderElementNow(el);
    } catch {
      failOpenBinding(bindingId);
    }
  };

  const releaseChildrenWaitingForSection = (secId: string) => {
    pendingSectionRevealIds.delete(secId);
    revealedSectionIds.add(secId);
    const queued = waitingForParentSec.get(secId);
    if (!queued || queued.length === 0) return;
    waitingForParentSec.delete(secId);
    for (const childBindingId of queued) {
      startBindingById(childBindingId);
    }
  };

  const startBindingById = (bindingId: string) => {
    if (destroyed) return;
    const raw = bindingById.get(bindingId);
    const el = bindingToEl.get(bindingId);
    if (!raw || !el) return;

    try {
      const eff = resolveEffectiveBinding(raw, device, reducedMotion);
      const trigger = graph.effectiveTriggerById[bindingId] ?? raw.trigger;
      const isSectionEntrance = raw.targetType === "section" && trigger.type === "onEnterViewport";

      if (!eff.enabled) {
        if (isSectionEntrance) {
          releaseChildrenWaitingForSection(raw.targetId);
        }
        triggerDependents(bindingId);
        return;
      }
      if (
        eff.effectiveBinding.kind === "procedural" &&
        reducedMotion &&
        (raw.reducedMotion === "instant" || raw.reducedMotion === "disable")
      ) {
        unmountProceduralBindingNow(bindingId);
        if (isSectionEntrance) releaseChildrenWaitingForSection(raw.targetId);
        options.onBindingComplete?.(bindingId);
        triggerDependents(bindingId);
        return;
      }

      const staggerOffset = staggerDelayByBindingId.get(bindingId) ?? 0;
      const totalDelayMs = eff.delayMs + staggerOffset;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const isContinuous = trigger.type === "loop" || eff.iterations === "infinite";
      const run: ActiveRun = {
        binding: eff.effectiveBinding,
        trigger,
        orderIndex: orderIndexById.get(bindingId) ?? 0,
        startTimeMs: now,
        durationMs: eff.durationMs,
        delayMs: totalDelayMs,
        iterations: eff.iterations,
        direction: raw.timing.direction,
        fillMode: raw.timing.fillMode,
        intensityScale: eff.intensityScale,
        pausedAtMs: isContinuous && continuousPaused ? now : null,
        completed: false,
        isContinuous,
        progress: raw.timing.direction === "reverse" || raw.timing.direction === "alternate-reverse" ? 1 : 0,
      };

      ensureSaved(el);
      const list = runsByEl.get(el) ?? [];
      const existingIdx = list.findIndex((r) => r.binding.id === bindingId);
      if (existingIdx >= 0) list.splice(existingIdx, 1);
      list.push(run);
      runsByEl.set(el, list);

      if (run.fillMode === "backwards" || run.fillMode === "both" || run.delayMs === 0) {
        renderElementNow(el);
      }

      if (isSectionEntrance) {
        releaseChildrenWaitingForSection(raw.targetId);
      }

      if (eff.durationMs <= 1 && totalDelayMs === 0) {
        run.progress = 1;
        run.completed = true;
        if (run.binding.kind === "procedural") {
          const idx = list.indexOf(run);
          if (idx >= 0) list.splice(idx, 1);
          completeProceduralBindingNow(bindingId);
        } else {
          renderElementNow(el);
        }
        options.onBindingComplete?.(bindingId);
        triggerDependents(bindingId);
        return;
      }

      scheduleTick();
    } catch {
      failOpenBinding(bindingId);
    }
  };

  const stopBindingOnElement = (bindingId: string) => {
    unmountProceduralBindingNow(bindingId);
    const el = bindingToEl.get(bindingId);
    if (!el) return;
    const list = runsByEl.get(el);
    if (!list) return;
    const idx = list.findIndex((r) => r.binding.id === bindingId);
    if (idx >= 0) {
      list.splice(idx, 1);
      renderElementNow(el);
    }
  };

  /**
   * Smoothly reverses an interactive hover/focus binding (e.g. Magnetic Lift, QA-012)
   * back to its rest pose instead of snapping abruptly on pointerleave/focusout.
   */
  const reverseBindingOnElement = (bindingId: string) => {
    const raw = bindingById.get(bindingId);
    const el = bindingToEl.get(bindingId);
    if (!raw || !el) return;
    if (reducedMotion || raw.kind === "procedural") {
      stopBindingOnElement(bindingId);
      return;
    }
    const list = runsByEl.get(el);
    if (!list) return;
    const idx = list.findIndex((r) => r.binding.id === bindingId);
    if (idx < 0) return;
    const existing = list[idx];
    const currentProg = Math.max(0, Math.min(1, existing.progress));
    if (currentProg <= 0.01) {
      stopBindingOnElement(bindingId);
      return;
    }
    const returnDur = Math.max(60, Math.min(220, Math.round(existing.durationMs * currentProg)));
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    existing.startTimeMs = now - (1 - currentProg) * returnDur;
    existing.durationMs = returnDur;
    existing.delayMs = 0;
    existing.iterations = 1;
    existing.direction = "reverse";
    existing.fillMode = "none";
    existing.pausedAtMs = null;
    existing.completed = false;
    existing.isContinuous = false;
    scheduleTick();
  };

  // Pass 1: Register every resolvable target element before firing any immediate triggers
  // so synchronous `afterMotion` chains (e.g. `reducedMotion: "instant"`) always find dependents.
  const registeredEntries: Array<{ binding: MotionBinding; el: HTMLElement }> = [];
  graph.orderedBindings.forEach((binding, idx) => {
    const el = findTargetElement(rootEl, binding);
    if (!el) return;
    bindingById.set(binding.id, binding);
    bindingToEl.set(binding.id, el);
    orderIndexById.set(binding.id, idx);
    ensureSaved(el);
    registeredEntries.push({ binding, el });
  });

  // Pass 1b: Compute deterministic section-level child entrance stagger (disabled unless opted in per section)
  const staggerCfg = options.sectionStaggerBySecId;
  if (staggerCfg && Object.keys(staggerCfg).length > 0 && !reducedMotion) {
    const domOrderByEl = new Map<HTMLElement, number>();
    rootEl.querySelectorAll<HTMLElement>("[data-el-id]").forEach((node, idx) => {
      domOrderByEl.set(node, idx);
    });

    const entranceBySec = new Map<string, Array<{ binding: MotionBinding; domIdx: number }>>();
    for (const { binding, el } of registeredEntries) {
      if (binding.targetType === "section") continue;
      const eff = resolveEffectiveBinding(binding, device, reducedMotion);
      if (!eff.enabled) continue;
      const trig = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
      const isContinuous = trig.type === "loop" || eff.iterations === "infinite";
      // Stagger applies ONLY to primary entrance triggers; afterMotion chains keep their own dependency timing
      if (isContinuous || (trig.type !== "onEnterViewport" && trig.type !== "onLoad")) continue;
      const parentSecEl = el.closest<HTMLElement>(".pf-section-wrap[data-sec-id]");
      const secId = parentSecEl?.dataset.secId;
      if (!secId || !staggerCfg[secId]?.enabled) continue;
      const list = entranceBySec.get(secId) ?? [];
      list.push({ binding, domIdx: domOrderByEl.get(el) ?? 0 });
      entranceBySec.set(secId, list);
    }

    for (const [secId, entries] of entranceBySec.entries()) {
      const intervalMs = Math.min(600, Math.max(20, Math.round(staggerCfg[secId].intervalMs)));
      entries.sort((a, b) => a.domIdx - b.domIdx || (orderIndexById.get(a.binding.id) ?? 0) - (orderIndexById.get(b.binding.id) ?? 0));
      const seenElOrder = new Map<string, number>();
      let step = 0;
      for (const item of entries) {
        let elStep = seenElOrder.get(item.binding.targetId);
        if (elStep === undefined) {
          elStep = step;
          seenElOrder.set(item.binding.targetId, elStep);
          step += 1;
        }
        staggerDelayByBindingId.set(item.binding.id, elStep * intervalMs);
      }
    }
  }

  // Pass 2: Wire triggers & fire initial onLoad/loop bindings
  const viewportBindings: Array<{
    binding: MotionBinding;
    trigger: MotionTriggerConfig;
    el: HTMLElement;
    parentSecId: string | null;
  }> = [];
  const scrollBindings: Array<{ binding: MotionBinding; trigger: MotionTriggerConfig; el: HTMLElement }> = [];
  const offscreenPauseEls = new Set<HTMLElement>();

  // Identify sections that have a pending scroll-reveal entrance so nested children never finish before parent reveals
  for (const { binding } of registeredEntries) {
    if (binding.targetType !== "section") continue;
    const eff = resolveEffectiveBinding(binding, device, reducedMotion);
    if (!eff.enabled) continue;
    const trig = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
    if (trig.type === "onEnterViewport") {
      pendingSectionRevealIds.add(binding.targetId);
    }
  }

  registeredEntries.forEach(({ binding, el }) => {
    const eff = resolveEffectiveBinding(binding, device, reducedMotion);
    if (!eff.enabled) return;

    const trigger = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
    const parentSecId =
      binding.targetType === "section"
        ? null
        : (el.closest<HTMLElement>(".pf-section-wrap[data-sec-id]")?.dataset.secId ?? null);

    if (trigger.type === "onLoad" || trigger.type === "loop") {
      if (trigger.type === "loop" || eff.iterations === "infinite") offscreenPauseEls.add(el);
      if (
        trigger.type === "onLoad" &&
        parentSecId &&
        pendingSectionRevealIds.has(parentSecId) &&
        !revealedSectionIds.has(parentSecId)
      ) {
        applyPreRevealPose(binding.id);
        const list = waitingForParentSec.get(parentSecId) ?? [];
        list.push(binding.id);
        waitingForParentSec.set(parentSecId, list);
      } else {
        startBindingById(binding.id);
      }
    } else if (trigger.type === "scrollProgress") {
      scrollBindings.push({ binding, trigger, el });
    } else if (trigger.type === "onEnterViewport" || trigger.type === "onLeaveViewport") {
      if (trigger.type === "onEnterViewport") {
        applyPreRevealPose(binding.id);
      }
      viewportBindings.push({ binding, trigger, el, parentSecId });
    } else if (trigger.type === "onHover") {
      if (isCoarsePointer) {
        if (trigger.touchFallback === "onEnterViewport") {
          applyPreRevealPose(binding.id);
          viewportBindings.push({
            binding,
            trigger: { type: "onEnterViewport", threshold: 0.15, once: true },
            el,
            parentSecId,
          });
        } else if (trigger.touchFallback !== "none") {
          let active = false;
          const onClick = () => {
            active = !active;
            if (active) startBindingById(binding.id);
            else reverseBindingOnElement(binding.id);
          };
          el.addEventListener("click", onClick);
          cleanups.push(() => el.removeEventListener("click", onClick));
        }
      } else {
        const onEnter = () => startBindingById(binding.id);
        const onLeave = () => reverseBindingOnElement(binding.id);
        el.addEventListener("pointerenter", onEnter);
        el.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          el.removeEventListener("pointerenter", onEnter);
          el.removeEventListener("pointerleave", onLeave);
        });
      }
    } else if (trigger.type === "onClick") {
      const onClick = () => startBindingById(binding.id);
      el.addEventListener("click", onClick);
      cleanups.push(() => el.removeEventListener("click", onClick));
    } else if (trigger.type === "onFocus") {
      const onFocus = () => startBindingById(binding.id);
      const onBlur = () => reverseBindingOnElement(binding.id);
      el.addEventListener("focusin", onFocus);
      el.addEventListener("focusout", onBlur);
      cleanups.push(() => {
        el.removeEventListener("focusin", onFocus);
        el.removeEventListener("focusout", onBlur);
      });
    } else if (trigger.type === "afterMotion") {
      // Fail-open (QA-006): if predecessor target DOM element doesn't exist, auto-demote to onEnterViewport
      const predId = trigger.afterMotionId;
      if (!predId || !bindingToEl.has(predId)) {
        const fallbackTrigger: MotionTriggerConfig = { type: "onEnterViewport", threshold: 0.15, once: true };
        applyPreRevealPose(binding.id);
        viewportBindings.push({ binding, trigger: fallbackTrigger, el, parentSecId });
      } else {
        // Hold chained entrance cleanly in clip-free pre-reveal pose so it doesn't flash before predecessor completes
        applyPreRevealPose(binding.id);
      }
    }
    // "manual" waits for explicit replay/scrub
  });

  // Single shared IntersectionObserver anchored to the ACTUAL scroll container + reachability-clamped thresholds
  // + synchronous viewport sweep + auto-unsubscribing passive scroll/resize reconciler (QA-001, QA-004, QA-007).
  const firedOnce = new Set<string>();
  const currentlyIntersecting = new Set<string>();
  let activeIo: IntersectionObserver | null = null;

  const isVisibleEnough = (
    rectTop: number,
    rectBottom: number,
    rectHeight: number,
    rootTop: number,
    rootBottom: number,
    rootHeight: number,
    reqThreshold: number,
    reportedRatio?: number,
    reportedVisiblePx?: number
  ): { intersecting: boolean; passes: boolean; ratio: number } => {
    const visiblePx =
      reportedVisiblePx !== undefined
        ? reportedVisiblePx
        : Math.max(0, Math.min(rectBottom, rootBottom) - Math.max(rectTop, rootTop));
    const intersecting = visiblePx > 0;
    const ratio =
      reportedRatio !== undefined
        ? reportedRatio
        : rectHeight > 0
          ? visiblePx / rectHeight
          : intersecting
            ? 1
            : 0;
    const maxPossibleRatio = rectHeight > 0 ? Math.min(1, rootHeight / rectHeight) : 1;
    const effectiveThreshold = Math.max(
      0.01,
      Math.min(reqThreshold, maxPossibleRatio * 0.5, rectHeight > rootHeight * 0.75 ? 0.05 : reqThreshold)
    );
    const minVisiblePx = Math.min(64, Math.max(8, rectHeight * reqThreshold), rootHeight * 0.12);
    const passes = intersecting && (ratio >= effectiveThreshold || visiblePx >= minVisiblePx);
    return { intersecting, passes, ratio };
  };

  const triggerViewportEnterBinding = (vb: (typeof viewportBindings)[number], visibleRatio: number) => {
    if (vb.trigger.once !== false && firedOnce.has(vb.binding.id)) return;
    if (vb.trigger.once === false && currentlyIntersecting.has(vb.binding.id)) return;
    firedOnce.add(vb.binding.id);
    currentlyIntersecting.add(vb.binding.id);

    if (
      vb.parentSecId &&
      pendingSectionRevealIds.has(vb.parentSecId) &&
      !revealedSectionIds.has(vb.parentSecId)
    ) {
      // Parent-section deadlock breaker: if nested child is >= 30% visible, release parent section reveal now
      if (visibleRatio >= 0.3) {
        const parentSecVb = viewportBindings.find(
          (cand) =>
            cand.binding.targetType === "section" &&
            cand.binding.targetId === vb.parentSecId &&
            cand.trigger.type === "onEnterViewport"
        );
        if (parentSecVb && !firedOnce.has(parentSecVb.binding.id)) {
          firedOnce.add(parentSecVb.binding.id);
          startBindingById(parentSecVb.binding.id);
        } else {
          releaseChildrenWaitingForSection(vb.parentSecId);
        }
        startBindingById(vb.binding.id);
      } else {
        const list = waitingForParentSec.get(vb.parentSecId) ?? [];
        if (!list.includes(vb.binding.id)) list.push(vb.binding.id);
        waitingForParentSec.set(vb.parentSecId, list);
      }
    } else {
      startBindingById(vb.binding.id);
    }
  };

  const reconcileVisibleViewportBindings = () => {
    if (destroyed || viewportBindings.length === 0 || typeof window === "undefined") return;
    const rootRect = scrollRoot ? scrollRoot.getBoundingClientRect() : null;
    const rootTop = rootRect ? rootRect.top : 0;
    const rootH = rootRect ? rootRect.height || window.innerHeight || 800 : window.innerHeight || 800;
    const rootBottom = rootRect ? rootRect.bottom : rootH;

    // Evaluate sections before child elements
    const ordered = [...viewportBindings].sort(
      (a, b) => (a.binding.targetType === "section" ? 0 : 1) - (b.binding.targetType === "section" ? 0 : 1)
    );
    for (const vb of ordered) {
      if (vb.trigger.type !== "onEnterViewport") continue;
      if (vb.trigger.once !== false && firedOnce.has(vb.binding.id)) continue;
      const rect = vb.el.getBoundingClientRect();
      // Skip non-layout jsdom stub rects (0x0) so mock-IO unit tests remain deterministic
      if (rect.width === 0 && rect.height === 0) continue;
      const reqThreshold =
        typeof vb.trigger.threshold === "number" && Number.isFinite(vb.trigger.threshold)
          ? Math.min(0.95, Math.max(0.01, vb.trigger.threshold))
          : 0.15;
      const vis = isVisibleEnough(rect.top, rect.bottom, rect.height, rootTop, rootBottom, rootH, reqThreshold);
      if (vis.passes) {
        triggerViewportEnterBinding(vb, vis.ratio);
      } else if (!vis.intersecting) {
        currentlyIntersecting.delete(vb.binding.id);
      }
    }
  };

  let reconcileCleanup: (() => void) | null = null;
  const attachPassiveReconciler = () => {
    if (reconcileCleanup) {
      reconcileCleanup();
      reconcileCleanup = null;
    }
    if (typeof window === "undefined" || viewportBindings.length === 0) return;
    let recRafId: number | null = null;
    const hasPendingOnce = () =>
      viewportBindings.some(
        (vb) => vb.trigger.type === "onEnterViewport" && (vb.trigger.once === false || !firedOnce.has(vb.binding.id))
      );
    const onScrollOrResize = () => {
      if (destroyed) return;
      if (!hasPendingOnce()) {
        reconcileCleanup?.();
        reconcileCleanup = null;
        return;
      }
      if (recRafId === null) {
        recRafId = window.requestAnimationFrame(() => {
          recRafId = null;
          reconcileVisibleViewportBindings();
          if (!hasPendingOnce()) {
            reconcileCleanup?.();
            reconcileCleanup = null;
          }
        });
      }
    };
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });
    if (scrollRoot) scrollRoot.addEventListener("scroll", onScrollOrResize, { passive: true });
    reconcileCleanup = () => {
      if (recRafId !== null) window.cancelAnimationFrame(recRafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (scrollRoot) scrollRoot.removeEventListener("scroll", onScrollOrResize);
    };
  };

  const setupViewportObserver = () => {
    if (activeIo) {
      activeIo.disconnect();
      activeIo = null;
    }
    if (
      typeof IntersectionObserver !== "undefined" &&
      (viewportBindings.length > 0 || offscreenPauseEls.size > 0)
    ) {
      const thresholdSet = new Set<number>([0, 0.01, 0.05, 0.15, 0.25, 0.5]);
      for (const vb of viewportBindings) {
        if (typeof vb.trigger.threshold === "number" && Number.isFinite(vb.trigger.threshold)) {
          thresholdSet.add(Math.min(0.95, Math.max(0.01, vb.trigger.threshold)));
        }
      }
      const thresholds = Array.from(thresholdSet).sort((a, b) => a - b);

      const io = new IntersectionObserver(
        (entries) => {
          // Process section entries BEFORE child element entries in the same observer batch
          const sortedEntries = [...entries].sort((a, b) => {
            const aSec = (a.target as HTMLElement).classList.contains("pf-section-wrap") ? 0 : 1;
            const bSec = (b.target as HTMLElement).classList.contains("pf-section-wrap") ? 0 : 1;
            return aSec - bSec;
          });

          for (const entry of sortedEntries) {
            const target = entry.target as HTMLElement;
            const rootH =
              entry.rootBounds?.height ||
              (scrollRoot ? scrollRoot.clientHeight : 0) ||
              window.innerHeight ||
              800;

            if (offscreenPauseEls.has(target)) {
              if (entry.isIntersecting) {
                offscreenEls.delete(target);
                scheduleTick();
              } else {
                offscreenEls.add(target);
              }
            }
            for (const vb of viewportBindings) {
              if (vb.el !== target) continue;
              if (vb.trigger.type === "onEnterViewport") {
                if (!entry.isIntersecting) {
                  currentlyIntersecting.delete(vb.binding.id);
                  continue;
                }
                const reqThreshold =
                  typeof vb.trigger.threshold === "number" && Number.isFinite(vb.trigger.threshold)
                    ? Math.min(0.95, Math.max(0.01, vb.trigger.threshold))
                    : 0.15;
                const bcr = entry.boundingClientRect;
                const visPx = entry.intersectionRect?.height;
                const vis = isVisibleEnough(
                  bcr.top,
                  bcr.bottom,
                  bcr.height,
                  entry.rootBounds?.top ?? 0,
                  entry.rootBounds?.bottom ?? rootH,
                  rootH,
                  reqThreshold,
                  entry.intersectionRatio,
                  typeof visPx === "number" && visPx > 0 ? visPx : entry.intersectionRatio * bcr.height
                );
                if (!vis.passes) continue;
                triggerViewportEnterBinding(vb, vis.ratio);
              } else if (vb.trigger.type === "onLeaveViewport" && !entry.isIntersecting) {
                if (vb.trigger.once !== false && firedOnce.has(vb.binding.id)) continue;
                firedOnce.add(vb.binding.id);
                startBindingById(vb.binding.id);
              }
            }
          }
        },
        {
          root: scrollRoot,
          threshold: thresholds,
        }
      );

      const observed = new Set<HTMLElement>();
      for (const vb of viewportBindings) observed.add(vb.el);
      for (const el of offscreenPauseEls) observed.add(el);
      observed.forEach((el) => io.observe(el));
      activeIo = io;
      reconcileVisibleViewportBindings();
      attachPassiveReconciler();
    } else {
      // Fallback for environments without IntersectionObserver (e.g., jsdom): trigger immediately
      for (const vb of viewportBindings) {
        if (vb.trigger.type === "onEnterViewport") {
          startBindingById(vb.binding.id);
        }
      }
    }
  };

  setupViewportObserver();
  cleanups.push(() => {
    activeIo?.disconnect();
    activeIo = null;
    reconcileCleanup?.();
    reconcileCleanup = null;
  });

  // Passive scroll-progress scrub engine (ZERO scroll-jacking, reversible bidirectional scrubbing)
  let updateScrollBindingsRef: (() => void) | null = null;
  const lastScrollProgById = new Map<string, number>();
  if (scrollBindings.length > 0 && !reducedMotion && typeof window !== "undefined") {
    let scrollRafId: number | null = null;

    const updateScrollBindings = () => {
      scrollRafId = null;
      if (destroyed) return;
      const rootRect = scrollRoot ? scrollRoot.getBoundingClientRect() : null;
      const rootTop = rootRect ? rootRect.top : 0;
      const vh = rootRect ? rootRect.height || window.innerHeight || 800 : window.innerHeight || 800;
      const rootBottom = rootRect ? rootRect.bottom : vh;
      for (const sb of scrollBindings) {
        const eff = resolveEffectiveBinding(sb.binding, device, reducedMotion);
        if (!eff.enabled) continue;
        const rect = sb.el.getBoundingClientRect();
        // P1 #2: Defer eager procedural canvas mount for far below-the-fold scroll transitions
        if (
          eff.effectiveBinding.kind === "procedural" &&
          rect.height > 0 &&
          rect.top > rootBottom + vh * 0.5 &&
          !proceduralHost?.hasBinding(sb.binding.id)
        ) {
          continue;
        }
        const range = sb.trigger.scrollRange ?? [0.05, 0.72];
        const isSectionTransition =
          sb.binding.targetType === "section" &&
          (sb.binding.sectionCategory === "transition" || Boolean(sb.binding.transitionConfig?.scrollDriven));
        const prog = isSectionTransition
          ? (() => {
              const startTop = vh * (1 - range[0]);
              const endTop = vh * (1 - range[1]);
              return MOTION_CORE_KERNEL.clamp01(
                (startTop - (rect.top - rootTop)) / Math.max(1, startTop - endTop)
              );
            })()
          : MOTION_CORE_KERNEL.computeScrollProgress(
              rect.top - rootTop,
              rect.height,
              vh,
              range[0],
              range[1]
            );
        const directedProg = sb.binding.timing.direction === "reverse" ? 1 - prog : prog;
        const prevProg = lastScrollProgById.get(sb.binding.id);
        if (prevProg !== undefined && Math.abs(directedProg - prevProg) < 1e-4) {
          continue;
        }
        lastScrollProgById.set(sb.binding.id, directedProg);
        ensureSaved(sb.el);
        const list = runsByEl.get(sb.el) ?? [];
        const existingIdx = list.findIndex((r) => r.binding.id === sb.binding.id);
        const run: ActiveRun = {
          binding: eff.effectiveBinding,
          trigger: sb.trigger,
          orderIndex: orderIndexById.get(sb.binding.id) ?? 0,
          startTimeMs: 0,
          durationMs: Math.max(1, eff.durationMs),
          delayMs: 0,
          iterations: 1,
          direction: sb.binding.timing.direction,
          fillMode: "both",
          intensityScale: eff.intensityScale,
          pausedAtMs: 0,
          completed: true,
          isContinuous: false,
          progress: directedProg,
        };
        if (existingIdx >= 0) list[existingIdx] = run;
        else list.push(run);
        runsByEl.set(sb.el, list);
        renderElementNow(sb.el);
      }
    };
    updateScrollBindingsRef = updateScrollBindings;

    const onScrollPassive = () => {
      if (scrollRafId === null && !destroyed) {
        scrollRafId = window.requestAnimationFrame(updateScrollBindings);
      }
    };

    updateScrollBindings();
    window.addEventListener("scroll", onScrollPassive, { passive: true });
    window.addEventListener("resize", onScrollPassive, { passive: true });
    if (scrollRoot) {
      scrollRoot.addEventListener("scroll", onScrollPassive, { passive: true });
    }
    cleanups.push(() => {
      if (scrollRafId !== null) window.cancelAnimationFrame(scrollRafId);
      window.removeEventListener("scroll", onScrollPassive);
      window.removeEventListener("resize", onScrollPassive);
      if (scrollRoot) {
        scrollRoot.removeEventListener("scroll", onScrollPassive);
      }
    });
  }

  return {
    pauseContinuous() {
      continuousPaused = true;
    },
    resumeContinuous() {
      continuousPaused = false;
      scheduleTick();
    },
    replayTarget(targetId: string) {
      for (const b of graph.orderedBindings) {
        if (b.targetId === targetId) startBindingById(b.id);
      }
    },
    replayAll() {
      if (scrollRoot) {
        scrollRoot.scrollTop = 0;
      } else if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      firedOnce.clear();
      currentlyIntersecting.clear();
      offscreenEls.clear();
      revealedSectionIds.clear();
      waitingForParentSec.clear();
      pendingSectionRevealIds.clear();
      runsByEl.clear();
      lastScrollProgById.clear();
      pendingProceduralOps.clear();
      if (proceduralHost) {
        for (const { binding } of registeredEntries) {
          if (binding.kind === "procedural") {
            proceduralHost.unmountBinding(binding.id);
          }
        }
      }
      for (const [el, saved] of savedByEl.entries()) {
        MOTION_CORE_KERNEL.restoreInlineStyles(el, saved);
      }
      for (const { binding } of registeredEntries) {
        if (binding.targetType !== "section") continue;
        const eff = resolveEffectiveBinding(binding, device, reducedMotion);
        if (!eff.enabled) continue;
        const trig = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
        if (trig.type === "onEnterViewport") {
          pendingSectionRevealIds.add(binding.targetId);
        }
      }
      for (const vb of viewportBindings) {
        if (vb.trigger.type === "onEnterViewport") {
          applyPreRevealPose(vb.binding.id);
        }
      }
      for (const { binding } of registeredEntries) {
        const trig = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
        if (trig.type === "afterMotion" && trig.afterMotionId && bindingToEl.has(trig.afterMotionId)) {
          applyPreRevealPose(binding.id);
        }
      }
      for (const { binding, el } of registeredEntries) {
        const eff = resolveEffectiveBinding(binding, device, reducedMotion);
        if (!eff.enabled) continue;
        const trig = graph.effectiveTriggerById[binding.id] ?? binding.trigger;
        if (trig.type === "onLoad" || trig.type === "loop") {
          const parentSecId =
            binding.targetType === "section"
              ? null
              : (el.closest<HTMLElement>(".pf-section-wrap[data-sec-id]")?.dataset.secId ?? null);
          if (trig.type === "onLoad" && parentSecId && pendingSectionRevealIds.has(parentSecId)) {
            applyPreRevealPose(binding.id);
            const list = waitingForParentSec.get(parentSecId) ?? [];
            list.push(binding.id);
            waitingForParentSec.set(parentSecId, list);
          } else {
            startBindingById(binding.id);
          }
        }
      }
      setupViewportObserver();
      updateScrollBindingsRef?.();
    },
    scrubBinding(bindingId: string, timeMs: number): ComposedChannelOutput | null {
      const raw = bindingById.get(bindingId);
      const el = bindingToEl.get(bindingId);
      if (!raw || !el) return null;
      const eff = resolveEffectiveBinding(raw, device, reducedMotion);
      if (!eff.enabled) return null;
      const dur = Math.max(1, eff.durationMs);
      const progress = Math.max(0, Math.min(1, (timeMs - eff.delayMs) / dur));
      if (eff.effectiveBinding.kind === "procedural") {
        const fxProg = evalProceduralProgress(eff.effectiveBinding, progress);
        renderProceduralBindingNow(eff.effectiveBinding, el, fxProg);
        return null;
      }
      const run: ActiveRun = {
        binding: eff.effectiveBinding,
        trigger: graph.effectiveTriggerById[bindingId] ?? raw.trigger,
        orderIndex: orderIndexById.get(bindingId) ?? 0,
        startTimeMs: 0,
        durationMs: dur,
        delayMs: eff.delayMs,
        iterations: eff.iterations,
        direction: raw.timing.direction,
        fillMode: "both",
        intensityScale: eff.intensityScale,
        pausedAtMs: 0,
        completed: true,
        isContinuous: false,
        progress,
      };
      ensureSaved(el);
      const list = runsByEl.get(el) ?? [];
      const idx = list.findIndex((r) => r.binding.id === bindingId);
      if (idx >= 0) list[idx] = run;
      else list.push(run);
      runsByEl.set(el, list);
      return renderElementNow(el);
    },
    getComposedStateForTarget(targetId: string): ComposedChannelOutput | null {
      return lastComposedByTarget.get(targetId) ?? null;
    },
    destroy() {
      destroyed = true;
      if (rafId !== null && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          // ignore cleanup error
        }
      }
      cleanups.length = 0;
      pendingProceduralOps.clear();
      proceduralHost?.destroy();
      proceduralHost = null;
      for (const [el, saved] of savedByEl.entries()) {
        MOTION_CORE_KERNEL.restoreInlineStyles(el, saved);
      }
      savedByEl.clear();
      runsByEl.clear();
      offscreenEls.clear();
      lastComposedByTarget.clear();
    },
  };
}
