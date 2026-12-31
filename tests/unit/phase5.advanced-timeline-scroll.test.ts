import { beforeEach, describe, expect, it } from "vitest";
import { validateAfterMotionCandidate } from "@/domain/motion/dependencyGraph";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { buildMotionExportJs } from "@/engines/motion/export/motionExportEmitter";
import { createMotionBindingFromPreset } from "@/engines/motion/registry/presets";
import { mountMotionRuntime } from "@/engines/motion/runtime/motionRuntime";
import {
  MOTION_CORE_KERNEL,
  serializeMotionCoreKernelSource,
  type MotionCoreKernel,
} from "@/engines/motion/runtime/sharedMotionKernel";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 5.3 — Multi-Animation Lifecycle, Copy/Paste, Keyframes & Scroll Progress", () => {
  beforeEach(() => {
    useEditorStore.getState().startFromBlank();
  });

  it("supports reordering, duplicating, and atomic Undo/Redo on stacked target animations", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const sec = useEditorStore.getState().sections[0];
    const targetId = `${sec.id}__zen-headline_0`;

    const fade = createMotionBindingFromPreset("fade-in", targetId, { id: "m_1" })!;
    const flt = createMotionBindingFromPreset("gentle-float", targetId, { id: "m_2" })!;
    useEditorStore.getState().applyMotionBindingToTarget({
      targetId,
      targetType: "component",
      candidate: fade,
      preview: false,
    });
    useEditorStore.getState().applyMotionBindingToTarget({
      targetId,
      targetType: "component",
      candidate: flt,
      preview: false,
    });

    expect(useEditorStore.getState().motions.bindings.map((b) => b.id)).toEqual(["m_1", "m_2"]);

    // Move m_2 up -> swaps to [m_2, m_1] in 1 atomic Undo step
    expect(useEditorStore.getState().reorderMotionBinding(targetId, "m_2", -1)).toBe(true);
    expect(useEditorStore.getState().motions.bindings.map((b) => b.id)).toEqual(["m_2", "m_1"]);
    // Out-of-bounds reorder returns false cleanly
    expect(useEditorStore.getState().reorderMotionBinding(targetId, "m_2", -1)).toBe(false);

    // Undo restores original order
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().motions.bindings.map((b) => b.id)).toEqual(["m_1", "m_2"]);

    // Duplicate m_1 -> inserts copy immediately after m_1 with fresh ID and "(Copy)" label
    const dup = useEditorStore.getState().duplicateMotionBinding("m_1");
    expect(dup).not.toBeNull();
    expect(dup!.id).not.toBe("m_1");
    expect(dup!.label).toContain("(Copy)");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(3);
    expect(useEditorStore.getState().motions.bindings[1].id).toBe(dup!.id);

    // Single-step Undo removes duplicated binding
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);
  });

  it("supports reusable Copy & Paste across components and sections with intra-batch afterMotion remapping", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const sec = useEditorStore.getState().sections[0];
    const srcEl = `${sec.id}__zen-headline_0`;
    const dstEl = `${sec.id}__zen-intro_0`;

    const mA = createMotionBindingFromPreset("fade-in", srcEl, { id: "cp_a" })!;
    const mB = createMotionBindingFromPreset("gentle-float", srcEl, { id: "cp_b" })!;
    // Chain mB after mA (make mB finite so dependency is valid)
    mB.trigger = { type: "afterMotion", afterMotionId: "cp_a" };
    mB.timing.iterations = 1;

    useEditorStore.getState().addMotionBinding(mA);
    useEditorStore.getState().addMotionBinding(mB);

    // Copy all motions on srcEl (transient clipboard; must NOT pollute serialized snapshot)
    expect(useEditorStore.getState().copyMotionsForTarget(srcEl)).toBe(true);
    expect(useEditorStore.getState().copiedMotions).toHaveLength(2);
    expect("copiedMotions" in useEditorStore.getState().serializeSnapshot()).toBe(false);

    // Paste onto dstEl -> remaps targetId + fresh binding IDs + preserves intra-batch afterMotion link!
    expect(
      useEditorStore.getState().pasteMotionsToTarget({
        targetId: dstEl,
        targetType: "component",
      })
    ).toBe("applied");

    const dstBindings = useEditorStore
      .getState()
      .motions.bindings.filter((b) => b.targetId === dstEl);
    expect(dstBindings).toHaveLength(2);
    expect(dstBindings[0].id).not.toBe("cp_a");
    expect(dstBindings[1].trigger.type).toBe("afterMotion");
    expect(dstBindings[1].trigger.afterMotionId).toBe(dstBindings[0].id);

    // Source bindings remain untouched
    expect(
      useEditorStore.getState().motions.bindings.filter((b) => b.targetId === srcEl)
    ).toHaveLength(2);

    // Locked target rejects paste cleanly
    const lockedEl = `${sec.id}__zen-link_0`;
    useEditorStore.getState().setElementOverride(lockedEl, { locked: true }, true);
    expect(
      useEditorStore.getState().pasteMotionsToTarget({
        targetId: lockedEl,
        targetType: "component",
      })
    ).toBe("locked");
  });

  it("validates custom keyframe tracks, segment easing, transformOrigin, and afterMotion cycle prevention", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const sec = useEditorStore.getState().sections[0];
    const elId = `${sec.id}__zen-headline_0`;

    const binding = createMotionBindingFromPreset("fade-in", elId, { id: "kf_custom" })!;
    useEditorStore.getState().addMotionBinding(binding);

    // Add a custom multi-keyframe rotation track + transformOrigin
    const updated = useEditorStore.getState().updateMotionBinding("kf_custom", {
      kind: "keyframes",
      timing: { ...binding.timing, transformOrigin: "top left" },
      tracks: [
        ...binding.tracks,
        {
          id: "tr_rot_custom",
          property: "rotate",
          unit: "deg",
          enabled: true,
          keyframes: [
            { id: "rk0", offset: 0, value: -12, easing: "snappy" },
            { id: "rk1", offset: 0.5, value: 8, easing: "spring-soft" },
            { id: "rk2", offset: 1, value: 0 },
          ],
        },
      ],
    });
    expect(updated).toBe(true);

    // Reject < 2 keyframes on a track
    expect(
      useEditorStore.getState().updateMotionBinding("kf_custom", {
        tracks: [
          {
            id: "tr_bad",
            property: "x",
            unit: "px",
            keyframes: [{ id: "only_one", offset: 0, value: 10 }],
          },
        ],
      })
    ).toBe(false);

    // afterMotion cycle validator blocks infinite-loop predecessor
    const loopB = createMotionBindingFromPreset("gentle-float", `${sec.id}__zen-intro_0`, {
      id: "loop_inf",
    })!;
    useEditorStore.getState().addMotionBinding(loopB);
    const issues = validateAfterMotionCandidate(useEditorStore.getState().motions.bindings, {
      ...binding,
      trigger: { type: "afterMotion", afterMotionId: "loop_inf" },
    });
    expect(issues.some((i) => i.code === "infinite-dependency")).toBe(true);

    // Export includes custom keyframe track & transformOrigin
    const snap = useEditorStore.getState().serializeSnapshot();
    const html = buildStandaloneHtml(snap);
    expect(html).toContain("kf_custom");
    expect(html).toContain("top left");
  });

  it("evaluates passive scrollProgress identically in shared kernel, Studio runtime, and exported JS (and disables under reduced motion)", () => {
    const exportKernel = new Function(`return ${serializeMotionCoreKernelSource()}`)() as MotionCoreKernel;

    for (const top of [900, 700, 400, 100, -150]) {
      expect(exportKernel.computeScrollProgress(top, 200, 800, 0.1, 0.85)).toBe(
        MOTION_CORE_KERNEL.computeScrollProgress(top, 200, 800, 0.1, 0.85)
      );
    }
    // Reversible progress increases as element scrolls upward through viewport
    const pBottom = MOTION_CORE_KERNEL.computeScrollProgress(750, 200, 800, 0.1, 0.85);
    const pMid = MOTION_CORE_KERNEL.computeScrollProgress(350, 200, 800, 0.1, 0.85);
    const pTop = MOTION_CORE_KERNEL.computeScrollProgress(-100, 200, 800, 0.1, 0.85);
    expect(pMid).toBeGreaterThan(pBottom);
    expect(pTop).toBeGreaterThan(pMid);

    // Mount scrollProgress binding in DOM and verify passive scrub + reduced-motion disable
    const root = document.createElement("div");
    root.innerHTML = `<div data-el-id="sc_el">Scroll Me</div>`;
    const el = root.querySelector<HTMLElement>('[data-el-id="sc_el"]')!;
    el.getBoundingClientRect = () =>
      ({ top: 350, height: 200, bottom: 550, left: 0, right: 200, width: 200, x: 0, y: 350, toJSON: () => ({}) }) as DOMRect;

    const scrollB = createMotionBindingFromPreset("editorial-rise", "sc_el", { id: "b_scroll" })!;
    scrollB.trigger = { type: "scrollProgress", scrollRange: [0.1, 0.85] };

    const ctrlNormal = mountMotionRuntime(root, [scrollB], {
      device: "desktop",
      reducedMotion: false,
    });
    expect(el.style.translate).toMatch(/px/);
    ctrlNormal.destroy();
    expect(el.style.translate).toBe("");

    // Under reduced motion, scrollProgress is cleanly disabled
    const ctrlReduced = mountMotionRuntime(root, [scrollB], {
      device: "desktop",
      reducedMotion: true,
    });
    expect(el.style.translate).toBe("");
    ctrlReduced.destroy();

    // Standalone export emitter includes passive scroll-progress engine
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const firstSec = useEditorStore.getState().sections[0];
    const scrollExportB = createMotionBindingFromPreset(
      "editorial-rise",
      `${firstSec.id}__zen-headline_0`,
      { id: "b_scroll_exp" }
    )!;
    scrollExportB.trigger = { type: "scrollProgress", scrollRange: [0.1, 0.85] };
    useEditorStore.getState().addMotionBinding(scrollExportB);
    const js = buildMotionExportJs(useEditorStore.getState().serializeSnapshot());
    expect(js).toContain("computeScrollProgress");
    expect(js).toContain("scrollItems");
  });
});
