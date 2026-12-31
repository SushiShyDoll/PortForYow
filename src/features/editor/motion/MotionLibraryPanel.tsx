import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import { resolveCssEasing } from "@/domain/motion/schema";
import type {
  MotionDesignCollection,
  MotionPresetDefinition,
  SectionMotionCategory,
} from "@/domain/motion/types";
import {
  createMotionBindingFromPreset,
  getMotionPresetById,
  listMotionPresets,
  MOTION_COLLECTIONS,
  SECTION_MOTION_CATEGORIES,
} from "@/engines/motion/registry/presets";
import { MOTION_CORE_KERNEL } from "@/engines/motion/runtime/sharedMotionKernel";
import { getSectionDisplayName } from "@/features/editor/sectionManager";
import { useEditorStore, type MotionLibraryTargetFilter } from "@/stores/editorStore";
import "./motion-library.css";

const TARGET_TABS: Array<{ id: MotionLibraryTargetFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "component", label: "Component" },
  { id: "section", label: "Section" },
  { id: "asset", label: "Asset" },
];

const SHORT_COLLECTION_LABELS: Record<MotionDesignCollection, string> = {
  "anime-manga": "Anime & Manga",
  "elegant-luxury": "Elegant & Luxury",
  "cinematic-vfx": "Cinematic & VFX",
  "experimental-editorial": "Editorial",
  "retro-y2k": "Retro & Y2K",
  "organic-artistic": "Organic",
};

