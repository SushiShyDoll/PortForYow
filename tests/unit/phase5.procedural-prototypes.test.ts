import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { createEmptyMotionSlice, sanitizeMotionDocumentSlice } from "@/domain/motion/schema";
import { buildMotionExportJs } from "@/engines/motion/export/motionExportEmitter";
import { buildOfflineZipBundle } from "@/engines/export/zipExporter";
import {
  PROCEDURAL_MATH_KERNEL,
  serializeProceduralMathKernelSource,
} from "@/engines/motion/procedural/prngAndNoise";
import {
  getProceduralPrimitiveFactory,
  ProceduralOverlayManager,
  serializeGlassShatterSource,
  serializePaperBurnSource,
} from "@/engines/motion/procedural/proceduralRuntime";
import {
  createMotionBindingFromPreset,
  isMotionPresetImplemented,
  listMotionPresets,
} from "@/engines/motion/registry/presets";
import type { EditorDocumentSnapshot } from "@/types/editor";

function makeSnapshot(bindings: ReturnType<typeof createMotionBindingFromPreset>[]): EditorDocumentSnapshot {
  return {
    title: "Procedural Test Portfolio",
    handle: "proc-test",
    theme: {
      preset: "minimal",
      bg: "#F8F7F4",
      surface: "#FFFFFF",
      text: "#1E2226",
      muted: "#64748B",
      accent: "#4E7276",
      firstName: "#4E7276",
      headingFont: "Plus Jakarta Sans",
      bodyFont: "Plus Jakarta Sans",
      radius: "12px",
      shell: "topdown",
    },
    sidebarData: {
      name: "Alex",
      role: "Designer",
      bio: "",
      avatar: "",
      socials: [],
      showAvailability: false,
      availabilityText: "",
    },
    sections: [
      {
        id: "sec_hero_1",
        type: "hero",
        data: {},
      },
    ],
    freeElements: [],
    elementOverrides: { desktop: {}, mobile: {} },
    inlineTextMap: {},
    groups: [],
    motions: {
      ...createEmptyMotionSlice(),
      bindings: bindings.filter((b): b is NonNullable<typeof b> => b !== null),
    },
  };
}

