import { beforeEach, describe, expect, it } from "vitest";
import {
  detectMotionChannelConflicts,
  findConflictsAmongBindings,
  formatConflictProperties,
} from "@/domain/motion/conflicts";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import {
  createMotionBindingFromPreset,
  EXPANDED_SECTION_CATALOG_BLUEPRINTS,
  isMotionPresetImplemented,
  listMotionPresets,
  MOTION_PRESET_REGISTRY,
  SECTION_MOTION_CATEGORIES,
} from "@/engines/motion/registry/presets";
import { MotionBindingSchema } from "@/domain/motion/schema";
import {
  MOTION_CORE_KERNEL,
  serializeMotionCoreKernelSource,
  type MotionCoreKernel,
} from "@/engines/motion/runtime/sharedMotionKernel";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 5.2 — Shared Kernel Parity, Section Presets, Conflicts & Legacy Removal", () => {
  beforeEach(() => {
    useEditorStore.getState().startFromBlank();
  });

  it("guarantees bit-for-bit parity between Studio Preview kernel and serialized Export kernel", () => {
    const expr = serializeMotionCoreKernelSource();
    const exportKernel = new Function(`return ${expr}`)() as MotionCoreKernel;

    // 1. Easing curves parity
    for (const css of [
      "linear",
      "ease",
      "ease-in",
      "ease-out",
      "ease-in-out",
      "cubic-bezier(0.22, 1, 0.36, 1)",
      "steps(4, end)",
    ]) {
      for (const t of [0, 0.17, 0.5, 0.83, 1]) {
        expect(exportKernel.evalEase(css, t)).toBe(MOTION_CORE_KERNEL.evalEase(css, t));
      }
    }

    // 2. Progress & direction parity
    for (const dir of ["normal", "reverse", "alternate", "alternate-reverse"]) {
      for (const elapsed of [0, 150, 500, 1250, 2400]) {
        expect(exportKernel.resolveProgress(elapsed, 600, 100, 3, dir)).toEqual(
          MOTION_CORE_KERNEL.resolveProgress(elapsed, 600, 100, 3, dir)
        );
      }
    }

    // 3. Multi-track channel composition + conflict priority + hex color interpolation parity
    const runs = [
      {
        bindingId: "loop_a",
        triggerType: "loop",
        priority: 0,
        orderIndex: 0,
        progress: 0.5,
        defaultEasingCss: "linear",
        intensityScale: 1,
        tracks: [
          { property: "y" as const, keyframes: [[0, 0, ""], [1, -10, ""]] as Array<[number, number | string, string]> },
          { property: "color" as const, keyframes: [[0, "#000000", ""], [1, "#ffffff", ""]] as Array<[number, number | string, string]> },
        ],
      },
      {
        bindingId: "hover_b",
        triggerType: "onHover",
        priority: 0,
        orderIndex: 1,
        progress: 0.5,
        defaultEasingCss: "linear",
        intensityScale: 1,
        tracks: [
          { property: "y" as const, keyframes: [[0, 0, ""], [1, -24, ""]] as Array<[number, number | string, string]> },
          { property: "x" as const, keyframes: [[0, 0, ""], [1, 16, ""]] as Array<[number, number | string, string]> },
        ],
      },
    ];
    const previewOut = MOTION_CORE_KERNEL.composeRuns(runs);
    const exportOut = exportKernel.composeRuns(runs);
    expect(exportOut).toEqual(previewOut);
    expect(previewOut.translate).toBe("8px -12px");
    expect(previewOut.color).toBe("rgb(128, 128, 128)");
    expect(previewOut.winners.y).toBe("hover_b");
    expect(previewOut.winners.x).toBe("hover_b");
    expect(previewOut.conflicts).toEqual(["y"]);
  });

  it("filters implemented component & section presets accurately and excludes deferred procedural VFX", () => {
    const allImplemented = listMotionPresets({ onlyImplemented: true });
    expect(allImplemented.every((p) => isMotionPresetImplemented(p))).toBe(true);
    expect(allImplemented.every((p) => p.implemented !== false)).toBe(true);
    expect(MOTION_PRESET_REGISTRY.some((p) => p.kind === "procedural" && p.implemented === false)).toBe(true);

    const sectionsOnly = listMotionPresets({ targetType: "section", onlyImplemented: true });
    expect(sectionsOnly.length).toBeGreaterThanOrEqual(4);
    expect(sectionsOnly.every((p) => p.targetType === "section")).toBe(true);

    // Combined targetType + collection + search query
    const filtered = listMotionPresets({
      targetType: "component",
      collection: "elegant-luxury",
      query: "silk",
      onlyImplemented: true,
    });
    expect(filtered.map((p) => p.id)).toContain("silk-mask-reveal");
    expect(filtered.every((p) => p.targetType === "component")).toBe(true);

    // 3-category Section Motion taxonomy & 30-effect blueprint coverage across all 6 collections
    expect(SECTION_MOTION_CATEGORIES.map((c) => c.id)).toEqual(["reveal", "transition", "ambient"]);
    expect(EXPANDED_SECTION_CATALOG_BLUEPRINTS).toHaveLength(30);
    const byCollection = new Map<string, number>();
    for (const bp of EXPANDED_SECTION_CATALOG_BLUEPRINTS) {
      byCollection.set(bp.collection, (byCollection.get(bp.collection) ?? 0) + 1);
    }
    expect(byCollection.size).toBe(6);
    for (const count of byCollection.values()) {
      expect(count).toBe(5);
    }

    // Independent sectionCategory filter works with onlyImplemented: true across Reveals, Transitions, and Ambient (5.4B)
    const liveReveals = listMotionPresets({
      targetType: "section",
      sectionCategory: "reveal",
      onlyImplemented: true,
    });
    expect(liveReveals.length).toBeGreaterThanOrEqual(9);
    const liveTransitions = listMotionPresets({
      targetType: "section",
      sectionCategory: "transition",
      onlyImplemented: true,
    });
    expect(liveTransitions.length).toBeGreaterThanOrEqual(6);
    const liveAmbient = listMotionPresets({
      targetType: "section",
      sectionCategory: "ambient",
      onlyImplemented: true,
    });
    expect(liveAmbient.length).toBeGreaterThanOrEqual(3);

    // Valid optional SectionTransitionConfig passes strict schema; invalid direction rejected
    const secReveal = createMotionBindingFromPreset("section-silk-curtain", "sec_1", {
      targetType: "section",
    })!;
    expect(
      MotionBindingSchema.safeParse({
        ...secReveal,
        sectionCategory: "transition",
        transitionConfig: {
          adjacentTarget: "previous",
          direction: "vertical" as never,
          reversible: true,
          scrollDriven: true,
          mobileFallback: "fade",
        },
      }).success
    ).toBe(false);
    expect(
      MotionBindingSchema.safeParse({
        ...secReveal,
        sectionCategory: "transition",
        transitionConfig: {
          adjacentTarget: "previous",
          direction: "up",
          reversible: true,
          scrollDriven: true,
          mobileFallback: "fade",
        },
      }).success
    ).toBe(true);
  });

  it("allows compatible stacked motions on one component and surfaces explicit resolution for conflicting channels", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("wabi-sabi-zen");
    const firstSec = useEditorStore.getState().sections[0];
    const targetId = `${firstSec.id}__zen-headline_0`;

    // 1. Apply Fade In (opacity only)
    const fade = createMotionBindingFromPreset("fade-in", targetId, { id: "m_fade" })!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId,
        targetType: "component",
        candidate: fade,
        resolution: "check",
        preview: false,
      })
    ).toBe("applied");

    // 2. Stack Gentle Float (y only) -> disjoint channel, zero conflict, stacks immediately!
    const flt = createMotionBindingFromPreset("gentle-float", targetId, { id: "m_float" })!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId,
        targetType: "component",
        candidate: flt,
        resolution: "check",
        preview: false,
      })
    ).toBe("applied");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);
    expect(useEditorStore.getState().pendingMotionConflict).toBeNull();

    // 3. Attempt Editorial Rise (y + opacity) -> conflicts with BOTH m_fade and m_float!
    const rise = createMotionBindingFromPreset("editorial-rise", targetId, { id: "m_rise" })!;
    const conflictCheck = detectMotionChannelConflicts(useEditorStore.getState().motions.bindings, rise);
    expect(conflictCheck.hasConflict).toBe(true);
    expect(conflictCheck.conflictingProperties).toContain("y");
    expect(conflictCheck.conflictingProperties).toContain("opacity");
    expect(formatConflictProperties(conflictCheck.conflictingProperties)).toContain("Y Position");

    const res = useEditorStore.getState().applyMotionBindingToTarget({
      targetId,
      targetType: "component",
      candidate: rise,
      resolution: "check",
      preview: false,
    });
    expect(res).toBe("conflict");
    // Existing bindings must NEVER be silently discarded
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);
    expect(useEditorStore.getState().pendingMotionConflict?.candidate.id).toBe("m_rise");

    // 4a. Choose "stack" -> all 3 coexist & conflict badge map flags overlapping bindings
    useEditorStore.getState().resolvePendingMotionConflict("stack");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(3);
    expect(useEditorStore.getState().pendingMotionConflict).toBeNull();
    const badges = findConflictsAmongBindings(useEditorStore.getState().motions.bindings);
    expect(badges["m_rise"]).toContain("y");

    // 4b. Undo reverts the stacked addition in 1 atomic step
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);

    // 4c. Apply again and choose "replace" -> replaces conflicting bindings cleanly in 1 atomic Undo step
    useEditorStore.getState().applyMotionBindingToTarget({
      targetId,
      targetType: "component",
      candidate: rise,
      resolution: "check",
      preview: false,
    });
    useEditorStore.getState().resolvePendingMotionConflict("replace");
    expect(useEditorStore.getState().motions.bindings.map((b) => b.id)).toEqual(["m_rise"]);
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().motions.bindings).toHaveLength(2);
  });

  it("supports independent animations across 5 components + section in the same Hero without overwriting each other", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const heroSec = useEditorStore.getState().sections[1] ?? useEditorStore.getState().sections[0];
    const assignments: Array<[string, string, "component" | "section"]> = [
      [`${heroSec.id}__zen-headline_0`, "editorial-rise", "component"],
      [`${heroSec.id}__zen-intro_0`, "fade-in", "component"],
      [`${heroSec.id}__zen-portrait-frame_0`, "silk-mask-reveal", "component"],
      [`${heroSec.id}__zen-link_0`, "magnetic-lift-hover", "component"],
      [`${heroSec.id}__zen-hanko_0`, "gentle-float", "component"],
      [heroSec.id, "section-editorial-reveal", "section"],
    ];

    for (const [tid, presetId, tType] of assignments) {
      const b = createMotionBindingFromPreset(presetId, tid, { targetType: tType })!;
      const res = useEditorStore.getState().applyMotionBindingToTarget({
        targetId: tid,
        targetType: tType,
        candidate: b,
        resolution: "check",
        preview: false,
      });
      expect(res).toBe("applied");
    }

    const bindings = useEditorStore.getState().motions.bindings;
    expect(bindings).toHaveLength(6);
    for (const [tid, presetId] of assignments) {
      expect(bindings.some((b) => b.targetId === tid && b.presetId === presetId)).toBe(true);
    }

    // Save -> Hydrate reload preserves all 6 independent bindings verbatim
    const saved = useEditorStore.getState().serializeSnapshot();
    useEditorStore.getState().startFromBlank();
    expect(useEditorStore.getState().motions.bindings).toHaveLength(0);
    useEditorStore.getState().hydrateFromRecord({ data: saved });
    expect(useEditorStore.getState().motions.bindings).toHaveLength(6);
  });

  it("permanently removes migrated legacy ov.anim so it never reappears after reload or export (and supports Undo)", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const firstSec = useEditorStore.getState().sections[0];
    const targetId = `${firstSec.id}__zen-headline_0`;

    // Seed a legacy pre-Phase-5 portfolio element override with `ov.anim`
    useEditorStore.getState().setElementOverride(
      targetId,
      { anim: { name: "float-gentle", duration: 0.7, delay: 0 } },
      true
    );

    // Before removal: legacy bridge synthesizes `legacy_anim__...`
    const before = mergeLegacyAnimationsWithMotionSlice(
      useEditorStore.getState().motions,
      useEditorStore.getState().elementOverrides,
      "desktop"
    );
    expect(before).toHaveLength(1);
    expect(before[0].id).toContain("legacy_anim__");

    // Remove the migrated legacy animation via store action
    expect(useEditorStore.getState().removeMotionBinding(before[0].id, targetId)).toBe(true);

    // Must NOT reappear in merged list, reload, or Standalone HTML export!
    const afterRemove = mergeLegacyAnimationsWithMotionSlice(
      useEditorStore.getState().motions,
      useEditorStore.getState().elementOverrides,
      "desktop"
    );
    expect(afterRemove).toHaveLength(0);

    const snap = useEditorStore.getState().serializeSnapshot();
    expect(snap.elementOverrides.desktop[targetId]?.anim).toBeUndefined();
    const html = buildStandaloneHtml(snap);
    expect(html).not.toContain("MOTION_DATA");

    // Reloading the saved snapshot must still have 0 animations
    useEditorStore.getState().startFromBlank();
    useEditorStore.getState().hydrateFromRecord({ data: snap });
    expect(
      mergeLegacyAnimationsWithMotionSlice(
        useEditorStore.getState().motions,
        useEditorStore.getState().elementOverrides,
        "desktop"
      )
    ).toHaveLength(0);

    // Re-test Undo immediately after removal restores the legacy animation atomically
    useEditorStore.getState().setElementOverride(
      targetId,
      { anim: { name: "slide-up", duration: 0.7, delay: 0 } },
      true
    );
    const leg = mergeLegacyAnimationsWithMotionSlice(
      useEditorStore.getState().motions,
      useEditorStore.getState().elementOverrides,
      "desktop"
    )[0];
    useEditorStore.getState().removeMotionBinding(leg.id, targetId);
    expect(useEditorStore.getState().elementOverrides.desktop[targetId]?.anim).toBeUndefined();
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().elementOverrides.desktop[targetId]?.anim?.name).toBe("slide-up");
  });

  it("rejects locked components and locked sections cleanly", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const sec = useEditorStore.getState().sections[0];
    const elId = `${sec.id}__zen-headline_0`;

    useEditorStore.getState().setElementOverride(elId, { locked: true }, true);
    const compB = createMotionBindingFromPreset("fade-in", elId)!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate: compB,
        preview: false,
      })
    ).toBe("locked");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(0);

    useEditorStore.getState().updateSectionData(sec.id, { locked: true }, true);
    const secB = createMotionBindingFromPreset("section-editorial-reveal", sec.id, {
      targetType: "section",
    })!;
    expect(
      useEditorStore.getState().applyMotionBindingToTarget({
        targetId: sec.id,
        targetType: "section",
        candidate: secB,
        preview: false,
      })
    ).toBe("locked");
    expect(useEditorStore.getState().motions.bindings).toHaveLength(0);
  });
});