function renderPresetStageActor(
  preset: MotionPresetDefinition,
  proceduralCanvasRefs?: React.MutableRefObject<Map<string, HTMLCanvasElement>>
) {
  if (preset.kind === "procedural" && preset.effectId) {
    return (
      <div
        className="pf-motion-stage-actor"
        data-thumb-anim={preset.id}
        style={{ width: "100%", height: "100%", position: "relative" }}
      >
        <div
          className="pf-motion-actor-section"
          style={{ position: "relative", overflow: "hidden", width: 88, height: 50 }}
        >
          <div className="pf-motion-actor-sec-left">
            <span className="pf-motion-actor-line" />
            <span className="pf-motion-actor-line is-sub" />
            <span className="pf-motion-actor-line is-sub" style={{ width: "42%" }} />
          </div>
          <div className="pf-motion-actor-sec-img" />
          <canvas
            ref={(node) => {
              if (!proceduralCanvasRefs) return;
              if (node) proceduralCanvasRefs.current.set(preset.id, node);
              else proceduralCanvasRefs.current.delete(preset.id);
            }}
            data-procedural-thumb-canvas={preset.id}
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              display: "block",
            }}
          />
        </div>
      </div>
    );
  }
  if (preset.targetType === "section") {
    return (
      <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
        <div className="pf-motion-actor-section" style={{ position: "relative", overflow: "hidden" }}>
          <div className="pf-motion-actor-sec-left">
            <span className="pf-motion-actor-line" />
            <span className="pf-motion-actor-line is-sub" />
            <span className="pf-motion-actor-line is-sub" style={{ width: "36%" }} />
          </div>
          <div className="pf-motion-actor-sec-img" />
          {preset.id === "section-editorial-reveal" && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                right: 5,
                bottom: 2,
                fontSize: "0.56rem",
                fontWeight: 700,
                color: "#4E7276",
                lineHeight: 1,
              }}
            >
              ↑
            </span>
          )}
          {preset.id === "section-silk-curtain" && <span className="pf-motion-mask-veil" />}
          {preset.id === "section-depth-settle" && (
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 3,
                borderRadius: 3,
                border: "1px dashed rgba(78, 114, 118, 0.52)",
                pointerEvents: "none",
              }}
            />
          )}
          {preset.id === "section-horizon-glide" && (
            <span
              className="pf-motion-streak"
              style={{ width: 26, left: 4, bottom: 4 }}
            />
          )}
        </div>
      </div>
    );
  }
  switch (preset.id) {
    case "fade-in":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-stage-cue">
            <span className="pf-motion-ghost-card" style={{ transform: "translate(-5px, -3px)", opacity: 0.45 }} />
            <div className="pf-motion-actor-card" style={{ width: 50, height: 26, position: "relative" }}>
              <span className="pf-motion-actor-line" />
              <span className="pf-motion-actor-line is-sub" />
            </div>
          </div>
        </div>
      );
    case "editorial-rise":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-stage-cue" style={{ flexDirection: "column", gap: 3 }}>
            <div className="pf-motion-actor-card" style={{ width: 56, height: 26 }}>
              <span className="pf-motion-actor-line" style={{ width: "84%" }} />
              <span className="pf-motion-actor-line is-sub" />
            </div>
            <span style={{ fontSize: "0.55rem", color: "#4E7276", fontWeight: 700, lineHeight: 1 }}>
              ↑
            </span>
          </div>
        </div>
      );
    case "slide-left":
    case "slide-right": {
      const isLeft = preset.id === "slide-left";
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-stage-cue" style={{ gap: 4 }}>
            {!isLeft && <span style={{ fontSize: "0.62rem", color: "#4E7276", fontWeight: 700 }}>→</span>}
            <div className="pf-motion-actor-card" style={{ width: 46, height: 26 }}>
              <span className="pf-motion-actor-line" />
              <span className="pf-motion-actor-line is-sub" />
            </div>
            {isLeft && <span style={{ fontSize: "0.62rem", color: "#4E7276", fontWeight: 700 }}>←</span>}
          </div>
        </div>
      );
    }
    case "silk-mask-reveal":
    case "kinetic-split-reveal":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-mask-frame">
            <span className="pf-motion-actor-line" />
            <span className="pf-motion-actor-line is-sub" />
            <span
              className={`pf-motion-mask-veil ${preset.id === "kinetic-split-reveal" ? "is-horiz" : ""}`}
            />
          </div>
        </div>
      );
    case "zoom-blur-reveal":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-lens-ring">
            <span style={{ width: 16, height: 10, borderRadius: 3, background: "#1E2226" }} />
          </div>
        </div>
      );
    case "impact-pop":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <span className="pf-motion-actor-pill">POP ✦</span>
        </div>
      );
    case "digital-glitch-cut":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-glitch-box">GLITCH</div>
        </div>
      );
    case "watercolor-fade":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-ink-halo">
            <span style={{ width: 22, height: 12, borderRadius: 999, background: "#4E7276", opacity: 0.72 }} />
          </div>
        </div>
      );
    case "gentle-float":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
            <div className="pf-motion-actor-accent" style={{ width: 28, height: 28, borderRadius: 8 }}>
              ✦
            </div>
            <span style={{ width: 20, height: 3, borderRadius: 999, background: "rgba(30,34,38,0.16)" }} />
          </div>
        </div>
      );
    case "breathe-sway":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div
            className="pf-motion-actor-accent"
            style={{ width: 30, height: 30, borderRadius: "50%" }}
          >
            ◎
          </div>
        </div>
      );
    case "magnetic-lift-hover":
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <span
            className="pf-motion-actor-pill"
            style={{ boxShadow: "0 5px 10px rgba(78, 114, 118, 0.35)" }}
          >
            LIFT ↑
          </span>
        </div>
      );
    default:
      return (
        <div className="pf-motion-stage-actor" data-thumb-anim={preset.id}>
          <div className="pf-motion-actor-card">
            <span className="pf-motion-actor-line" />
            <span className="pf-motion-actor-line is-sub" />
          </div>
        </div>
      );
  }
}

