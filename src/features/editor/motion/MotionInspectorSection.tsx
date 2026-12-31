import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  IconCopy,
  IconDuplicate,
  IconMoveDown,
  IconMoveUp,
  IconReset,
  IconTrash,
} from "@/components/common/EditorActionIcons";
import { ScrubbableNumberInput } from "@/components/common/ScrubbableNumberInput";
import {
  classifyMotionPurpose,
  findConflictsAmongBindings,
  formatConflictProperties,
  MOTION_PURPOSE_LABELS,
} from "@/domain/motion/conflicts";
import { mergeLegacyAnimationsWithMotionSlice } from "@/domain/motion/legacyBridge";
import {
  MAX_DELAY_MS,
  MAX_DURATION_MS,
  MAX_FINITE_ITERATIONS,
  MIN_DURATION_MS,
  type MotionBinding,
  type MotionTriggerType,
} from "@/domain/motion/types";
import {
  createMotionBindingFromPreset,
  getMotionPresetById,
} from "@/engines/motion/registry/presets";
import { readSectionMotionStagger } from "@/features/editor/sectionManager";
import { useEditorStore } from "@/stores/editorStore";
import "./motion-library.css";

const AdvancedKeyframeTimeline = lazy(
  () => import("@/features/editor/motion/AdvancedKeyframeTimeline")
);
const ProceduralParamsPanel = lazy(
  () => import("@/features/editor/motion/ProceduralParamsPanel")
);

const EASING_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "silk-out", label: "Silk Out" },
  { value: "ease-out", label: "Ease Out" },
  { value: "ease-in-out", label: "Ease In Out" },
  { value: "ease-in", label: "Ease In" },
  { value: "snappy", label: "Snappy" },
  { value: "spring-soft", label: "Spring Soft" },
  { value: "linear", label: "Linear" },
  { value: "step-retro", label: "Step Retro" },
];

const DIRECTION_OPTIONS: Array<{
  value: MotionBinding["timing"]["direction"];
  label: string;
}> = [
  { value: "normal", label: "Normal" },
  { value: "reverse", label: "Reverse" },
  { value: "alternate", label: "Alternate" },
  { value: "alternate-reverse", label: "Alt Reverse" },
];

const COMPONENT_TRIGGER_OPTIONS: Array<{ value: MotionTriggerType; label: string }> = [
  { value: "onEnterViewport", label: "On Scroll Reveal" },
  { value: "onLoad", label: "On Page Load" },
  { value: "onHover", label: "On Hover" },
  { value: "onClick", label: "On Click" },
  { value: "onFocus", label: "On Focus" },
  { value: "loop", label: "Continuous Loop" },
];

const SECTION_TRIGGER_OPTIONS: Array<{ value: MotionTriggerType; label: string }> = [
  { value: "onEnterViewport", label: "On Scroll Reveal" },
  { value: "scrollProgress", label: "Scroll Transition" },
  { value: "onLoad", label: "On Page Load" },
  { value: "loop", label: "Continuous Loop" },
];

const TRIGGER_SHORT_LABEL: Record<string, string> = {
  onEnterViewport: "Reveal",
  onLeaveViewport: "Exit",
  onLoad: "Load",
  onHover: "Hover",
  onClick: "Click",
  onFocus: "Focus",
  loop: "Loop",
  scrollProgress: "Scroll",
  afterMotion: "Chained",
  manual: "Manual",
};

export interface MotionInspectorSectionProps {
  targetId: string;
  targetType: "component" | "section";
  locked?: boolean;
}