describe("Checkpoint 5.4A — Procedural Prototypes (Glass Shattering & Paper Burning)", () => {
  it("exposes Glass Shatter & Paper Burn as implemented while keeping deferred procedural presets hidden", () => {
    const implemented = listMotionPresets({ targetType: "section", onlyImplemented: true });
    const ids = implemented.map((p) => p.id);
    expect(ids).toContain("section-glass-shatter");
    expect(ids).toContain("section-paper-burn");
    expect(implemented.every((p) => isMotionPresetImplemented(p))).toBe(true);
    // Deferred wave 2/3 procedural presets remain hidden
    expect(ids).not.toContain("section-curtain-wipe");
    expect(ids).not.toContain("section-ambient-particles");
  });

  it("serializes procedural math kernel, Glass Shatter, and Paper Burn as strictly self-contained vanilla JS", () => {
    const mathSrc = serializeProceduralMathKernelSource();
    const glassSrc = serializeGlassShatterSource();
    const paperSrc = serializePaperBurnSource();

    // Evaluate strictly in isolated Function scope (zero closure/module leakage)
    const evalMath = new Function(`"use strict"; return (${mathSrc});`)();
    const evalGlass = new Function("PM", `"use strict"; return (${glassSrc})(PM);`)(evalMath);
    const evalPaper = new Function("PM", `"use strict"; return (${paperSrc})(PM);`)(evalMath);

    expect(typeof evalMath.createPrng).toBe("function");
    expect(typeof evalMath.createNoise2D).toBe("function");
    expect(typeof evalGlass.createInstance).toBe("function");
    expect(typeof evalPaper.createInstance).toBe("function");

    // Verify deterministic seeded parity between native and serialized math kernels
    const rngNative = PROCEDURAL_MATH_KERNEL.createPrng(1337);
    const rngEval = evalMath.createPrng(1337);
    for (let i = 0; i < 8; i += 1) {
      expect(rngEval()).toBe(rngNative());
    }
    const noiseNative = PROCEDURAL_MATH_KERNEL.createNoise2D(42);
    const noiseEval = evalMath.createNoise2D(42);
    expect(noiseEval.fbm2D(1.25, 2.5, 4)).toBeCloseTo(noiseNative.fbm2D(1.25, 2.5, 4), 10);
  });

  it("tree-shakes procedural runtime in Standalone HTML/ZIP export (0 bytes when unused, per-effect when used)", () => {
    // 1. Standard non-procedural motion emits 0 procedural code
    const fadeBinding = createMotionBindingFromPreset("section-editorial-reveal", "sec_hero_1");
    const fadeJs = buildMotionExportJs(makeSnapshot([fadeBinding]));
    expect(fadeJs).not.toContain("PF_FACTORIES");
    expect(fadeJs).not.toContain("proc.glass-shatter");
    expect(fadeJs).not.toContain("proc.paper-burn");

    // 2. Glass Shatter ONLY emits proc.glass-shatter (not proc.paper-burn)
    const glassBinding = createMotionBindingFromPreset("section-glass-shatter", "sec_hero_1");
    const glassJs = buildMotionExportJs(makeSnapshot([glassBinding]));
    expect(glassJs).toContain("PF_FACTORIES");
    expect(glassJs).toContain('"proc.glass-shatter"');
    expect(glassJs).not.toContain('"proc.paper-burn"');

    // 3. Paper Burn ONLY emits proc.paper-burn (not proc.glass-shatter)
    const paperBinding = createMotionBindingFromPreset("section-paper-burn", "sec_hero_1");
    const paperJs = buildMotionExportJs(makeSnapshot([paperBinding]));
    expect(paperJs).toContain("PF_FACTORIES");
    expect(paperJs).toContain('"proc.paper-burn"');
    expect(paperJs).not.toContain('"proc.glass-shatter"');

    // 4. Export JS parses cleanly with zero syntax errors
    expect(() => new Function(glassJs)).not.toThrow();
    expect(() => new Function(paperJs)).not.toThrow();
  });

  it("respects reduced-motion disable/instant and fails open cleanly when Canvas 2D is unavailable", () => {
    const host = new ProceduralOverlayManager();
    const secEl = document.createElement("div");
    document.body.appendChild(secEl);

    const glass = createMotionBindingFromPreset("section-glass-shatter", "sec_hero_1")!;
    // Reduced motion with disable skips mounting completely
    const mountedDisabled = host.mountBinding(
      { ...glass, reducedMotion: "disable" },
      secEl,
      { device: "desktop", reducedMotion: true, initialProgress: 0 }
    );
    expect(mountedDisabled).toBe(false);
    expect(secEl.querySelector("canvas")).toBeNull();

    // In jsdom without canvas 2d implementation, mountBinding fails open cleanly without throwing or leaving canvases behind
    const mountedFallback = host.mountBinding(glass, secEl, {
      device: "desktop",
      reducedMotion: false,
      initialProgress: 0.4,
    });
    expect(mountedFallback).toBe(false);
    expect(secEl.querySelector("canvas")).toBeNull();

    host.destroy();
    secEl.remove();
  });

  it("defends against prototype-key lookup, malicious effectParams XSS, and tree-shakes Offline ZIP runtime.js", async () => {
    expect(getProceduralPrimitiveFactory("toString")).toBeNull();
    expect(getProceduralPrimitiveFactory("__proto__")).toBeNull();

    // Malicious script-escape strings in effectParams must be dropped or safely escaped
    const malicious = createMotionBindingFromPreset("section-paper-burn", "sec_hero_1")!;
    const { slice } = sanitizeMotionDocumentSlice({
      version: 1,
      bindings: [
        {
          ...malicious,
          effectParams: {
            ...(malicious.effectParams ?? {}),
            edgeColor: "</script><script>alert(1)</script>",
          },
        },
        {
          ...malicious,
          id: "mot_proto_test",
          effectParams: {
            constructor: "bad",
          },
        },
      ],
    });
    expect(slice.bindings).toHaveLength(0);

    const safeJs = buildMotionExportJs(
      makeSnapshot([
        {
          ...malicious,
          effectParams: {
            ...(malicious.effectParams ?? {}),
            edgeColor: "#FF6A1A",
            burnDirection: "radial-out",
          },
        },
      ])
    );
    expect(safeJs).not.toContain("</script");
    expect(() => new Function(safeJs)).not.toThrow();

    // Offline ZIP export parity & tree-shaking
    const zipResult = await buildOfflineZipBundle(
      makeSnapshot([createMotionBindingFromPreset("section-glass-shatter", "sec_hero_1")]),
      { packageOfflineFonts: false }
    );
    const files = unzipSync(zipResult.zipBytes);
    const runtimeJs = strFromU8(files["runtime.js"]);
    expect(runtimeJs).toContain('"proc.glass-shatter"');
    expect(runtimeJs).not.toContain('"proc.paper-burn"');
    expect(() => new Function(runtimeJs)).not.toThrow();
  });
});