export default function MotionLibraryPanel() {
  const [query, setQuery] = useState("");
  const [collectionFilter, setCollectionFilter] = useState<MotionDesignCollection | "all">("all");
  const [sectionViewMode, setSectionViewMode] = useState<"grouped" | "all">("grouped");
  const [collapsedSecGroups, setCollapsedSecGroups] = useState<Record<SectionMotionCategory, boolean>>({
    reveal: false,
    transition: false,
    ambient: false,
  });
  const [recentOpen, setRecentOpen] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);
  const previewTimerRef = useRef<number | null>(null);
  const actorRefs = useRef<Map<string, HTMLElement>>(new Map());
  const proceduralCanvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const visibleCardsRef = useRef<Set<string>>(new Set());

  const targetFilter = useEditorStore((s) => s.motionLibraryTargetFilter);
  const setTargetFilter = useEditorStore((s) => s.setMotionLibraryTargetFilter);
  const selectedElementIds = useEditorStore((s) => s.selectedElementIds);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const sections = useEditorStore((s) => s.sections);
  const motions = useEditorStore((s) => s.motions);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const device = useEditorStore((s) => s.device);
  const recentMotionPresetIds = useEditorStore((s) => s.recentMotionPresetIds);
  const setDraggingMotionPreset = useEditorStore((s) => s.setDraggingMotionPreset);
  const applyMotionBindingToTarget = useEditorStore((s) => s.applyMotionBindingToTarget);
  const showToast = useEditorStore((s) => s.showToast);

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) {
        window.clearTimeout(previewTimerRef.current);
      }
      setDraggingMotionPreset(null);
    };
  }, [setDraggingMotionPreset]);

  // Single shared IntersectionObserver so off-screen thumbnail previews pause immediately
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          const pid = (en.target as HTMLElement).dataset.motionPresetId;
          if (!pid) continue;
          if (en.isIntersecting) {
            visibleCardsRef.current.add(pid);
          } else {
            visibleCardsRef.current.delete(pid);
            setActivePreviewId((cur) => (cur === pid ? null : cur));
          }
        }
      },
      { threshold: 0.1 }
    );
    cardRefs.current.forEach((node) => io.observe(node));
    return () => io.disconnect();
  }, [targetFilter, sectionViewMode, collapsedSecGroups, collectionFilter, query]);

  const getProceduralThumbParams = (preset: MotionPresetDefinition): Record<string, number | string | boolean> => {
    const defaults: Record<string, number | string | boolean> = {};
    if (preset.paramSchemas) {
      for (const ps of preset.paramSchemas) defaults[ps.key] = ps.defaultValue;
    }
    if (preset.effectId === "proc.glass-shatter") {
      return { ...defaults, shardCount: 16, opacity: 80, bevelGlow: 1.25 };
    }
    if (preset.effectId === "proc.paper-burn") {
      return { ...defaults, smokeOpacity: 0.16, charWidth: 0.75, irregularity: 0.72, emberIntensity: 1.15 };
    }
    if (preset.effectId === "proc.petal-dispersion") {
      return { ...defaults, petalCount: 8, opacity: 75 };
    }
    if (preset.effectId === "proc.golden-light-sweep") {
      return { ...defaults, intensity: 0.55 };
    }
    if (preset.effectId === "proc.scanline-sweep") {
      return { ...defaults, opacity: 26, beamIntensity: 0.7 };
    }
    return defaults;
  };

  // Actual shared MOTION_CORE_KERNEL playback for ONLY the single hovered/focused/previewed card (0 idle loops, 0 GIFs)
  useEffect(() => {
    if (!activePreviewId) return;
    const preset = getMotionPresetById(activePreviewId);
    const actor = actorRefs.current.get(activePreviewId);
    if (!preset || !actor) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Live procedural Canvas 2D thumbnail preview (lazy-loaded, 0 GIFs, 0 idle loops)
    if (preset.kind === "procedural" && preset.effectId) {
      const thumbCanvas = proceduralCanvasRefs.current.get(preset.id);
      if (!thumbCanvas) return;
      let rafId: number | null = null;
      let cancelled = false;
      const thumbParams = getProceduralThumbParams(preset);
      const durMs = prefersReduced ? 260 : Math.min(1300, preset.defaultTiming.durationMs);
      let holdTimer: number | null = null;
      const disposeRef: { current: (() => void) | null } = { current: null };
      void import("@/engines/motion/procedural/proceduralRuntime").then(
        ({ renderProceduralThumbnail }) => {
          if (cancelled) return;
          const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
          const stepProc = (now: number) => {
            if (cancelled) return;
            const raw = Math.min(1, Math.max(0, (now - startTime) / durMs));
            renderProceduralThumbnail(thumbCanvas, preset.effectId!, raw, 42, thumbParams);
            if (raw < 1) {
              rafId = window.requestAnimationFrame(stepProc);
            } else {
              // Restore signature mid-frame after brief beat so focused/selected cards stay visually consistent
              holdTimer = window.setTimeout(() => {
                if (!cancelled) {
                  renderProceduralThumbnail(thumbCanvas, preset.effectId!, 0.36, 42, thumbParams);
                }
              }, 220);
            }
          };
          stepProc(startTime);
          disposeRef.current = () => {
            if (thumbCanvas.isConnected) {
              renderProceduralThumbnail(thumbCanvas, preset.effectId!, 0.36, 42, thumbParams);
            }
          };
        }
      );
      return () => {
        cancelled = true;
        if (rafId !== null) window.cancelAnimationFrame(rafId);
        if (holdTimer !== null) window.clearTimeout(holdTimer);
        disposeRef.current?.();
      };
    }

    const saved = MOTION_CORE_KERNEL.captureInlineStyles(actor);
    const isLoop =
      preset.defaultTrigger.type === "loop" || preset.defaultTiming.iterations === "infinite";
    const durMs = prefersReduced
      ? 180
      : isLoop
        ? Math.min(1800, preset.defaultTiming.durationMs)
        : Math.min(1000, preset.defaultTiming.durationMs);
    const defaultEasingCss = resolveCssEasing(preset.defaultTiming.easing);
    const kernelTracks = prefersReduced
      ? [
          {
            property: "opacity" as const,
            keyframes: [
              [0, 20, ""],
              [1, 100, ""],
            ] as Array<[number, number | string, string]>,
          },
        ]
      : preset.defaultTracks.map((t) => ({
          property: t.property,
          keyframes: t.keyframes.map(
            (kf) =>
              [kf.offset, kf.value, kf.easing ? resolveCssEasing(kf.easing) : ""] as [
                number,
                number | string,
                string,
              ]
          ),
        }));

    const startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    let rafId: number | null = null;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      const { progress, finished } = MOTION_CORE_KERNEL.resolveProgress(
        now - startTime,
        durMs,
        0,
        isLoop && !prefersReduced ? "infinite" : 1,
        preset.defaultTiming.direction
      );
      const composed = MOTION_CORE_KERNEL.composeRuns([
        {
          bindingId: preset.id,
          triggerType: preset.defaultTrigger.type,
          priority: 0,
          orderIndex: 0,
          progress,
          defaultEasingCss,
          intensityScale: 0.45,
          transformOrigin: preset.defaultTiming.transformOrigin,
          tracks: kernelTracks,
        },
      ]);
      MOTION_CORE_KERNEL.applyComposedStyles(actor, composed, saved);
      if (!finished) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    step(startTime);

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      MOTION_CORE_KERNEL.restoreInlineStyles(actor, saved);
    };
  }, [activePreviewId, previewNonce]);

  const selectedSection = useMemo(
    () => sections.find((sec) => sec.id === selectedSectionId) ?? null,
    [sections, selectedSectionId]
  );

  const activeTargetKind: "component" | "section" | null =
    selectedElementIds.length > 0 ? "component" : selectedSection ? "section" : null;

  const activeTargetIds = useMemo(() => {
    if (selectedElementIds.length > 0) return selectedElementIds;
    if (selectedSection) return [selectedSection.id];
    return [];
  }, [selectedElementIds, selectedSection]);

  const mergedForSelection = useMemo(() => {
    if (activeTargetIds.length === 0) return [];
    const merged = mergeLegacyAnimationsWithMotionSlice(motions, elementOverrides, device);
    const idSet = new Set(activeTargetIds);
    return merged.filter((b) => idSet.has(b.targetId));
  }, [activeTargetIds, motions, elementOverrides, device]);

  const appliedPresetIds = useMemo(
    () => new Set(mergedForSelection.map((b) => b.presetId).filter(Boolean) as string[]),
    [mergedForSelection]
  );

  const filteredPresets = useMemo(() => {
    if (targetFilter === "asset") return [];
    return listMotionPresets({
      targetType: targetFilter === "all" ? "all" : targetFilter,
      sectionCategory: "all",
      collection: collectionFilter,
      query,
      onlyImplemented: true,
    });
  }, [targetFilter, collectionFilter, query]);

  // Paint a single static hero mid-frame (progress=0.34) for procedural cards on initial view (0 idle loops, lazy chunk)
  useEffect(() => {
    const procPresets = filteredPresets.filter((p) => p.kind === "procedural" && p.effectId);
    if (procPresets.length === 0) return;
    let cancelled = false;
    void import("@/engines/motion/procedural/proceduralRuntime").then(
      ({ renderProceduralThumbnail }) => {
        if (cancelled) return;
        for (const p of procPresets) {
          const canvas = proceduralCanvasRefs.current.get(p.id);
          if (!canvas || !p.effectId) continue;
          renderProceduralThumbnail(canvas, p.effectId, 0.36, 42, getProceduralThumbParams(p));
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [filteredPresets, sectionViewMode, collapsedSecGroups]);

  const sectionPresetsByCategory = useMemo(() => {
    const map: Record<SectionMotionCategory, MotionPresetDefinition[]> = {
      reveal: [],
      transition: [],
      ambient: [],
    };
    if (targetFilter !== "section") return map;
    for (const preset of filteredPresets) {
      const cat = preset.sectionCategory ?? "reveal";
      map[cat].push(preset);
    }
    return map;
  }, [targetFilter, filteredPresets]);

  const recentPresets = useMemo(() => {
    if (query.trim() || targetFilter === "asset") return [];
    return recentMotionPresetIds
      .map((id) => getMotionPresetById(id))
      .filter((p): p is MotionPresetDefinition => {
        if (!p || p.implemented === false) return false;
        if (targetFilter !== "all" && p.targetType !== targetFilter) return false;
        return true;
      });
  }, [recentMotionPresetIds, query, targetFilter]);

  const triggerExplicitPreview = (presetId: string) => {
    if (previewTimerRef.current) {
      window.clearTimeout(previewTimerRef.current);
    }
    setActivePreviewId(presetId);
    setPreviewNonce((n) => n + 1);
    previewTimerRef.current = window.setTimeout(() => {
      setActivePreviewId((cur) => (cur === presetId ? null : cur));
    }, 1800);
  };

  const handleApplyPreset = (preset: MotionPresetDefinition) => {
    if (preset.targetType === "section") {
      if (!selectedSection) {
        showToast({
          pose: "encouraging",
          tone: "info",
          title: "Select a section first",
          message: `Drag "${preset.name}" onto any section on the canvas, or select a section to apply.`,
        });
        return;
      }
      const candidate = createMotionBindingFromPreset(preset.id, selectedSection.id, {
        targetType: "section",
      });
      if (!candidate) return;
      const res = applyMotionBindingToTarget({
        targetId: selectedSection.id,
        targetType: "section",
        candidate,
        targetLabel: getSectionDisplayName(selectedSection),
        resolution: "smart",
        selectTarget: true,
        preview: true,
      });
      if (res === "locked") {
        showToast({
          pose: "confused",
          tone: "error",
          title: "Section is locked",
          message: "Unlock this section before adding or changing section motion.",
        });
      }
      return;
    }

    if (selectedElementIds.length === 0) {
      showToast({
        pose: "encouraging",
        tone: "info",
        title: "Select or drag onto a component",
        message: `Drag "${preset.name}" directly onto any component on the canvas, or select one first.`,
      });
      return;
    }

    const legacyMerged = mergeLegacyAnimationsWithMotionSlice(motions, elementOverrides, device);
    let lockedCount = 0;
    for (const elId of selectedElementIds) {
      const candidate = createMotionBindingFromPreset(preset.id, elId, {
        targetType: "component",
      });
      if (!candidate) continue;
      const existingLegacy =
        legacyMerged.find((b) => b.targetId === elId && b.id.startsWith("legacy_anim__")) ?? null;
      const res = applyMotionBindingToTarget({
        targetId: elId,
        targetType: "component",
        candidate,
        existingLegacyBinding: existingLegacy,
        targetLabel: elId,
        resolution: selectedElementIds.length === 1 ? "smart" : "stack",
        selectTarget: false,
        preview: true,
      });
      if (res === "locked") lockedCount += 1;
      if (res === "conflict") break;
    }
    if (lockedCount > 0 && lockedCount === selectedElementIds.length) {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Component is locked",
        message: "Unlock this component before applying a motion effect.",
      });
    }
  };

  const handleCardDragStart = (e: DragEvent<HTMLElement>, preset: MotionPresetDefinition) => {
    const payload = {
      dropType: "motion" as const,
      presetId: preset.id,
      targetType: preset.targetType,
      label: preset.name,
    };
    e.dataTransfer.setData("application/x-pf-motion", JSON.stringify(payload));
    e.dataTransfer.setData("text/plain", JSON.stringify(payload));
    e.dataTransfer.effectAllowed = "copy";
    setDraggingId(preset.id);
    setDraggingMotionPreset({
      presetId: preset.id,
      targetType: preset.targetType,
      label: preset.name,
    });
  };

  const handleCardDragEnd = () => {
    setDraggingId(null);
    setDraggingMotionPreset(null);
  };

  const showTargetMismatchBanner =
    (activeTargetKind === "section" && targetFilter === "component") ||
    (activeTargetKind === "component" && targetFilter === "section");

  const showTargetBadges = targetFilter === "all";

  const renderPresetCard = (preset: MotionPresetDefinition) => {
    const isApplied = appliedPresetIds.has(preset.id);
    const isIncompatible =
      activeTargetKind !== null && activeTargetKind !== preset.targetType;
    const isPreviewing = activePreviewId === preset.id;
    return (
      <div
        key={preset.id}
        ref={(node) => {
          if (node) cardRefs.current.set(preset.id, node);
          else cardRefs.current.delete(preset.id);
        }}
        role="button"
        tabIndex={0}
        data-motion-preset-id={preset.id}
        data-motion-target-type={preset.targetType}
        data-motion-previewing={isPreviewing ? "true" : "false"}
        draggable
        aria-label={`${preset.name} (${preset.targetType} motion)`}
        title={
          isIncompatible
            ? `${preset.name} targets a ${preset.targetType}. Drag onto a ${preset.targetType} on the canvas.`
            : `${preset.name} — Drag onto canvas or click to apply`
        }
        className={[
          "pf-motion-card",
          isApplied ? "is-applied" : "",
          isIncompatible ? "is-incompatible" : "",
          draggingId === preset.id ? "is-dragging" : "",
          isPreviewing ? "is-previewing" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onMouseEnter={() => {
          if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
          setActivePreviewId(preset.id);
          setPreviewNonce((n) => n + 1);
        }}
        onMouseLeave={() => {
          setActivePreviewId((cur) => (cur === preset.id ? null : cur));
        }}
        onFocus={() => {
          setActivePreviewId(preset.id);
          setPreviewNonce((n) => n + 1);
        }}
        onBlur={() => {
          setActivePreviewId((cur) => (cur === preset.id ? null : cur));
        }}
        onDragStart={(e) => {
          setActivePreviewId(null);
          handleCardDragStart(e, preset);
        }}
        onDragEnd={handleCardDragEnd}
        onClick={() => handleApplyPreset(preset)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleApplyPreset(preset);
          }
        }}
      >
        <button
          type="button"
          className="pf-motion-touch-preview"
          aria-label={`Preview ${preset.name}`}
          title={`Preview ${preset.name}`}
          onClick={(e) => {
            e.stopPropagation();
            triggerExplicitPreview(preset.id);
          }}
        >
          ▶
        </button>
        <div className="pf-motion-stage" aria-hidden="true">
          {showTargetBadges && (
            <span
              className={`pf-motion-target-badge ${
                preset.targetType === "section" ? "is-section" : "is-component"
              }`}
            >
              {preset.targetType === "section" ? "Sec" : "Comp"}
            </span>
          )}
          <div
            ref={(node) => {
              if (node) actorRefs.current.set(preset.id, node);
              else actorRefs.current.delete(preset.id);
            }}
            data-motion-stage-actor={preset.id}
            style={{ display: "grid", placeItems: "center" }}
          >
            {renderPresetStageActor(preset, proceduralCanvasRefs)}
          </div>
        </div>
        <div className="pf-motion-card-foot">
          <span className="pf-motion-card-title">{preset.name}</span>
        </div>
      </div>
    );
  };

  return (
    <section className="drawer-section active pf-motion-lib" id="panel-animate" aria-label="Motion Library">
      {/* Sticky Compact Filter Header: stays accessible while scrolling */}
      <div className="pf-motion-sticky-head" data-motion-sticky-controls="true">
        <div className="pf-motion-title-row">
          <h3 className="pf-motion-heading">Motion Library</h3>
          <button
            type="button"
            className="pf-motion-help-btn"
            aria-label="How to apply motions"
            title="Drag any card onto a component or section on the canvas, or select an item first and click to apply. Hover or focus a card to preview."
          >
            ?
          </button>
        </div>

        {/* Search */}
        <div className="pf-motion-search-wrap">
          <span className="pf-motion-search-icon" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="search"
            className="pf-motion-search-input"
            aria-label="Search motions"
            placeholder="Search effects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="pf-motion-search-clear"
              aria-label="Clear motion search"
              onClick={() => setQuery("")}
            >
              ✕
            </button>
          )}
        </div>

        {/* Independent Motion Target Filter */}
        <div className="pf-motion-target-tabs" role="tablist" aria-label="Motion target filter">
          {TARGET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={targetFilter === tab.id}
              className={`pf-motion-target-tab ${targetFilter === tab.id ? "is-active" : ""}`}
              onClick={() => setTargetFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Compact Design Collection Dropdown + Section Grouping Toggle */}
        <div className="pf-motion-filter-row">
          <select
            className="pf-motion-style-select"
            aria-label="Design collection filter"
            value={collectionFilter}
            onChange={(e) => setCollectionFilter(e.target.value as MotionDesignCollection | "all")}
          >
            <option value="all">All Styles</option>
            {MOTION_COLLECTIONS.map((col) => (
              <option key={col.id} value={col.id}>
                {SHORT_COLLECTION_LABELS[col.id] || col.name}
              </option>
            ))}
          </select>
          {targetFilter === "section" && (
            <button
              type="button"
              className={`pf-motion-view-toggle ${sectionViewMode === "all" ? "is-active" : ""}`}
              aria-pressed={sectionViewMode === "all"}
              title={
                sectionViewMode === "grouped"
                  ? "Show all section effects together"
                  : "Group by Reveals, Transitions & Ambient"
              }
              onClick={() => setSectionViewMode((m) => (m === "grouped" ? "all" : "grouped"))}
            >
              {sectionViewMode === "grouped" ? "All" : "Grouped"}
            </button>
          )}
        </div>
      </div>

      {/* Contextual mismatch helper ONLY when selected target doesn't match active filter */}
      {showTargetMismatchBanner && (
        <div className="pf-motion-mismatch-bar" data-motion-mismatch-banner="true">
          <span>
            {activeTargetKind === "section" ? "Section selected" : "Component selected"}
          </span>
          <button
            type="button"
            className="pf-motion-mismatch-cta"
            onClick={() =>
              setTargetFilter(activeTargetKind === "section" ? "section" : "component")
            }
          >
            {activeTargetKind === "section" ? "Section Effects →" : "Component Effects →"}
          </button>
        </div>
      )}

      {/* Collapsible Recently Used */}
      {recentPresets.length > 0 && (
        <div className="pf-motion-collapsible">
          <button
            type="button"
            className="pf-motion-collapse-btn"
            aria-expanded={recentOpen}
            onClick={() => setRecentOpen((v) => !v)}
          >
            <span>Recently Used ({recentPresets.length})</span>
            <span aria-hidden="true">{recentOpen ? "▾" : "▸"}</span>
          </button>
          {recentOpen && (
            <div className="pf-motion-recent-row">
              {recentPresets.map((preset) => (
                <button
                  key={`recent_${preset.id}`}
                  type="button"
                  className="pf-motion-recent-pill"
                  draggable
                  onDragStart={(e) => handleCardDragStart(e, preset)}
                  onDragEnd={handleCardDragEnd}
                  onClick={() => handleApplyPreset(preset)}
                >
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results Grid or Collapsible Section Categories or Honest Empty State */}
      {targetFilter === "asset" ? (
        <div className="pf-motion-empty" data-motion-assets-placeholder="true">
          <strong>Motion Assets — Scheduled for Checkpoint 5.5</strong>
          Curated transparent WebM loops, animated stickers, and custom motion uploads will appear
          here once the Motion Asset pipeline is implemented.
        </div>
      ) : targetFilter === "section" && sectionViewMode === "grouped" ? (
        <div className="pf-motion-sec-groups" data-section-category-groups="true">
          {SECTION_MOTION_CATEGORIES.map((cat) => {
            const items = sectionPresetsByCategory[cat.id];
            const isCollapsed = collapsedSecGroups[cat.id];
            return (
              <div key={cat.id} className="pf-motion-collapsible" data-section-group={cat.id}>
                <button
                  type="button"
                  className="pf-motion-collapse-btn"
                  aria-expanded={!isCollapsed}
                  title={cat.description}
                  onClick={() =>
                    setCollapsedSecGroups((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                  }
                >
                  <span>
                    {cat.name}{" "}
                    <small style={{ fontWeight: 600, opacity: 0.72 }}>({items.length})</small>
                  </span>
                  <span aria-hidden="true">{isCollapsed ? "▸" : "▾"}</span>
                </button>
                {!isCollapsed &&
                  (items.length > 0 ? (
                    <div className="pf-motion-grid" data-motion-grid="true">
                      {items.map((preset) => renderPresetCard(preset))}
                    </div>
                  ) : (
                    <div
                      className="pf-motion-empty is-compact"
                      data-section-category-placeholder={cat.id}
                    >
                      <strong>
                        {cat.id === "transition"
                          ? "Inter-Section Transitions — Checkpoint 5.4"
                          : cat.id === "ambient"
                            ? "Ambient Section Motion — Checkpoint 5.4"
                            : "No matching section reveals"}
                      </strong>
                      {cat.id === "transition"
                        ? "Scroll-driven transitions between adjacent sections unlock with the procedural transition engine."
                        : cat.id === "ambient"
                          ? "Continuous decorative section effects unlock with pause and reduced-motion safeguards."
                          : "Try clearing your search or style filter."}
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      ) : filteredPresets.length === 0 ? (
        <div className="pf-motion-empty">
          <strong>No matching motions</strong>
          Try clearing your search or switching target and style filters.
        </div>
      ) : (
        <>
          <div className="pf-motion-section-head">
            <span>{targetFilter === "section" ? "All Section Effects" : "Effects"}</span>
            <span>{filteredPresets.length}</span>
          </div>
          <div className="pf-motion-grid" data-motion-grid="true">
            {filteredPresets.map((preset) => renderPresetCard(preset))}
          </div>
        </>
      )}
    </section>
  );
}
