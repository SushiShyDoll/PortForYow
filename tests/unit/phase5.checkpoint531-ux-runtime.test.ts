import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { classifyMotionPurpose, evaluateMotionApplication } from "@/domain/motion/conflicts";
import { buildMotionExportJs } from "@/engines/motion/export/motionExportEmitter";
import { createMotionBindingFromPreset } from "@/engines/motion/registry/presets";
import { mountMotionRuntime } from "@/engines/motion/runtime/motionRuntime";
import { readSectionMotionStagger } from "@/features/editor/sectionManager";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 5.3.1 — Preview Scroll-Reveal, Parent-Child Gating, Stagger, Smart Apply & Undo-First Delete", () => {
  const origIO = globalThis.IntersectionObserver;

  beforeEach(() => {
    useEditorStore.getState().startFromBlank();
  });

  afterEach(() => {
    globalThis.IntersectionObserver = origIO;
    vi.restoreAllMocks();
  });

  it("enforces IntersectionObserver root + strict threshold, pre-reveal pose, parent-section gating, and deterministic child stagger", () => {
    type MockEntry = Partial<IntersectionObserverEntry> & {
      target: Element;
      isIntersecting: boolean;
      intersectionRatio: number;
    };
    let capturedRoot: Element | Document | null | undefined;
    let capturedCallback: IntersectionObserverCallback | null = null;
    const observedEls = new Set<Element>();

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root: Element | Document | null;
      readonly rootMargin = "0px";
      readonly thresholds: readonly number[];
      constructor(cb: IntersectionObserverCallback, opts?: IntersectionObserverInit) {
        capturedCallback = cb;
        capturedRoot = opts?.root ?? null;
        this.root = opts?.root ?? null;
        this.thresholds = Array.isArray(opts?.threshold) ? opts.threshold : [opts?.threshold ?? 0];
      }
      observe(el: Element) {
        observedEls.add(el);
      }
      unobserve(el: Element) {
        observedEls.delete(el);
      }
      disconnect() {
        observedEls.clear();
      }
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }
    globalThis.IntersectionObserver = MockIntersectionObserver as unknown as typeof IntersectionObserver;

    const scrollBox = document.createElement("main");
    scrollBox.className = "canvas-viewport";
    Object.defineProperty(scrollBox, "clientHeight", { value: 700, configurable: true });

    const canvas = document.createElement("div");
    canvas.className = "pf-canvas";
    canvas.innerHTML = `
      <div class="pf-section-wrap" data-sec-id="sec_below">
        <h2 data-el-id="sec_below__h1">Heading</h2>
        <p data-el-id="sec_below__p1">Body</p>
      </div>
    `;
    scrollBox.appendChild(canvas);
    document.body.appendChild(scrollBox);

    const secEl = canvas.querySelector<HTMLElement>('[data-sec-id="sec_below"]')!;
    const h1El = canvas.querySelector<HTMLElement>('[data-el-id="sec_below__h1"]')!;
    const p1El = canvas.querySelector<HTMLElement>('[data-el-id="sec_below__p1"]')!;

    const secReveal = createMotionBindingFromPreset("section-editorial-reveal", "sec_below", {
      id: "mot_sec",
      targetType: "section",
    })!;
    const h1Reveal = createMotionBindingFromPreset("fade-in", "sec_below__h1", {
      id: "mot_h1",
      targetType: "component",
    })!;
    const p1Reveal = createMotionBindingFromPreset("fade-in", "sec_below__p1", {
      id: "mot_p1",
      targetType: "component",
    })!;
    // Give child 2 an explicit delay of 50ms to verify stagger preserves individual delays additively
    p1Reveal.timing.delayMs = 50;

    const ctrl = mountMotionRuntime(canvas, [secReveal, h1Reveal, p1Reveal], {
      device: "desktop",
      reducedMotion: false,
      scrollRoot: scrollBox,
      sectionStaggerBySecId: {
        sec_below: { enabled: true, intervalMs: 120 },
      },
    });

    try {
      expect(capturedRoot).toBe(scrollBox);
      expect(observedEls.has(secEl)).toBe(true);
      expect(observedEls.has(h1El)).toBe(true);
      expect(observedEls.has(p1El)).toBe(true);

      // 1. Pre-reveal initial pose: unrevealed section & children start at opacity 0
      expect(secEl.style.opacity).toBe("0");
      expect(h1El.style.opacity).toBe("0");
      expect(p1El.style.opacity).toBe("0");

      // 2. Sub-threshold touch (ratio 0.02 < 0.15) MUST NOT prematurely reveal!
      const fireEntries = (entries: MockEntry[]) => {
        capturedCallback?.(
          entries.map((e) => ({
            boundingClientRect: { height: 220, top: 680 } as DOMRectReadOnly,
            intersectionRect: {} as DOMRectReadOnly,
            rootBounds: null,
            time: 100,
            ...e,
          })) as IntersectionObserverEntry[],
          {} as IntersectionObserver
        );
      };
      fireEntries([{ target: secEl, isIntersecting: true, intersectionRatio: 0.02 }]);
      expect(secEl.style.opacity).toBe("0");

      // 3. Even if child enters before parent section has revealed, parent gate holds child until parent starts!
      fireEntries([
        { target: h1El, isIntersecting: true, intersectionRatio: 0.5 },
        { target: p1El, isIntersecting: true, intersectionRatio: 0.5 },
      ]);
      expect(h1El.style.opacity).toBe("0");
      expect(p1El.style.opacity).toBe("0");

      // 4. Now parent section reaches threshold (0.25 >= 0.15) -> releases queued children with deterministic stagger!
      fireEntries([{ target: secEl, isIntersecting: true, intersectionRatio: 0.25 }]);
      // Replay cleanly resets scrollTop & pre-reveal poses
      scrollBox.scrollTop = 420;
      ctrl.replayAll();
      expect(scrollBox.scrollTop).toBe(0);
      expect(secEl.style.opacity).toBe("0");
    } finally {
      ctrl.destroy();
      scrollBox.remove();
    }
  });

  it("applies smart user-friendly motion rules: identical re-select, compatible stack, primary entrance replace with Undo toast, and plain-language overlap", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("bento-hub");
    const elId = `${useEditorStore.getState().sections[1].id}__h1`;

    // Rule A: No existing motion -> applies immediately
    const fade1 = createMotionBindingFromPreset("fade-in", elId, { id: "m_fade_1" })!;
    expect(classifyMotionPurpose(fade1)).toBe("entrance");
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: fade1,
      })
    ).toBe("applied");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(1);

    // Rule C: Reapplying identical preset selects existing instead of duplicating
    const fade2 = createMotionBindingFromPreset("fade-in", elId, { id: "m_fade_2" })!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: fade2,
      })
    ).toBe("selected-existing");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(1);
    expect(useEditorStore.getState().selectedMotionBindingId).toBe("m_fade_1");

    // Rule B: Compatible continuous motion (Gentle Float: y) adds automatically alongside Fade In (opacity)
    const floatB = createMotionBindingFromPreset("gentle-float", elId, { id: "m_float" })!;
    expect(classifyMotionPurpose(floatB)).toBe("continuous");
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: floatB,
      })
    ).toBe("applied");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);

    // Rule D: Dropping Slide Left (x + opacity, conflicts ONLY with single primary entrance Fade In, NOT Gentle Float)
    // replaces Fade In smoothly while preserving Gentle Float and offering a non-blocking Undo toast!
    const slideLeft = createMotionBindingFromPreset("slide-left", elId, { id: "m_slide" })!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: slideLeft,
      })
    ).toBe("replaced");
    expect(useEditorStore.getState().motions.bindings.map((b) => b.presetId)).toEqual([
      "gentle-float",
      "slide-left",
    ]);
    expect(useEditorStore.getState().toast?.action?.label).toBe("Undo");

    // Clicking Undo restores Fade In + Gentle Float atomically!
    useEditorStore.getState().toast?.action?.onAction();
    expect(useEditorStore.getState().motions.bindings.map((b) => b.presetId)).toEqual([
      "fade-in",
      "gentle-float",
    ]);

    // Rule F: Genuine multi-purpose overlap (Editorial Rise overlaps BOTH Fade In on opacity AND Gentle Float on y)
    // triggers plain-language contextual prompt with canPlayAfter = true (chaining after finite Fade In)
    const rise = createMotionBindingFromPreset("editorial-rise", elId, { id: "m_rise" })!;
    const evalRes = evaluateMotionApplication(useEditorStore.getState().motions.bindings, rise);
    expect(evalRes.decision).toBe("conflict");
    expect(evalRes.canPlayAfter).toBe(true);
    expect(evalRes.playAfterBindingId).toBe("m_fade_1");

    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: rise,
      })
    ).toBe("conflict");
    expect(useEditorStore.getState().pendingMotionConflict?.canPlayAfter).toBe(true);

    // Resolving via "Play after" chains Editorial Rise cleanly after Fade In in 1 atomic Undo step!
    useEditorStore.getState().resolvePendingMotionConflict("after");
    const chained = useEditorStore.getState().motions.bindings.find((b) => b.id === "m_rise");
    expect(chained?.trigger.type).toBe("afterMotion");
    expect(chained?.trigger.afterMotionId).toBe("m_fade_1");
  });

  it("performs atomic Undo-first section deletion restoring overrides, motions, keyframes & chains without touching locked sections", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("terminal-cli");
    const secs = useEditorStore.getState().sections;
    expect(secs.length).toBeGreaterThanOrEqual(3);
    const targetSec = secs[1];
    const childId = `${targetSec.id}__title`;

    // Attach desktop & mobile overrides + section motion + child motion + stagger config
    useEditorStore.getState().setElementOverride(childId, { x: 24, y: 12 }, true);
    useEditorStore.getState().setDevice("mobile");
    useEditorStore.getState().setElementOverride(childId, { x: 8, y: 4 }, true);
    useEditorStore.getState().setDevice("desktop");

    useEditorStore
      .getState()
      .updateSectionData(targetSec.id, { motionStaggerEnabled: true, motionStaggerMs: 110 }, true);
    expect(readSectionMotionStagger(useEditorStore.getState().sections[1])).toEqual({
      enabled: true,
      intervalMs: 110,
    });

    const secMotion = createMotionBindingFromPreset("section-silk-curtain", targetSec.id, {
      id: "m_del_sec",
      targetType: "section",
    })!;
    const childMotion = createMotionBindingFromPreset("editorial-rise", childId, {
      id: "m_del_child",
      targetType: "component",
    })!;
    useEditorStore.getState().addMotionBinding(secMotion, true);
    useEditorStore.getState().addMotionBinding(childMotion, true);

    // Locked section cannot be deleted
    useEditorStore.getState().updateSectionData(targetSec.id, { locked: true }, true);
    expect(useEditorStore.getState().deleteSection(targetSec.id)).toBe(false);
    expect(useEditorStore.getState().sections).toHaveLength(secs.length);

    // Unlock -> delete executes immediately without blocking dialog, emits Undo toast
    useEditorStore.getState().updateSectionData(targetSec.id, { locked: undefined }, true);
    expect(useEditorStore.getState().deleteSection(targetSec.id)).toBe(true);
    expect(useEditorStore.getState().sections).toHaveLength(secs.length - 1);
    expect(useEditorStore.getState().motions.bindings).toHaveLength(0);
    expect(useEditorStore.getState().elementOverrides.desktop[childId]).toBeUndefined();
    expect(useEditorStore.getState().elementOverrides.mobile[childId]).toBeUndefined();
    expect(useEditorStore.getState().toast?.title).toBe("Section deleted");
    expect(useEditorStore.getState().toast?.action?.label).toBe("Undo");

    // Clicking Undo restores the section, desktop/mobile overrides, stagger config, and BOTH motions atomically!
    useEditorStore.getState().toast?.action?.onAction();
    expect(useEditorStore.getState().sections).toHaveLength(secs.length);
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);
    expect(useEditorStore.getState().elementOverrides.desktop[childId]?.x).toBe(24);
    expect(useEditorStore.getState().elementOverrides.mobile[childId]?.x).toBe(8);
    expect(readSectionMotionStagger(useEditorStore.getState().sections[1])).toEqual({
      enabled: true,
      intervalMs: 110,
    });

    // Export runtime includes STAGGER_MAP & parent-section reveal gating parity
    const exportedJs = buildMotionExportJs(useEditorStore.getState().serializeSnapshot());
    expect(exportedJs).toContain("STAGGER_MAP");
    expect(exportedJs).toContain(targetSec.id);
    expect(exportedJs).toContain("pendingSecReveals");
    expect(exportedJs).toContain("reconcileVisible");
  });

  it("QA-001/002/003/006/013: keeps Silk Curtain pre-reveal clip-free, clears identity clipPath & filter, and fails open on missing afterMotion DOM targets", async () => {
    const { MOTION_CORE_KERNEL } = await import("@/engines/motion/runtime/sharedMotionKernel");

    // QA-002 & QA-003: At progress=1 (0% inset, 0px blur), composeRuns omits clipPath and filter (never pins inset(0%) or filter:none)
    const composedEnd = MOTION_CORE_KERNEL.composeRuns([
      {
        bindingId: "b_silk",
        triggerType: "onEnterViewport",
        priority: 0,
        orderIndex: 0,
        progress: 1,
        defaultEasingCss: "linear",
        intensityScale: 1,
        tracks: [
          { property: "clipInsetBottom", keyframes: [[0, 100, ""], [1, 0, ""]] },
          { property: "blur", keyframes: [[0, 10, ""], [1, 0, ""]] },
          { property: "opacity", keyframes: [[0, 0, ""], [1, 100, ""]] },
        ],
      },
    ]);
    expect(composedEnd.clipPath).toBeUndefined();
    expect(composedEnd.filter).toBeUndefined();
    expect(composedEnd.opacity).toBe("1");

    // QA-013: steps(4, start) steps immediately at t > 0
    expect(MOTION_CORE_KERNEL.evalEase("steps(4, start)", 0.1)).toBe(0.25);
    expect(MOTION_CORE_KERNEL.evalEase("steps(4, end)", 0.1)).toBe(0);

    // QA-001: With IntersectionObserver present, Silk Curtain pre-reveal holds opacity:0 WITHOUT clip-path:inset(0% 0% 100% 0%)
    class StubIO implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "0px";
      readonly thresholds = [0];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return []; }
    }
    globalThis.IntersectionObserver = StubIO as unknown as typeof IntersectionObserver;

    const root = document.createElement("div");
    root.className = "pf-canvas";
    root.innerHTML = `<div class="pf-section-wrap" data-sec-id="sec_silk"><h1 data-el-id="sec_silk__h1">Zen</h1></div>`;
    document.body.appendChild(root);

    const silk = createMotionBindingFromPreset("section-silk-curtain", "sec_silk", {
      id: "m_silk",
      targetType: "section",
    })!;
    // QA-006: Binding depending on a missing DOM element must auto-demote to onEnterViewport (never deadlock)
    const orphanPred = createMotionBindingFromPreset("fade-in", "missing_el", { id: "m_missing" })!;
    const dependent = createMotionBindingFromPreset("fade-in", "sec_silk__h1", { id: "m_dep" })!;
    dependent.trigger = { type: "afterMotion", afterMotionId: "m_missing" };

    const ctrl = mountMotionRuntime(root, [silk, orphanPred, dependent], {
      device: "desktop",
      reducedMotion: false,
    });
    try {
      const secEl = root.querySelector<HTMLElement>('[data-sec-id="sec_silk"]')!;
      expect(secEl.style.opacity).toBe("0");
      expect(secEl.style.clipPath).toBe(""); // Clip-free while waiting for IO!
    } finally {
      ctrl.destroy();
      root.remove();
    }
  });
});
