import { strFromU8, unzipSync } from "fflate";
import { beforeEach, describe, expect, it } from "vitest";
import { migrateV1ToV2, v2ToV1Snapshot } from "@/domain/document/migrations";
import {
  composeChannelsForElement,
  evaluateBindingAt,
  evaluateEasing,
} from "@/domain/motion/compositor";
import {
  resolveMotionDependencies,
  validateAfterMotionCandidate,
} from "@/domain/motion/dependencyGraph";
import {
  LEGACY_ANIM_ID_MAP,
  mergeLegacyAnimationsWithMotionSlice,
} from "@/domain/motion/legacyBridge";
import {
  createEmptyMotionSlice,
  isValidMotionEasing,
  isValidTransformOrigin,
  MotionBindingSchema,
  sanitizeMotionDocumentSlice,
} from "@/domain/motion/schema";
import {
  MAX_KEYFRAMES_PER_TRACK,
  MAX_MOTION_BINDINGS,
  MAX_TRACKS_PER_BINDING,
  MOTION_SCHEMA_VERSION,
  type MotionBinding,
  type MotionTrack,
} from "@/domain/motion/types";
import { applyOverrideToDom } from "@/engines/canvas/overrideEngine";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { buildOfflineZipBundle } from "@/engines/export/zipExporter";
import { buildMotionExportJs } from "@/engines/motion/export/motionExportEmitter";
import { createMotionBindingFromPreset } from "@/engines/motion/registry/presets";
import { mountMotionRuntime } from "@/engines/motion/runtime/motionRuntime";
import { useEditorStore } from "@/stores/editorStore";

function makeBinding(overrides: Partial<MotionBinding> & { id: string; targetId: string }): MotionBinding {
  const base = createMotionBindingFromPreset("editorial-rise", overrides.targetId, {
    id: overrides.id,
    targetType: overrides.targetType ?? "component",
  })!;
  return {
    ...base,
    ...overrides,
    trigger: overrides.trigger ? { ...overrides.trigger } : base.trigger,
    timing: overrides.timing ? { ...base.timing, ...overrides.timing } : base.timing,
    tracks: overrides.tracks ?? base.tracks,
  };
}