export default function MotionInspectorSection({
  targetId,
  targetType,
  locked = false,
}: MotionInspectorSectionProps) {
  const motions = useEditorStore((s) => s.motions);
  const sections = useEditorStore((s) => s.sections);
  const elementOverrides = useEditorStore((s) => s.elementOverrides);
  const device = useEditorStore((s) => s.device);
  const pendingMotionConflict = useEditorStore((s) => s.pendingMotionConflict);
  const selectedMotionBindingId = useEditorStore((s) => s.selectedMotionBindingId);
  const pickingMotionOriginBindingId = useEditorStore((s) => s.pickingMotionOriginBindingId);
  const copiedMotions = useEditorStore((s) => s.copiedMotions);

  const updateMotionBinding = useEditorStore((s) => s.updateMotionBinding);
  const updateSectionData = useEditorStore((s) => s.updateSectionData);
  const materializeLegacyMotion = useEditorStore((s) => s.materializeLegacyMotion);
  const removeMotionBinding = useEditorStore((s) => s.removeMotionBinding);
  const reorderMotionBinding = useEditorStore((s) => s.reorderMotionBinding);
  const duplicateMotionBinding = useEditorStore((s) => s.duplicateMotionBinding);
  const copyMotionBinding = useEditorStore((s) => s.copyMotionBinding);
  const copyMotionsForTarget = useEditorStore((s) => s.copyMotionsForTarget);
  const pasteMotionsToTarget = useEditorStore((s) => s.pasteMotionsToTarget);
  const resolvePendingMotionConflict = useEditorStore((s) => s.resolvePendingMotionConflict);
  const setSelectedMotionBindingId = useEditorStore((s) => s.setSelectedMotionBindingId);
  const setPickingMotionOriginBindingId = useEditorStore((s) => s.setPickingMotionOriginBindingId);
  const requestMotionPreview = useEditorStore((s) => s.requestMotionPreview);
  const clearMotionScrub = useEditorStore((s) => s.clearMotionScrub);
  const setActiveDrawerPanel = useEditorStore((s) => s.setActiveDrawerPanel);
  const setMotionLibraryTargetFilter = useEditorStore((s) => s.setMotionLibraryTargetFilter);
  const showToast = useEditorStore((s) => s.showToast);

  const [inspectorMode, setInspectorMode] = useState<"basic" | "advanced">("basic");
  const [showConflictDetails, setShowConflictDetails] = useState(false);

  const sectionObj = useMemo(
    () => (targetType === "section" ? sections.find((sec) => sec.id === targetId) ?? null : null),
    [sections, targetId, targetType]
  );
  const sectionStagger = useMemo(
    () => (sectionObj ? readSectionMotionStagger(sectionObj) : null),
    [sectionObj]
  );

  const targetBindings = useMemo(() => {
    const merged = mergeLegacyAnimationsWithMotionSlice(motions, elementOverrides, device);
    return merged.filter((b) => b.targetId === targetId);
  }, [motions, elementOverrides, device, targetId]);

  const [selectedBindingId, setSelectedBindingId] = useState<string | null>(
    targetBindings[0]?.id ?? null
  );

  useEffect(() => {
    if (
      selectedMotionBindingId &&
      targetBindings.some((b) => b.id === selectedMotionBindingId)
    ) {
      setSelectedBindingId(selectedMotionBindingId);
    }
  }, [selectedMotionBindingId, targetBindings]);

  useEffect(() => {
    setShowConflictDetails(false);
  }, [pendingMotionConflict?.targetId, pendingMotionConflict?.candidate?.id]);

  useEffect(() => {
    if (targetBindings.length === 0) {
      setSelectedBindingId(null);
      return;
    }
    if (!selectedBindingId || !targetBindings.some((b) => b.id === selectedBindingId)) {
      setSelectedBindingId(targetBindings[targetBindings.length - 1].id);
    }
  }, [targetBindings, selectedBindingId]);

  const activeBinding = useMemo(
    () => targetBindings.find((b) => b.id === selectedBindingId) ?? targetBindings[0] ?? null,
    [targetBindings, selectedBindingId]
  );

  const conflictsById = useMemo(
    () => findConflictsAmongBindings(targetBindings),
    [targetBindings]
  );

  const hasPendingConflictForTarget = pendingMotionConflict?.targetId === targetId;

  const isLegacySynthesized = (binding: MotionBinding) =>
    binding.id.startsWith("legacy_anim__") &&
    !motions.bindings.some((b) => b.id === binding.id);

  const applyBindingPatch = (
    binding: MotionBinding,
    patch: Partial<MotionBinding>,
    record = true
  ) => {
    if (locked) return;
    if (isLegacySynthesized(binding)) {
      const materialized: MotionBinding = {
        ...binding,
        ...patch,
        id: `mot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        timing: patch.timing ? { ...binding.timing, ...patch.timing } : binding.timing,
        trigger: patch.trigger ? { ...patch.trigger } : binding.trigger,
      };
      if (materializeLegacyMotion(targetId, materialized, record)) {
        setSelectedBindingId(materialized.id);
      }
      return;
    }
    updateMotionBinding(binding.id, patch, record);
  };

  const handleOpenMotionLibrary = () => {
    setMotionLibraryTargetFilter(targetType);
    setActiveDrawerPanel("animate");
  };

  const handleTriggerChange = (nextType: MotionTriggerType) => {
    if (!activeBinding) return;
    const nextTrigger =
      nextType === "onEnterViewport"
        ? { type: "onEnterViewport" as const, threshold: 0.15, once: true }
        : nextType === "scrollProgress"
          ? { type: "scrollProgress" as const, scrollRange: [0.05, 0.72] as [number, number] }
          : nextType === "onHover"
            ? { type: "onHover" as const, touchFallback: "tap-toggle" as const }
            : { type: nextType };
    const nextTiming = {
      ...activeBinding.timing,
      iterations:
        nextType === "loop"
          ? ("infinite" as const)
          : activeBinding.timing.iterations === "infinite"
            ? 1
            : activeBinding.timing.iterations,
      direction:
        nextType === "loop" && activeBinding.timing.direction === "normal"
          ? ("alternate" as const)
          : activeBinding.timing.direction,
    };
    applyBindingPatch(activeBinding, { trigger: nextTrigger, timing: nextTiming }, true);
  };

  const handleToggleInfiniteLoop = (checked: boolean) => {
    if (!activeBinding) return;
    const nextTrigger = checked
      ? { type: "loop" as const }
      : activeBinding.trigger.type === "loop"
        ? { type: "onEnterViewport" as const, threshold: 0.15, once: true }
        : activeBinding.trigger;
    const nextTiming = {
      ...activeBinding.timing,
      iterations: checked ? ("infinite" as const) : 1,
      direction:
        !checked && (activeBinding.timing.direction === "alternate" || activeBinding.timing.direction === "alternate-reverse")
          ? ("normal" as const)
          : activeBinding.timing.direction,
    };
    applyBindingPatch(activeBinding, { trigger: nextTrigger, timing: nextTiming }, true);
  };

  const handleResetToPresetDefaults = () => {
    if (!activeBinding || !activeBinding.presetId || locked) return;
    const fresh = createMotionBindingFromPreset(activeBinding.presetId, targetId, {
      id: activeBinding.id,
      targetType,
    });
    if (!fresh) return;
    applyBindingPatch(
      activeBinding,
      {
        enabled: true,
        trigger: fresh.trigger,
        timing: fresh.timing,
        tracks: fresh.tracks,
        reducedMotion: fresh.reducedMotion,
        ...(fresh.effectParams ? { effectParams: fresh.effectParams } : {}),
        ...(fresh.effectSeed !== undefined ? { effectSeed: fresh.effectSeed } : {}),
      },
      true
    );
  };

  const handleRemoveActive = (binding: MotionBinding) => {
    if (locked) return;
    clearMotionScrub();
    if (pickingMotionOriginBindingId === binding.id) {
      setPickingMotionOriginBindingId(null);
    }
    removeMotionBinding(binding.id, targetId);
  };

  const handleProceduralParamChange = (
    key: string,
    value: number | string | boolean,
    record: boolean
  ) => {
    if (!activeBinding || locked) return;
    const nextParams = { ...(activeBinding.effectParams ?? {}), [key]: value };
    applyBindingPatch(activeBinding, { effectParams: nextParams }, record);
  };

  const handleProceduralMultiParamsChange = (
    patch: Record<string, number | string | boolean>,
    record: boolean
  ) => {
    if (!activeBinding || locked) return;
    const nextParams = { ...(activeBinding.effectParams ?? {}), ...patch };
    applyBindingPatch(activeBinding, { effectParams: nextParams }, record);
  };

  const handleProceduralSeedChange = (seed: number, record = true) => {
    if (!activeBinding || locked) return;
    applyBindingPatch(activeBinding, { effectSeed: seed }, record);
    if (record) {
      requestMotionPreview({
        targetId,
        targetType,
        bindingIds: [activeBinding.id],
      });
    }
  };

  const handleCopyAll = () => {
    if (copyMotionsForTarget(targetId, targetBindings)) {
      showToast({
        pose: "celebrating",
        tone: "info",
        title: "Motion copied",
        message: `Copied ${targetBindings.length} animation${targetBindings.length > 1 ? "s" : ""}. Select any component or section to paste.`,
        duration: 2200,
      });
    }
  };

  const handlePaste = () => {
    const existingLegacy =
      targetBindings.find((b) => isLegacySynthesized(b)) ?? null;
    const res = pasteMotionsToTarget({
      targetId,
      targetType,
      existingLegacyBinding: existingLegacy,
      targetLabel: targetId,
    });
    if (res === "locked") {
      showToast({
        pose: "confused",
        tone: "error",
        title: "Target is locked",
        message: "Unlock this target before pasting motions.",
      });
    }
  };

  const triggerOptions =
    targetType === "section" ? SECTION_TRIGGER_OPTIONS : COMPONENT_TRIGGER_OPTIONS;

  const isLooping =
    activeBinding !== null &&
    (activeBinding.trigger.type === "loop" || activeBinding.timing.iterations === "infinite");

  const activePresetDef = activeBinding?.presetId
    ? getMotionPresetById(activeBinding.presetId)
    : undefined;

  return (
    <div
      id="motionInspectorSection"
      data-motion-inspector="true"
      data-motion-target-type={targetType}
      style={{ paddingBottom: 24 }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 4,
          marginBottom: 8,
          flexWrap: "wrap",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <label className="control-label" style={{ margin: 0 }}>
            Motion
          </label>
          {targetBindings.length > 0 && (
            <span
              style={{
                fontSize: "0.62rem",
                fontWeight: 700,
                padding: "1px 6px",
                borderRadius: 999,
                background: "rgba(78, 114, 118, 0.14)",
                color: "#2F4F52",
              }}
            >
              {targetBindings.length}
            </span>
          )}
        </span>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          {targetBindings.length > 0 && (
            <button
              type="button"
              className="btn-tiny"
              title="Copy all motions on this target"
              aria-label="Copy motions"
              onClick={handleCopyAll}
            >
              Copy
            </button>
          )}
          {copiedMotions && copiedMotions.length > 0 && (
            <button
              type="button"
              className="btn-tiny"
              title={`Paste ${copiedMotions.length} copied motion(s)`}
              aria-label="Paste motions"
              disabled={locked}
              onClick={handlePaste}
            >
              Paste ({copiedMotions.length})
            </button>
          )}
          <button
            type="button"
            className="btn-tiny"
            disabled={locked}
            onClick={handleOpenMotionLibrary}
          >
            + Add
          </button>
        </div>
      </div>

      {/* Plain-Language Contextual Overlap Prompt (replaces developer-oriented Stack/Replace jargon) */}
      {hasPendingConflictForTarget && pendingMotionConflict && (
        <div
          className="pf-motion-conflict-card"
          role="alert"
          data-motion-conflict-banner="true"
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
            <strong>Animation Overlap</strong>
            {(inspectorMode === "advanced" || pendingMotionConflict.conflictingProperties.length > 0) && (
              <button
                type="button"
                className="btn-tiny"
                style={{ fontSize: "0.62rem", padding: "1px 5px" }}
                onClick={() => setShowConflictDetails((v) => !v)}
              >
                {showConflictDetails || inspectorMode === "advanced" ? "Hide Details" : "Details"}
              </button>
            )}
          </div>
          <div style={{ marginTop: 3 }}>
            <strong>{pendingMotionConflict.candidate.label || "New animation"}</strong> overlaps with{" "}
            <strong>{pendingMotionConflict.conflictingNames.join(", ")}</strong>. How would you like to apply it?
          </div>
          {(showConflictDetails || inspectorMode === "advanced") && (
            <div style={{ marginTop: 4, fontSize: "0.65rem", color: "#64748b" }}>
              Shared properties:{" "}
              <em>{formatConflictProperties(pendingMotionConflict.conflictingProperties)}</em>
            </div>
          )}
          <div className="pf-motion-conflict-actions">
            <button
              type="button"
              className="seg-btn active"
              style={{ padding: "5px 8px", fontSize: "0.68rem" }}
              onClick={() => resolvePendingMotionConflict("replace")}
            >
              Replace current
            </button>
            {pendingMotionConflict.canPlayAfter && (
              <button
                type="button"
                className="seg-btn"
                style={{ padding: "5px 8px", fontSize: "0.68rem" }}
                onClick={() => resolvePendingMotionConflict("after")}
              >
                Play after
              </button>
            )}
            <button
              type="button"
              className="seg-btn"
              style={{ padding: "5px 8px", fontSize: "0.68rem" }}
              onClick={() => resolvePendingMotionConflict("stack")}
            >
              Play together
            </button>
            <button
              type="button"
              className="seg-btn"
              style={{ padding: "5px 8px", fontSize: "0.68rem" }}
              onClick={() => resolvePendingMotionConflict("cancel")}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {targetBindings.length === 0 ? (
        <div
          style={{
            padding: "10px 10px",
            borderRadius: 8,
            border: "1px dashed var(--ui-border, #cbd5e1)",
            background: "var(--ui-panel-alt, #f8fafc)",
            fontSize: "0.72rem",
            color: "#64748b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span>No {targetType} motions applied.</span>
          <button
            type="button"
            className="btn-tiny"
            disabled={locked}
            onClick={handleOpenMotionLibrary}
          >
            Browse
          </button>
        </div>
      ) : (
        <>
          {/* Active Motion List (Select, Enable/Disable, Reorder, Duplicate, Copy, Remove) */}
          <div className="pf-motion-insp-list" data-motion-active-list="true">
            {targetBindings.map((b, bIdx) => {
              const isSelected = b.id === activeBinding?.id;
              const overlapProps = conflictsById[b.id];
              const legacyTag = isLegacySynthesized(b);
              const nameLbl = b.label || b.presetId || "Custom Motion";
              return (
                <div
                  key={b.id}
                  role="button"
                  tabIndex={0}
                  data-motion-binding-row={b.id}
                  className={[
                    "pf-motion-insp-row",
                    isSelected ? "is-active" : "",
                    !b.enabled ? "is-disabled" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => {
                    clearMotionScrub();
                    setSelectedBindingId(b.id);
                    setSelectedMotionBindingId(b.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      clearMotionScrub();
                      setSelectedBindingId(b.id);
                      setSelectedMotionBindingId(b.id);
                    }
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      width: "100%",
                      minWidth: 0,
                    }}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Enable ${nameLbl}`}
                      checked={b.enabled}
                      disabled={locked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => applyBindingPatch(b, { enabled: e.target.checked }, true)}
                    />
                    <span
                      style={{
                        flex: 1,
                        minWidth: 0,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        color: "#1E2226",
                      }}
                      title={nameLbl}
                    >
                      {nameLbl}
                    </span>
                    {legacyTag && (
                      <span
                        style={{
                          fontSize: "0.56rem",
                          fontWeight: 700,
                          padding: "1px 4px",
                          borderRadius: 4,
                          background: "rgba(30,34,38,0.08)",
                          color: "#475569",
                          flexShrink: 0,
                        }}
                      >
                        Migrated
                      </span>
                    )}
                    <button
                      type="button"
                      className="pf-motion-icon-btn is-danger"
                      aria-label={`Remove ${nameLbl}`}
                      title="Remove motion"
                      disabled={locked}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveActive(b);
                      }}
                    >
                      <IconTrash size={12} />
                    </button>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                      width: "100%",
                      paddingLeft: 20,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: "0.62rem",
                        color: "#64748b",
                        minWidth: 0,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      <span>{MOTION_PURPOSE_LABELS[classifyMotionPurpose(b)]}</span>
                      <span>·</span>
                      <span>{TRIGGER_SHORT_LABEL[b.trigger.type] || b.trigger.type}</span>
                      <span>·</span>
                      <span>{b.timing.durationMs}ms</span>
                      {overlapProps && overlapProps.length > 0 && inspectorMode === "advanced" && (
                        <span
                          title={`Overlaps on ${formatConflictProperties(overlapProps)}. Priority order: Hover/Click > Entrance > Loop.`}
                          style={{
                            color: "#B45309",
                            fontWeight: 700,
                          }}
                        >
                          · Overlaps
                        </span>
                      )}
                    </div>
                    <div className="pf-motion-row-actions">
                      {targetBindings.length > 1 && !legacyTag && (
                        <>
                          <button
                            type="button"
                            className="pf-motion-icon-btn"
                            title="Move motion up"
                            aria-label={`Move ${nameLbl} up`}
                            disabled={locked || bIdx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              reorderMotionBinding(targetId, b.id, -1);
                            }}
                          >
                            <IconMoveUp size={12} />
                          </button>
                          <button
                            type="button"
                            className="pf-motion-icon-btn"
                            title="Move motion down"
                            aria-label={`Move ${nameLbl} down`}
                            disabled={locked || bIdx === targetBindings.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              reorderMotionBinding(targetId, b.id, 1);
                            }}
                          >
                            <IconMoveDown size={12} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="pf-motion-icon-btn"
                        title="Duplicate motion"
                        aria-label={`Duplicate ${nameLbl}`}
                        disabled={locked}
                        onClick={(e) => {
                          e.stopPropagation();
                          const dup = duplicateMotionBinding(b.id, legacyTag ? b : null);
                          if (dup) {
                            setSelectedBindingId(dup.id);
                            setSelectedMotionBindingId(dup.id);
                          }
                        }}
                      >
                        <IconDuplicate size={12} />
                      </button>
                      <button
                        type="button"
                        className="pf-motion-icon-btn"
                        title="Copy motion"
                        aria-label={`Copy ${nameLbl}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (copyMotionBinding(b.id, legacyTag ? b : null)) {
                            showToast({
                              pose: "celebrating",
                              tone: "info",
                              title: "Motion copied",
                              message: `Copied "${nameLbl}". Paste onto any component or section.`,
                              duration: 2000,
                              editorOnly: true,
                            });
                          }
                        }}
                      >
                        <IconCopy size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Contextual Controls for Selected Binding (Progressive Disclosure: Basic | Advanced) */}
          {activeBinding && (
            <div
              style={{
                padding: 10,
                borderRadius: 9,
                border: "1px solid var(--ui-border, #e2e8f0)",
                background: "var(--ui-panel-alt, #f8fafc)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
              data-motion-editor-panel={activeBinding.id}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <strong style={{ fontSize: "0.75rem", color: "#1E2226" }}>
                  {activeBinding.label || activeBinding.presetId || "Motion"}
                </strong>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    className="btn-tiny"
                    aria-label="Preview selected motion"
                    disabled={!activeBinding.enabled}
                    onClick={() =>
                      requestMotionPreview({
                        targetId,
                        targetType,
                        bindingIds: [activeBinding.id],
                      })
                    }
                  >
                    ▶ Preview
                  </button>
                  {targetBindings.filter((b) => b.enabled).length > 1 && (
                    <button
                      type="button"
                      className="btn-tiny"
                      aria-label="Preview coordinated motions"
                      onClick={() =>
                        requestMotionPreview({
                          targetId,
                          targetType,
                        })
                      }
                    >
                      ▶ All
                    </button>
                  )}
                </div>
              </div>

              {/* Basic vs Advanced Mode Segmented Switch */}
              <div
                className="pf-motion-mode-tabs"
                role="tablist"
                aria-label="Motion customization mode"
                style={{ marginBottom: 0 }}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorMode === "basic"}
                  className={`pf-motion-mode-tab ${inspectorMode === "basic" ? "is-active" : ""}`}
                  onClick={() => {
                    clearMotionScrub();
                    setInspectorMode("basic");
                  }}
                >
                  Basic
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inspectorMode === "advanced"}
                  className={`pf-motion-mode-tab ${inspectorMode === "advanced" ? "is-active" : ""}`}
                  onClick={() => setInspectorMode("advanced")}
                >
                  Advanced
                </button>
              </div>

              {inspectorMode === "basic" ? (
                <>
                  {activeBinding.kind === "procedural" && activePresetDef && (
                    <Suspense
                      fallback={
                        <div style={{ fontSize: "0.7rem", color: "#64748b", padding: "6px 0" }}>
                          Loading Effect Controls...
                        </div>
                      }
                    >
                      <ProceduralParamsPanel
                        binding={activeBinding}
                        preset={activePresetDef}
                        mode="basic"
                        locked={locked}
                        onChangeParam={handleProceduralParamChange}
                        onChangeMultiParams={handleProceduralMultiParamsChange}
                        onChangeSeed={handleProceduralSeedChange}
                        isCanvasOriginPicking={pickingMotionOriginBindingId === activeBinding.id}
                        onEnableCanvasOriginPick={() =>
                          setPickingMotionOriginBindingId(
                            pickingMotionOriginBindingId === activeBinding.id ? null : activeBinding.id
                          )
                        }
                      />
                    </Suspense>
                  )}

                  {/* Trigger */}
                  <label className="select-field">
                    <span>Trigger</span>
                    <select
                      className="studio-select"
                      aria-label="Motion trigger"
                      disabled={locked}
                      value={
                        triggerOptions.some((o) => o.value === activeBinding.trigger.type)
                          ? activeBinding.trigger.type
                          : "onEnterViewport"
                      }
                      onChange={(e) => handleTriggerChange(e.target.value as MotionTriggerType)}
                    >
                      {triggerOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Duration & Delay (Reusable ScrubbableNumberInput) */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <div className="select-field">
                      <span>Duration</span>
                      <ScrubbableNumberInput
                        ariaLabel="Motion duration (ms)"
                        value={activeBinding.timing.durationMs}
                        min={MIN_DURATION_MS}
                        max={MAX_DURATION_MS}
                        step={50}
                        shiftMultiplier={4}
                        altMultiplier={0.2}
                        unit="ms"
                        compact
                        disabled={locked}
                        onScrubStart={() =>
                          useEditorStore
                            .getState()
                            .beginTransaction("Adjust Motion Duration", "inspector")
                        }
                        onChange={(val, isFinal) =>
                          applyBindingPatch(
                            activeBinding,
                            { timing: { ...activeBinding.timing, durationMs: Math.round(val) } },
                            isFinal
                          )
                        }
                        onScrubEnd={(committed) => {
                          if (committed) {
                            useEditorStore
                              .getState()
                              .commitTransaction("Adjust Motion Duration", "inspector");
                          } else {
                            useEditorStore.getState().cancelTransaction();
                          }
                        }}
                        onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                      />
                    </div>
                    <div className="select-field">
                      <span>Delay</span>
                      <ScrubbableNumberInput
                        ariaLabel="Motion delay (ms)"
                        value={activeBinding.timing.delayMs}
                        min={0}
                        max={MAX_DELAY_MS}
                        step={50}
                        shiftMultiplier={4}
                        altMultiplier={0.2}
                        unit="ms"
                        compact
                        disabled={locked}
                        onScrubStart={() =>
                          useEditorStore
                            .getState()
                            .beginTransaction("Adjust Motion Delay", "inspector")
                        }
                        onChange={(val, isFinal) =>
                          applyBindingPatch(
                            activeBinding,
                            { timing: { ...activeBinding.timing, delayMs: Math.round(val) } },
                            isFinal
                          )
                        }
                        onScrubEnd={(committed) => {
                          if (committed) {
                            useEditorStore
                              .getState()
                              .commitTransaction("Adjust Motion Delay", "inspector");
                          } else {
                            useEditorStore.getState().cancelTransaction();
                          }
                        }}
                        onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                      />
                    </div>
                  </div>

                  {/* Easing & Direction */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <label className="select-field">
                      <span>Easing</span>
                      <select
                        className="studio-select"
                        aria-label="Motion easing"
                        disabled={locked}
                        value={
                          EASING_OPTIONS.some((o) => o.value === activeBinding.timing.easing)
                            ? activeBinding.timing.easing
                            : "silk-out"
                        }
                        onChange={(e) =>
                          applyBindingPatch(
                            activeBinding,
                            { timing: { ...activeBinding.timing, easing: e.target.value } },
                            true
                          )
                        }
                      >
                        {EASING_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="select-field">
                      <span>Direction</span>
                      <select
                        className="studio-select"
                        aria-label="Motion direction"
                        disabled={locked}
                        value={activeBinding.timing.direction}
                        onChange={(e) =>
                          applyBindingPatch(
                            activeBinding,
                            {
                              timing: {
                                ...activeBinding.timing,
                                direction: e.target.value as MotionBinding["timing"]["direction"],
                              },
                            },
                            true
                          )
                        }
                      >
                        {DIRECTION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Loop & Repeat Controls */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                    }}
                  >
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: "0.72rem",
                        color: "#334155",
                        cursor: locked ? "default" : "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label="Loop continuously"
                        checked={isLooping}
                        disabled={locked}
                        onChange={(e) => handleToggleInfiniteLoop(e.target.checked)}
                      />
                      <span>Infinite Loop</span>
                    </label>
                    {!isLooping && (
                      <div style={{ width: 92 }}>
                        <ScrubbableNumberInput
                          ariaLabel="Repeat count"
                          prefix="×"
                          value={
                            typeof activeBinding.timing.iterations === "number"
                              ? activeBinding.timing.iterations
                              : 1
                          }
                          min={1}
                          max={MAX_FINITE_ITERATIONS}
                          step={1}
                          shiftMultiplier={5}
                          altMultiplier={1}
                          compact
                          disabled={locked}
                          onScrubStart={() =>
                            useEditorStore
                              .getState()
                              .beginTransaction("Adjust Motion Repeat", "inspector")
                          }
                          onChange={(val, isFinal) =>
                            applyBindingPatch(
                              activeBinding,
                              {
                                timing: {
                                  ...activeBinding.timing,
                                  iterations: Math.max(1, Math.round(val)),
                                },
                              },
                              isFinal
                            )
                          }
                          onScrubEnd={(committed) => {
                            if (committed) {
                              useEditorStore
                                .getState()
                                .commitTransaction("Adjust Motion Repeat", "inspector");
                            } else {
                              useEditorStore.getState().cancelTransaction();
                            }
                          }}
                          onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <Suspense
                  fallback={
                    <div style={{ fontSize: "0.7rem", color: "#64748b", padding: "6px 0" }}>
                      Loading Keyframe Timeline...
                    </div>
                  }
                >
                  {activeBinding.kind === "procedural" && activePresetDef && (
                    <ProceduralParamsPanel
                      binding={activeBinding}
                      preset={activePresetDef}
                      mode="advanced"
                      locked={locked}
                      onChangeParam={handleProceduralParamChange}
                      onChangeMultiParams={handleProceduralMultiParamsChange}
                      onChangeSeed={handleProceduralSeedChange}
                      isCanvasOriginPicking={pickingMotionOriginBindingId === activeBinding.id}
                      onEnableCanvasOriginPick={() =>
                        setPickingMotionOriginBindingId(
                          pickingMotionOriginBindingId === activeBinding.id ? null : activeBinding.id
                        )
                      }
                    />
                  )}
                  <AdvancedKeyframeTimeline
                    binding={activeBinding}
                    targetId={targetId}
                    targetType={targetType}
                    locked={locked}
                    onPatchBinding={(patch, record) => applyBindingPatch(activeBinding, patch, record)}
                  />
                </Suspense>
              )}

              {/* Reset & Remove Actions */}
              <div style={{ display: "flex", gap: 6, paddingTop: 2 }}>
                {activePresetDef && (
                  <button
                    type="button"
                    className="seg-btn"
                    style={{
                      flex: 1,
                      fontSize: "0.69rem",
                      padding: "6px 6px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                    }}
                    disabled={locked}
                    onClick={handleResetToPresetDefaults}
                  >
                    <IconReset size={12} />
                    <span>Reset Defaults</span>
                  </button>
                )}
                <button
                  type="button"
                  className="seg-btn pf-btn-destructive"
                  style={{
                    flex: 1,
                    fontSize: "0.69rem",
                    padding: "6px 6px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 4,
                  }}
                  disabled={locked}
                  onClick={() => handleRemoveActive(activeBinding)}
                >
                  <IconTrash size={12} />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Optional Section-Level Child Entrance Stagger (disabled by default for all existing portfolios) */}
      {targetType === "section" && sectionObj && sectionStagger && (
        <div
          data-section-stagger-controls="true"
          style={{
            marginTop: 10,
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid var(--ui-border, #e2e8f0)",
            background: "var(--ui-panel-alt, #f8fafc)",
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              fontSize: "0.7rem",
              fontWeight: 600,
              color: "#1E2226",
              cursor: locked ? "not-allowed" : "pointer",
            }}
          >
            <span>Stagger Child Entrances</span>
            <input
              type="checkbox"
              aria-label="Enable child entrance stagger"
              disabled={locked}
              checked={sectionStagger.enabled}
              onChange={(e) =>
                updateSectionData(
                  sectionObj.id,
                  {
                    motionStaggerEnabled: e.target.checked ? true : undefined,
                    motionStaggerMs: e.target.checked ? sectionStagger.intervalMs : undefined,
                  },
                  true
                )
              }
            />
          </label>
          {sectionStagger.enabled && (
            <>
              <label className="select-field" style={{ gap: 4 }}>
                <span style={{ fontSize: "0.66rem", color: "#475569" }}>Stagger Interval</span>
                <ScrubbableNumberInput
                  ariaLabel="Child stagger interval (ms)"
                  unit="ms"
                  value={sectionStagger.intervalMs}
                  min={20}
                  max={600}
                  step={10}
                  shiftMultiplier={5}
                  altMultiplier={0.5}
                  compact
                  disabled={locked}
                  onScrubStart={() =>
                    useEditorStore.getState().beginTransaction("Adjust Child Stagger", "inspector")
                  }
                  onChange={(val, isFinal) =>
                    updateSectionData(
                      sectionObj.id,
                      { motionStaggerMs: Math.min(600, Math.max(20, Math.round(val))) },
                      isFinal
                    )
                  }
                  onScrubEnd={(committed) => {
                    if (committed) {
                      useEditorStore.getState().commitTransaction("Adjust Child Stagger", "inspector");
                    } else {
                      useEditorStore.getState().cancelTransaction();
                    }
                  }}
                  onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                />
              </label>
              <span style={{ fontSize: "0.63rem", color: "#64748b", lineHeight: 1.35 }}>
                Applies sequentially to child entrances in layout order while preserving custom delays and chained motions.
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
