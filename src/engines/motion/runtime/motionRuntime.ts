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

export interface MotionRuntimeOptions {
  device: "desktop" | "mobile";
  reducedMotion?: boolean;
  continuousPaused?: boolean;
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
        effectiveBinding: {
          ...binding,
          tracks: binding.tracks.filter((t) => t.property === "opacity"),
        },
      };
    }
    // "fade": gentle <= 180ms opacity-only transition without spatial translation/scale/rotation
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
  const cleanups: Array<() => void> = [];
  const offscreenEls = new Set<HTMLElement>();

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

    const kernelRuns: KernelRunInput[] = runs.map((run) => ({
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

        if (finished) {
          run.completed = true;
          completedNow.push(run.binding.id);
          if (run.fillMode === "none" || run.fillMode === "backwards") {
            runs.splice(i, 1);
          }
        } else {
          needsNextFrame = true;
        }
      }

      renderElementNow(el);

      for (const doneId of completedNow) {
        options.onBindingComplete?.(doneId);
        triggerDependents(doneId);
      }
    }

    if (needsNextFrame && !destroyed) {
      scheduleTick();
    }
  };

  const startBindingById = (bindingId: string) => {
    if (destroyed) return;
    const raw = bindingById.get(bindingId);
    const el = bindingToEl.get(bindingId);
    if (!raw || !el) return;

    const eff = resolveEffectiveBinding(raw, device, reducedMotion);
    if (!eff.enabled || eff.effectiveBinding.kind === "procedural") {
      // If reduced-motion disabled a parent binding, still unblock dependents cleanly
      if (!eff.enabled) triggerDependents(bindingId);
      return;
    }

    const trigger = graph.effectiveTriggerById[bindingId] ?? raw.trigger;
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const isContinuous = trigger.type === "loop" || eff.iterations === "infinite";
    const run: ActiveRun = {
      binding: eff.effectiveBinding,
      trigger,
      orderIndex: orderIndexById.get(bindingId) ?? 0,
      startTimeMs: now,
      durationMs: eff.durationMs,
      delayMs: eff.delayMs,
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
    // Replace prior run of the exact same bindingId on replay
    const existingIdx = list.findIndex((r) => r.binding.id === bindingId);
    if (existingIdx >= 0) list.splice(existingIdx, 1);
    list.push(run);
    runsByEl.set(el, list);

    // Apply initial frame immediately (progress=0 for backwards/both fill)
    if (run.fillMode === "backwards" || run.fillMode === "both" || run.delayMs === 0) {
      renderElementNow(el);
    }

    if (eff.durationMs <= 1 && eff.delayMs === 0) {
      run.progress = 1;
      run.completed = true;
      renderElementNow(el);
      options.onBindingComplete?.(bindingId);
      triggerDependents(bindingId);
      return;
    }

    scheduleTick();
  };

  const stopBindingOnElement = (bindingId: string) => {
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

  // Pass 2: Wire triggers & fire initial onLoad/loop bindings
  const viewportBindings: Array<{ binding: MotionBinding; trigger: MotionTriggerConfig; el: HTMLElement }> = [];
  const scrollBindings: Array<{ binding: MotionBinding; trigger: MotionTriggerConfig; el: HTMLElement }> = [];
  const offscreenPauseEls = new Set<HTMLElement>();

  registeredEntries.forEach(({ binding, el }) => {
    const eff = resolveEffectiveBinding(binding, device, reducedMotion);
    if (!eff.enabled) return;

    const trigger = graph.effectiveTriggerById[binding.id] ?? binding.trigger;

    if (trigger.type === "onLoad" || trigger.type === "loop") {
      if (trigger.type === "loop") offscreenPauseEls.add(el);
      startBindingById(binding.id);
    } else if (trigger.type === "scrollProgress") {
      scrollBindings.push({ binding, trigger, el });
    } else if (trigger.type === "onEnterViewport" || trigger.type === "onLeaveViewport") {
      viewportBindings.push({ binding, trigger, el });
    } else if (trigger.type === "onHover") {
      if (isCoarsePointer) {
        if (trigger.touchFallback === "onEnterViewport") {
          viewportBindings.push({
            binding,
            trigger: { type: "onEnterViewport", threshold: 0.15, once: true },
            el,
          });
        } else if (trigger.touchFallback !== "none") {
          let active = false;
          const onClick = () => {
            active = !active;
            if (active) startBindingById(binding.id);
            else stopBindingOnElement(binding.id);
          };
          el.addEventListener("click", onClick);
          cleanups.push(() => el.removeEventListener("click", onClick));
        }
      } else {
        const onEnter = () => startBindingById(binding.id);
        const onLeave = () => stopBindingOnElement(binding.id);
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
      const onBlur = () => stopBindingOnElement(binding.id);
      el.addEventListener("focusin", onFocus);
      el.addEventListener("focusout", onBlur);
      cleanups.push(() => {
        el.removeEventListener("focusin", onFocus);
        el.removeEventListener("focusout", onBlur);
      });
    }
    // "afterMotion" and "manual" wait for parent completion or explicit replay/scrub
  });

  // Single shared IntersectionObserver for viewport triggers & off-screen loop pausing
  if (
    typeof IntersectionObserver !== "undefined" &&
    (viewportBindings.length > 0 || offscreenPauseEls.size > 0)
  ) {
    const firedOnce = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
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
            if (vb.trigger.type === "onEnterViewport" && entry.isIntersecting) {
              if (vb.trigger.once !== false && firedOnce.has(vb.binding.id)) continue;
              firedOnce.add(vb.binding.id);
              startBindingById(vb.binding.id);
            } else if (vb.trigger.type === "onLeaveViewport" && !entry.isIntersecting) {
              if (vb.trigger.once !== false && firedOnce.has(vb.binding.id)) continue;
              firedOnce.add(vb.binding.id);
              startBindingById(vb.binding.id);
            }
          }
        }
      },
      { threshold: [0, 0.15, 0.35] }
    );

    const observed = new Set<HTMLElement>();
    for (const vb of viewportBindings) observed.add(vb.el);
    for (const el of offscreenPauseEls) observed.add(el);
    observed.forEach((el) => io.observe(el));
    cleanups.push(() => io.disconnect());
  } else {
    // Fallback for environments without IntersectionObserver (e.g., jsdom): trigger immediately
    for (const vb of viewportBindings) {
      if (vb.trigger.type === "onEnterViewport") {
        startBindingById(vb.binding.id);
      }
    }
  }

  // Passive scroll-progress scrub engine (ZERO scroll-jacking, reversible bidirectional scrubbing)
  if (scrollBindings.length > 0 && !reducedMotion && typeof window !== "undefined") {
    let scrollRafId: number | null = null;
    const scrollContainer =
      rootEl.closest<HTMLElement>(".studio-canvas-area, .canvas-stage, main") ?? null;

    const updateScrollBindings = () => {
      scrollRafId = null;
      if (destroyed) return;
      const vh = window.innerHeight || 800;
      for (const sb of scrollBindings) {
        const eff = resolveEffectiveBinding(sb.binding, device, reducedMotion);
        if (!eff.enabled) continue;
        const rect = sb.el.getBoundingClientRect();
        const range = sb.trigger.scrollRange ?? [0.1, 0.85];
        const prog = MOTION_CORE_KERNEL.computeScrollProgress(
          rect.top,
          rect.height,
          vh,
          range[0],
          range[1]
        );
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
          progress: sb.binding.timing.direction === "reverse" ? 1 - prog : prog,
        };
        if (existingIdx >= 0) list[existingIdx] = run;
        else list.push(run);
        runsByEl.set(sb.el, list);
        renderElementNow(sb.el);
      }
    };

    const onScrollPassive = () => {
      if (scrollRafId === null && !destroyed) {
        scrollRafId = window.requestAnimationFrame(updateScrollBindings);
      }
    };

    updateScrollBindings();
    window.addEventListener("scroll", onScrollPassive, { passive: true });
    window.addEventListener("resize", onScrollPassive, { passive: true });
    if (scrollContainer) {
      scrollContainer.addEventListener("scroll", onScrollPassive, { passive: true });
    }
    cleanups.push(() => {
      if (scrollRafId !== null) window.cancelAnimationFrame(scrollRafId);
      window.removeEventListener("scroll", onScrollPassive);
      window.removeEventListener("resize", onScrollPassive);
      if (scrollContainer) {
        scrollContainer.removeEventListener("scroll", onScrollPassive);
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
      for (const b of graph.orderedBindings) {
        const trig = graph.effectiveTriggerById[b.id] ?? b.trigger;
        if (trig.type !== "afterMotion" && trig.type !== "onHover" && trig.type !== "onClick") {
          startBindingById(b.id);
        }
      }
    },
    scrubBinding(bindingId: string, timeMs: number): ComposedChannelOutput | null {
      const raw = bindingById.get(bindingId);
      const el = bindingToEl.get(bindingId);
      if (!raw || !el) return null;
      const eff = resolveEffectiveBinding(raw, device, reducedMotion);
      if (!eff.enabled) return null;
      const dur = Math.max(1, eff.durationMs);
      const progress = Math.max(0, Math.min(1, (timeMs - eff.delayMs) / dur));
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