describe("Checkpoint 5.1 — Motion Foundation, Composition, Security & Export Parity", () => {
  beforeEach(() => {
    useEditorStore.getState().startFromBlank();
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 1. SCHEMA & SECURITY SAFEGUARDS (Amendment 4)
  // ───────────────────────────────────────────────────────────────────────────
  describe("Schema Validation & Security Safeguards", () => {
    it("rejects NaN, Infinity, out-of-range numeric values, unsafe easings, transform-origins, and unapproved effectIds", () => {
      expect(isValidMotionEasing("silk-out")).toBe(true);
      expect(isValidMotionEasing("cubic-bezier(0.22, 1, 0.36, 1)")).toBe(true);
      expect(isValidMotionEasing("steps(4, end)")).toBe(true);
      expect(isValidMotionEasing("javascript:alert(1)")).toBe(false);
      expect(isValidMotionEasing("ease; background:url(https://evil.test)")).toBe(false);
      expect(isValidMotionEasing("cubic-bezier(2.5, 0, 0, 1)")).toBe(false);
      expect(isValidMotionEasing("steps(99, end)")).toBe(false);

      expect(isValidTransformOrigin("center")).toBe(true);
      expect(isValidTransformOrigin("50% 0%")).toBe(true);
      expect(isValidTransformOrigin("top left")).toBe(true);
      expect(isValidTransformOrigin("center; background:red")).toBe(false);
      expect(isValidTransformOrigin("expression(alert(1))")).toBe(false);

      const valid = makeBinding({ id: "b_ok", targetId: "el_1" });
      expect(MotionBindingSchema.safeParse(valid).success).toBe(true);

      // NaN & Infinity
      const nanTrack: MotionTrack = {
        id: "t_nan",
        property: "x",
        unit: "px",
        keyframes: [
          { id: "k0", offset: 0, value: Number.NaN },
          { id: "k1", offset: 1, value: 0 },
        ],
      };
      expect(MotionBindingSchema.safeParse({ ...valid, tracks: [nanTrack] }).success).toBe(false);

      const infTrack: MotionTrack = {
        id: "t_inf",
        property: "y",
        unit: "px",
        keyframes: [
          { id: "k0", offset: 0, value: Number.POSITIVE_INFINITY },
          { id: "k1", offset: 1, value: 0 },
        ],
      };
      expect(MotionBindingSchema.safeParse({ ...valid, tracks: [infTrack] }).success).toBe(false);

      // Out-of-bounds property values
      const oobX: MotionTrack = {
        id: "t_oob",
        property: "x",
        unit: "px",
        keyframes: [
          { id: "k0", offset: 0, value: 99999 },
          { id: "k1", offset: 1, value: 0 },
        ],
      };
      expect(MotionBindingSchema.safeParse({ ...valid, tracks: [oobX] }).success).toBe(false);

      const oobScale: MotionTrack = {
        id: "t_sc",
        property: "scaleX",
        unit: "x",
        keyframes: [
          { id: "k0", offset: 0, value: 0 },
          { id: "k1", offset: 1, value: 1 },
        ],
      };
      expect(MotionBindingSchema.safeParse({ ...valid, tracks: [oobScale] }).success).toBe(false);

      const oobOpacity: MotionTrack = {
        id: "t_op",
        property: "opacity",
        unit: "%",
        keyframes: [
          { id: "k0", offset: 0, value: 150 },
          { id: "k1", offset: 1, value: 100 },
        ],
      };
      expect(MotionBindingSchema.safeParse({ ...valid, tracks: [oobOpacity] }).success).toBe(false);

      // Unapproved procedural effectId
      const badProcedural = {
        ...valid,
        kind: "procedural" as const,
        effectId: "evil-arbitrary-script" as never,
      };
      expect(MotionBindingSchema.safeParse(badProcedural).success).toBe(false);

      // Unsafe transformOrigin
      const badOrigin = {
        ...valid,
        timing: { ...valid.timing, transformOrigin: "50% 50%; background:url(x)" },
      };
      expect(MotionBindingSchema.safeParse(badOrigin).success).toBe(false);
    });

    it("enforces bounded binding counts (<= 64), track counts (<= 12), and keyframe counts (<= 24)", () => {
      const tooManyBindings = Array.from({ length: MAX_MOTION_BINDINGS + 5 }, (_, i) =>
        makeBinding({ id: `b_${i}`, targetId: `el_${i}` })
      );
      const { slice, issues } = sanitizeMotionDocumentSlice({
        version: MOTION_SCHEMA_VERSION,
        bindings: tooManyBindings,
      });
      expect(slice.bindings).toHaveLength(MAX_MOTION_BINDINGS);
      expect(issues.some((i) => i.code === "schema-clamped")).toBe(true);

      const tooManyTracks = Array.from({ length: MAX_TRACKS_PER_BINDING + 2 }, (_, i) => ({
        id: `tr_${i}`,
        property: "x" as const,
        unit: "px" as const,
        keyframes: [
          { id: "k0", offset: 0, value: 0 },
          { id: "k1", offset: 1, value: 10 },
        ],
      }));
      expect(
        MotionBindingSchema.safeParse(makeBinding({ id: "b_tr", targetId: "el_1", tracks: tooManyTracks })).success
      ).toBe(false);

      const tooManyKeyframes = Array.from({ length: MAX_KEYFRAMES_PER_TRACK + 2 }, (_, i) => ({
        id: `kf_${i}`,
        offset: i / (MAX_KEYFRAMES_PER_TRACK + 1),
        value: i,
      }));
      expect(
        MotionBindingSchema.safeParse(
          makeBinding({
            id: "b_kf",
            targetId: "el_1",
            tracks: [{ id: "tr_kf", property: "x", unit: "px", keyframes: tooManyKeyframes }],
          })
        ).success
      ).toBe(false);
    });

    it("emits 0 bytes when no motions exist and escapes malicious payloads safely in export JS", () => {
      useEditorStore.getState().applyTemplate("noir-monochrome");
      const emptySnap = useEditorStore.getState().serializeSnapshot();
      expect(buildMotionExportJs(emptySnap)).toBe("");

      // Inject an attempted script-breakout string into a motion binding label / targetId
      const snapWithEvil = useEditorStore.getState().serializeSnapshot();
      const b = makeBinding({ id: "b_safe", targetId: "el_1" });
      // Force an unsafe raw string into snapshot (bypassing Zod) to verify serializer hardening + sanitization
      snapWithEvil.motions = {
        version: 1,
        bindings: [
          b,
          {
            ...makeBinding({ id: "b_xss", targetId: 'el_2"></script><script>alert(1)</script>' }),
            label: "</script><img src=x onerror=alert(1)>",
          },
        ],
      };

      const exportedJs = buildMotionExportJs(snapWithEvil);
      expect(exportedJs.length).toBeGreaterThan(0);
      // Malicious binding must be dropped by sanitizeMotionDocumentSlice AND raw </script> can never appear
      expect(exportedJs).not.toContain("</script");
      expect(exportedJs).not.toContain("alert(1)");
      expect(exportedJs).toContain("b_safe");
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 2. DEPENDENCY & SEQUENCING GRAPH VALIDATION (Amendment 3)
  // ───────────────────────────────────────────────────────────────────────────
  describe("Dependency & Sequencing Graph Validation", () => {
    it("breaks self-references, 2-node/3-node cycles, infinite waits, dangling targets, and disabled targets", () => {
      const selfRef = makeBinding({
        id: "self_a",
        targetId: "el_1",
        trigger: { type: "afterMotion", afterMotionId: "self_a" },
      });
      const cycA = makeBinding({
        id: "cyc_a",
        targetId: "el_2",
        trigger: { type: "afterMotion", afterMotionId: "cyc_c" },
      });
      const cycB = makeBinding({
        id: "cyc_b",
        targetId: "el_3",
        trigger: { type: "afterMotion", afterMotionId: "cyc_a" },
      });
      const cycC = makeBinding({
        id: "cyc_c",
        targetId: "el_4",
        trigger: { type: "afterMotion", afterMotionId: "cyc_b" },
      });
      const loopParent = createMotionBindingFromPreset("gentle-float", "el_5", { id: "loop_p" })!;
      const waitOnLoop = makeBinding({
        id: "wait_loop",
        targetId: "el_6",
        trigger: { type: "afterMotion", afterMotionId: "loop_p" },
      });
      const dangling = makeBinding({
        id: "dang_1",
        targetId: "el_7",
        trigger: { type: "afterMotion", afterMotionId: "nonexistent_id" },
      });
      const disabledParent = makeBinding({
        id: "dis_p",
        targetId: "el_8",
        enabled: false,
      });
      const waitOnDisabled = makeBinding({
        id: "wait_dis",
        targetId: "el_9",
        trigger: { type: "afterMotion", afterMotionId: "dis_p" },
      });

      const resolved = resolveMotionDependencies([
        selfRef,
        cycA,
        cycB,
        cycC,
        loopParent,
        waitOnLoop,
        dangling,
        disabledParent,
        waitOnDisabled,
      ]);

      expect(resolved.issues.some((i) => i.code === "self-dependency" && i.bindingId === "self_a")).toBe(true);
      expect(resolved.issues.some((i) => i.code === "circular-dependency")).toBe(true);
      expect(resolved.issues.some((i) => i.code === "infinite-dependency" && i.bindingId === "wait_loop")).toBe(true);
      expect(resolved.issues.some((i) => i.code === "dangling-dependency" && i.bindingId === "dang_1")).toBe(true);
      expect(resolved.issues.some((i) => i.code === "disabled-dependency" && i.bindingId === "wait_dis")).toBe(true);

      // Every broken dependency must fall back to a safe trigger (never remain stuck as afterMotion)
      expect(resolved.effectiveTriggerById["self_a"].type).toBe("onEnterViewport");
      expect(resolved.effectiveTriggerById["wait_loop"].type).toBe("onEnterViewport");
      expect(resolved.effectiveTriggerById["dang_1"].type).toBe("onEnterViewport");
      expect(resolved.effectiveTriggerById["wait_dis"].type).toBe("onEnterViewport");
      // At least one cycle edge was broken so no cycle remains in dependentsById
      const cycleStillWaiting = ["cyc_a", "cyc_b", "cyc_c"].filter(
        (id) => resolved.effectiveTriggerById[id].type === "afterMotion"
      );
      expect(cycleStillWaiting.length).toBeLessThan(3);

      // Candidate validator blocks self and infinite targets up front
      expect(validateAfterMotionCandidate([loopParent], waitOnLoop).length).toBeGreaterThan(0);
      expect(validateAfterMotionCandidate([], selfRef).length).toBeGreaterThan(0);
    });

    it("orders valid chains topologically and chains runtime execution on completion", () => {
      const a = makeBinding({
        id: "chain_a",
        targetId: "el_a",
        trigger: { type: "onLoad" },
        timing: { durationMs: 100, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
        reducedMotion: "instant",
      });
      const b = makeBinding({
        id: "chain_b",
        targetId: "el_b",
        trigger: { type: "afterMotion", afterMotionId: "chain_a" },
        timing: { durationMs: 100, delayMs: 0, easing: "linear", direction: "normal", iterations: 1, fillMode: "both" },
        reducedMotion: "instant",
      });

      const resolved = resolveMotionDependencies([b, a]);
      expect(resolved.issues).toHaveLength(0);
      expect(resolved.orderedBindings.map((x) => x.id)).toEqual(["chain_a", "chain_b"]);
      expect(resolved.dependentsById["chain_a"]).toEqual(["chain_b"]);

      // Mount in DOM with reducedMotion=true ("instant" completes synchronously in 1ms and triggers dependent)
      const root = document.createElement("div");
      root.innerHTML = `<div data-el-id="el_a">A</div><div data-el-id="el_b">B</div>`;
      const completed: string[] = [];
      const ctrl = mountMotionRuntime(root, [b, a], {
        device: "desktop",
        reducedMotion: true,
        onBindingComplete: (id) => completed.push(id),
      });
      expect(completed).toEqual(["chain_a", "chain_b"]);
      ctrl.destroy();
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. CHANNEL-LEVEL MOTION COMPOSITION (Amendment 2)
  // ───────────────────────────────────────────────────────────────────────────
  describe("Channel-Level Motion Composition & Base Transform Preservation", () => {
    it("composes independent X + Y, ScaleX + ScaleY, and Rotate channels across concurrent bindings without clobbering", () => {
      const out = composeChannelsForElement([
        {
          bindingId: "b_x",
          triggerType: "onEnterViewport",
          priority: 0,
          orderIndex: 0,
          values: { x: 40, scaleX: 1.25 },
          transformOrigin: "top left",
        },
        {
          bindingId: "b_y",
          triggerType: "loop",
          priority: 0,
          orderIndex: 1,
          values: { y: -15, scaleY: 0.85, rotate: 12 },
        },
      ]);

      expect(out.translate).toBe("40px -15px");
      expect(out.scale).toBe("1.25 0.85");
      expect(out.rotate).toBe("12deg");
      expect(out.transformOrigin).toBe("top left");
      expect(out.conflicts).toEqual([]);
      expect(out.winners.x).toBe("b_x");
      expect(out.winners.y).toBe("b_y");
      expect(out.winners.scaleX).toBe("b_x");
      expect(out.winners.scaleY).toBe("b_y");
      expect(out.winners.rotate).toBe("b_y");
    });

    it("resolves conflicting concurrent tracks deterministically: Interaction > Entrance > Scroll > Loop > Priority > Order", () => {
      const out = composeChannelsForElement([
        {
          bindingId: "loop_low",
          triggerType: "loop",
          priority: 50,
          orderIndex: 0,
          values: { y: 10 },
        },
        {
          bindingId: "scroll_mid",
          triggerType: "scrollProgress",
          priority: 10,
          orderIndex: 1,
          values: { y: 20 },
        },
        {
          bindingId: "enter_high",
          triggerType: "onEnterViewport",
          priority: 0,
          orderIndex: 2,
          values: { y: 30 },
        },
        {
          bindingId: "hover_top",
          triggerType: "onHover",
          priority: -10,
          orderIndex: 3,
          values: { y: 40 },
        },
      ]);

      expect(out.translate).toBe("0px 40px");
      expect(out.winners.y).toBe("hover_top");
      expect(out.conflicts).toContain("y");

      // Same tier: higher priority wins, then higher orderIndex
      const sameTier = composeChannelsForElement([
        { bindingId: "a", triggerType: "loop", priority: 1, orderIndex: 0, values: { rotate: 5 } },
        { bindingId: "b", triggerType: "loop", priority: 5, orderIndex: 0, values: { rotate: 15 } },
      ]);
      expect(sameTier.rotate).toBe("15deg");
      expect(sameTier.winners.rotate).toBe("b");
    });

    it("preserves base user transform (x, y, rot, flipX, flipY), transformOrigin, and nested parent/child animations on DOM", () => {
      const root = document.createElement("div");
      root.className = "pf-canvas";
      root.innerHTML = `
        <div class="pf-section-wrap" data-sec-id="sec_1">
          <div data-el-id="sec_1__card_0">
            <h2 data-el-id="sec_1__title_0">Hello</h2>
          </div>
        </div>
      `;
      const card = root.querySelector<HTMLElement>('[data-el-id="sec_1__card_0"]')!;
      const title = root.querySelector<HTMLElement>('[data-el-id="sec_1__title_0"]')!;

      // Apply user base override: x=14, y=-6, rot=18, flipX=true, flipY=true
      applyOverrideToDom(card, { x: 14, y: -6, rot: 18, scale: 1.1, flipX: true, flipY: true });
      const expectedBaseTransform = card.style.transform;
      expect(expectedBaseTransform).toContain("rotate(18deg)");
      expect(expectedBaseTransform).toContain("scale(-1.1, -1.1)");

      const parentMotion = makeBinding({
        id: "m_parent",
        targetId: "sec_1__card_0",
        trigger: { type: "manual" },
        timing: {
          durationMs: 1000,
          delayMs: 0,
          easing: "linear",
          direction: "normal",
          iterations: 1,
          fillMode: "both",
          transformOrigin: "bottom right",
        },
        tracks: [
          {
            id: "tr_px",
            property: "x",
            unit: "px",
            keyframes: [
              { id: "k0", offset: 0, value: 0 },
              { id: "k1", offset: 1, value: 100 },
            ],
          },
          {
            id: "tr_pr",
            property: "rotate",
            unit: "deg",
            keyframes: [
              { id: "k0", offset: 0, value: 0 },
              { id: "k1", offset: 1, value: 30 },
            ],
          },
        ],
      });

      const childMotion = makeBinding({
        id: "m_child",
        targetId: "sec_1__title_0",
        trigger: { type: "manual" },
        timing: {
          durationMs: 1000,
          delayMs: 0,
          easing: "linear",
          direction: "normal",
          iterations: 1,
          fillMode: "both",
        },
        tracks: [
          {
            id: "tr_cy",
            property: "y",
            unit: "px",
            keyframes: [
              { id: "k0", offset: 0, value: 40 },
              { id: "k1", offset: 1, value: 0 },
            ],
          },
          {
            id: "tr_cs",
            property: "scaleY",
            unit: "x",
            keyframes: [
              { id: "k0", offset: 0, value: 0.5 },
              { id: "k1", offset: 1, value: 1.5 },
            ],
          },
        ],
      });

      const ctrl = mountMotionRuntime(root, [parentMotion, childMotion], {
        device: "desktop",
        reducedMotion: false,
      });

      const parentMid = ctrl.scrubBinding("m_parent", 500);
      const childMid = ctrl.scrubBinding("m_child", 500);

      expect(parentMid?.translate).toBe("50px 0px");
      expect(parentMid?.rotate).toBe("15deg");
      expect(parentMid?.transformOrigin).toBe("bottom right");
      // Base user transform MUST remain 100% untouched while CSS individual properties animate!
      expect(card.style.transform).toBe(expectedBaseTransform);
      expect(card.style.translate).toBe("50px 0px");
      expect(card.style.rotate).toBe("15deg");
      expect(card.style.transformOrigin).toBe("bottom right");

      expect(childMid?.translate).toBe("0px 20px");
      expect(childMid?.scale).toBe("1 1");
      expect(title.style.translate).toBe("0px 20px");

      // Destroying runtime cleanly restores animated inline styles while preserving base user transform!
      ctrl.destroy();
      expect(card.style.translate).toBe("");
      expect(card.style.rotate).toBe("");
      expect(card.style.transformOrigin).toBe("");
      expect(card.style.transform).toBe(expectedBaseTransform);
      expect(title.style.translate).toBe("");
    });

    it("evaluates named, cubic-bezier, and steps easings cleanly", () => {
      expect(evaluateEasing("silk-out", 0)).toBe(0);
      expect(evaluateEasing("silk-out", 1)).toBe(1);
      expect(evaluateEasing("linear", 0.5)).toBeCloseTo(0.5, 4);
      expect(evaluateEasing("silk-out", 0.5)).toBeGreaterThan(0.5);
      expect(evaluateEasing("steps(4, end)", 0.3)).toBeCloseTo(0.25, 4);

      const sample = evaluateBindingAt(makeBinding({ id: "ev", targetId: "t" }), 0.5, {
        intensityScale: 1,
      });
      expect(Number(sample.opacity)).toBeGreaterThan(0);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. LEGACY ANIMATION REMEDIATION & IDEMPOTENCY (Amendment 4)
  // ───────────────────────────────────────────────────────────────────────────
  describe("Legacy Animation Bridge & Idempotency", () => {
    it("maps all legacy overrideEngine and CSS animation IDs without duplicating or discarding ov.anim", () => {
      const legacyNames = Object.keys(LEGACY_ANIM_ID_MAP);
      expect(legacyNames.length).toBeGreaterThanOrEqual(20);

      const desktopOverrides: Record<string, { anim?: { name: string; duration?: number; delay?: number; easing?: string } }> = {};
      legacyNames.forEach((name, idx) => {
        desktopOverrides[`el_${idx}`] = {
          anim: { name, duration: 0.9, delay: 0.2, easing: "ease-out" },
        };
      });

      const overrides = { desktop: desktopOverrides, mobile: {} };
      const firstPass = mergeLegacyAnimationsWithMotionSlice(createEmptyMotionSlice(), overrides, "desktop");
      expect(firstPass).toHaveLength(legacyNames.length);
      expect(firstPass[0].timing.durationMs).toBe(900);
      expect(firstPass[0].timing.delayMs).toBe(200);
      // Original ov.anim must remain completely intact (non-destructive)
      expect(overrides.desktop.el_0.anim?.name).toBe(legacyNames[0]);

      // Passing the merged bindings back in MUST be strictly idempotent (zero duplicates!)
      const secondPass = mergeLegacyAnimationsWithMotionSlice(
        { version: 1, bindings: firstPass },
        overrides,
        "desktop"
      );
      expect(secondPass).toHaveLength(firstPass.length);

      // Explicit binding on el_0 suppresses legacy synthesis for el_0 without deleting ov.anim
      const explicit = makeBinding({ id: "custom_explicit", targetId: "el_0" });
      const withExplicit = mergeLegacyAnimationsWithMotionSlice(
        { version: 1, bindings: [explicit] },
        overrides,
        "desktop"
      );
      expect(withExplicit.filter((b) => b.targetId === "el_0")).toHaveLength(1);
      expect(withExplicit.find((b) => b.targetId === "el_0")?.id).toBe("custom_explicit");
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 5. STORE LIFECYCLE, UNDO/REDO, & V1<->V2 MIGRATION
  // ───────────────────────────────────────────────────────────────────────────
  describe("Zustand Store Lifecycle, Undo/Redo & V1<->V2 Compatibility", () => {
    it("supports atomic add/update/remove with single-step Undo/Redo and prunes/remaps on delete/duplicate", () => {
      const store = useEditorStore.getState();
      store.applyTemplate("wabi-sabi-zen");
      const firstSec = useEditorStore.getState().sections[0];
      const freeId = "free-motion-card";
      store.addFreeElement({ id: freeId, kind: "card", x: 40, y: 80, width: 220, title: "Motion Card", body: "Demo" });

      const b1 = makeBinding({ id: "m_1", targetId: `${firstSec.id}__el_0` });
      const b2 = makeBinding({
        id: "m_2",
        targetId: freeId,
        trigger: { type: "afterMotion", afterMotionId: "m_1" },
      });

      expect(useEditorStore.getState().addMotionBinding(b1)).toBe(true);
      expect(useEditorStore.getState().addMotionBinding(b2)).toBe(true);
      expect(useEditorStore.getState().motions.bindings).toHaveLength(2);

      // Undo removes b2 in 1 atomic step; Redo restores it
      expect(useEditorStore.getState().undo()).toBe(true);
      expect(useEditorStore.getState().motions.bindings).toHaveLength(1);
      expect(useEditorStore.getState().redo()).toBe(true);
      expect(useEditorStore.getState().motions.bindings).toHaveLength(2);

      // Duplicating free element clones its motion binding with remapped targetId
      useEditorStore.getState().selectElements([freeId]);
      useEditorStore.getState().duplicateSelectedElements();
      const dupFreeId = useEditorStore.getState().selectedElementIds[0];
      expect(dupFreeId).not.toBe(freeId);
      expect(useEditorStore.getState().motions.bindings.some((b) => b.targetId === dupFreeId)).toBe(true);

      // Duplicating section clones section-descendant binding with remapped `${newSecId}__el_0`
      const dupSec = useEditorStore.getState().duplicateSection(firstSec.id);
      expect(dupSec).not.toBeNull();
      expect(
        useEditorStore.getState().motions.bindings.some((b) => b.targetId === `${dupSec!.id}__el_0`)
      ).toBe(true);

      // Deleting original section prunes `m_1` AND demotes `m_2`'s dangling afterMotionId cleanly!
      useEditorStore.getState().deleteSection(firstSec.id);
      expect(useEditorStore.getState().motions.bindings.some((b) => b.id === "m_1")).toBe(false);
      const updatedM2 = useEditorStore.getState().motions.bindings.find((b) => b.id === "m_2");
      expect(updatedM2?.trigger.type).toBe("onEnterViewport");

      // V1 <-> V2 round-trip preserves motions losslessly
      const snapV1 = useEditorStore.getState().serializeSnapshot();
      const v2 = migrateV1ToV2(snapV1, { documentId: "doc_m5" });
      expect(v2.motions?.bindings.length).toBe(snapV1.motions?.bindings.length);
      const roundTrip = v2ToV1Snapshot(v2);
      expect(roundTrip.motions?.bindings).toEqual(v2.motions?.bindings);
    });
  });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. ACCESSIBILITY & EARLY EXPORT PROOF-OF-CONCEPT (Amendments 7 & 8)
  // ───────────────────────────────────────────────────────────────────────────
  describe("Reduced Motion, Pause Control & Export Parity", () => {
    it("respects prefers-reduced-motion: reduce (disables loops, converts fade to opacity-only)", () => {
      const root = document.createElement("div");
      root.innerHTML = `<div data-el-id="el_loop">Loop</div><div data-el-id="el_fade">Fade</div>`;
      const loopB = createMotionBindingFromPreset("gentle-float", "el_loop", { id: "b_loop" })!;
      const fadeB = makeBinding({
        id: "b_fade",
        targetId: "el_fade",
        trigger: { type: "onLoad" },
        reducedMotion: "fade",
      });

      const ctrl = mountMotionRuntime(root, [loopB, fadeB], {
        device: "desktop",
        reducedMotion: true,
      });

      // Continuous loop is disabled under reduced motion
      expect(ctrl.scrubBinding("b_loop", 500)).toBeNull();
      // Entrance with reducedMotion="fade" removes spatial translate and animates opacity only
      const fadeMid = ctrl.scrubBinding("b_fade", 90);
      expect(fadeMid?.translate).toBeUndefined();
      expect(fadeMid?.opacity).toBeDefined();
      ctrl.destroy();
    });

    it("embeds the shared motion runtime into both Standalone HTML and Offline ZIP exports", async () => {
      useEditorStore.getState().applyTemplate("wabi-sabi-zen");
      const firstSec = useEditorStore.getState().sections[0];
      const targetId = `${firstSec.id}__zen-headline_0`;

      // Add a base rotation + flip override AND a continuous loop motion binding
      useEditorStore.getState().setElementOverride(targetId, { rot: 12, flipX: true }, true);
      const floatBinding = createMotionBindingFromPreset("gentle-float", targetId, { id: "poc_float" })!;
      useEditorStore.getState().addMotionBinding(floatBinding);

      const snap = useEditorStore.getState().serializeSnapshot();
      const html = buildStandaloneHtml(snap);
      expect(html).toContain("MOTION_DATA");
      expect(html).toContain("poc_float");
      expect(html).toContain("data-pf-motion-toggle");
      expect(html).toContain("rotate(12deg) scale(-1,1)!important");

      const zipRes = await buildOfflineZipBundle(snap, { packageOfflineFonts: false });
      const unzipped = unzipSync(zipRes.zipBytes);
      const runtimeJs = strFromU8(unzipped["runtime.js"]);
      const stylesCss = strFromU8(unzipped["styles.css"]);
      expect(runtimeJs).toContain("MOTION_DATA");
      expect(runtimeJs).toContain("poc_float");
      expect(runtimeJs).toContain("data-pf-motion-toggle");
      expect(stylesCss).toContain("rotate(12deg) scale(-1,1)!important");
    });
  });
});
