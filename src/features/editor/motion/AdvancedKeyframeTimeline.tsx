import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ScrubbableNumberInput } from "@/components/common/ScrubbableNumberInput";
import { ANIMATABLE_PROPERTY_LABELS } from "@/domain/motion/conflicts";
import { validateAfterMotionCandidate } from "@/domain/motion/dependencyGraph";
import { NUMERIC_PROPERTY_BOUNDS, resolveCssEasing } from "@/domain/motion/schema";
import {
  MAX_KEYFRAMES_PER_TRACK,
  MAX_TRACKS_PER_BINDING,
  type AnimatableProperty,
  type MotionBinding,
  type MotionKeyframe,
  type MotionTrack,
  type MotionTriggerType,
} from "@/domain/motion/types";
import { MOTION_CORE_KERNEL } from "@/engines/motion/runtime/sharedMotionKernel";
import { useEditorStore } from "@/stores/editorStore";

const ADDABLE_PROPERTIES: Array<{
  property: Exclude<AnimatableProperty, "effectProgress">;
  unit: MotionTrack["unit"];
  defaultStart: number | string;
  defaultEnd: number | string;
}> = [
  { property: "x", unit: "px", defaultStart: -32, defaultEnd: 0 },
  { property: "y", unit: "px", defaultStart: 32, defaultEnd: 0 },
  { property: "scaleX", unit: "x", defaultStart: 0.9, defaultEnd: 1 },
  { property: "scaleY", unit: "x", defaultStart: 0.9, defaultEnd: 1 },
  { property: "rotate", unit: "deg", defaultStart: -8, defaultEnd: 0 },
  { property: "opacity", unit: "%", defaultStart: 0, defaultEnd: 100 },
  { property: "blur", unit: "px", defaultStart: 8, defaultEnd: 0 },
  { property: "radius", unit: "px", defaultStart: 0, defaultEnd: 24 },
  { property: "clipInsetTop", unit: "%", defaultStart: 100, defaultEnd: 0 },
  { property: "clipInsetRight", unit: "%", defaultStart: 100, defaultEnd: 0 },
  { property: "clipInsetBottom", unit: "%", defaultStart: 100, defaultEnd: 0 },
  { property: "clipInsetLeft", unit: "%", defaultStart: 100, defaultEnd: 0 },
  { property: "color", unit: "color", defaultStart: "#64748b", defaultEnd: "#1e2226" },
  { property: "bgColor", unit: "color", defaultStart: "#ffffff", defaultEnd: "#f1f5f9" },
];

const SEGMENT_EASINGS = [
  { value: "", label: "Inherit Default" },
  { value: "silk-out", label: "Silk Out" },
  { value: "ease-out", label: "Ease Out" },
  { value: "ease-in-out", label: "Ease In Out" },
  { value: "ease-in", label: "Ease In" },
  { value: "snappy", label: "Snappy" },
  { value: "spring-soft", label: "Spring Soft" },
  { value: "linear", label: "Linear" },
  { value: "step-retro", label: "Step Retro" },
];

const TRANSFORM_ORIGINS = [
  { value: "", label: "Center (Default)" },
  { value: "top left", label: "Top Left" },
  { value: "top center", label: "Top Center" },
  { value: "top right", label: "Top Right" },
  { value: "center left", label: "Center Left" },
  { value: "center right", label: "Center Right" },
  { value: "bottom left", label: "Bottom Left" },
  { value: "bottom center", label: "Bottom Center" },
  { value: "bottom right", label: "Bottom Right" },
];

export interface AdvancedKeyframeTimelineProps {
  binding: MotionBinding;
  targetId: string;
  targetType: "component" | "section";
  locked: boolean;
  onPatchBinding: (patch: Partial<MotionBinding>, record?: boolean) => void;
}

export default function AdvancedKeyframeTimeline({
  binding,
  targetId,
  targetType,
  locked,
  onPatchBinding,
}: AdvancedKeyframeTimelineProps) {
  const allBindings = useEditorStore((s) => s.motions.bindings);
  const setMotionScrubRequest = useEditorStore((s) => s.setMotionScrubRequest);
  const clearMotionScrub = useEditorStore((s) => s.clearMotionScrub);

  const [playheadMs, setPlayheadMs] = useState(0);
  const [isScrubActive, setIsScrubActive] = useState(false);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(binding.tracks[0]?.id ?? "");
  const [selectedKfId, setSelectedKfId] = useState<string>(
    binding.tracks[0]?.keyframes[0]?.id ?? ""
  );
  const [addTrackProp, setAddTrackProp] = useState<string>("");
  const draggingKfRef = useRef<boolean>(false);

  // Sync track & keyframe selection when binding changes
  useEffect(() => {
    const tr = binding.tracks.find((t) => t.id === selectedTrackId) ?? binding.tracks[0];
    if (!tr) return;
    if (tr.id !== selectedTrackId) setSelectedTrackId(tr.id);
    if (!tr.keyframes.some((k) => k.id === selectedKfId)) {
      setSelectedKfId(tr.keyframes[0]?.id ?? "");
    }
  }, [binding, selectedTrackId, selectedKfId]);

  // Clean up live scrub on unmount
  useEffect(() => {
    return () => {
      clearMotionScrub();
    };
  }, [clearMotionScrub]);

  const durationMs = Math.max(100, binding.timing.durationMs);
  const playheadPct = Math.max(0, Math.min(100, Math.round((playheadMs / durationMs) * 100)));

  const activeTrack =
    binding.tracks.find((t) => t.id === selectedTrackId) ?? binding.tracks[0] ?? null;
  const activeKf =
    activeTrack?.keyframes.find((k) => k.id === selectedKfId) ?? activeTrack?.keyframes[0] ?? null;

  const existingPropSet = useMemo(
    () => new Set(binding.tracks.map((t) => t.property)),
    [binding.tracks]
  );

  const availablePropsToAdd = useMemo(
    () => ADDABLE_PROPERTIES.filter((p) => !existingPropSet.has(p.property)),
    [existingPropSet]
  );

  // Valid cycle-free, finite predecessor bindings for `afterMotion` sequencing
  const validPredecessors = useMemo(() => {
    return allBindings.filter((cand) => {
      if (cand.id === binding.id || !cand.enabled) return false;
      const testBinding: MotionBinding = {
        ...binding,
        trigger: { type: "afterMotion", afterMotionId: cand.id },
      };
      return validateAfterMotionCandidate(allBindings, testBinding).length === 0;
    });
  }, [allBindings, binding]);

  const scrubTo = (nextMs: number) => {
    const clamped = Math.max(0, Math.min(durationMs, Math.round(nextMs)));
    setPlayheadMs(clamped);
    setIsScrubActive(true);
    setMotionScrubRequest({
      targetId,
      targetType,
      bindingId: binding.id,
      timeMs: clamped + binding.timing.delayMs,
    });
  };

  const resetPose = () => {
    setIsScrubActive(false);
    setPlayheadMs(0);
    clearMotionScrub();
  };

  const updateTracks = (nextTracks: MotionTrack[], record = true) => {
    onPatchBinding({ kind: "keyframes", tracks: nextTracks }, record);
  };

  const handleAddTrack = () => {
    if (locked || binding.tracks.length >= MAX_TRACKS_PER_BINDING) return;
    const chosenProp = addTrackProp || availablePropsToAdd[0]?.property;
    const spec = availablePropsToAdd.find((p) => p.property === chosenProp);
    if (!spec) return;
    const stamp = Date.now().toString(36);
    const newTrack: MotionTrack = {
      id: `tr_${spec.property}_${stamp}`,
      property: spec.property,
      unit: spec.unit,
      enabled: true,
      keyframes: [
        { id: `kf_${stamp}_0`, offset: 0, value: spec.defaultStart },
        { id: `kf_${stamp}_1`, offset: 1, value: spec.defaultEnd },
      ],
    };
    updateTracks([...binding.tracks, newTrack], true);
    setSelectedTrackId(newTrack.id);
    setSelectedKfId(newTrack.keyframes[0].id);
    setAddTrackProp("");
  };

  const handleRemoveTrack = (trackId: string) => {
    if (locked || binding.tracks.length <= 1) return;
    const next = binding.tracks.filter((t) => t.id !== trackId);
    updateTracks(next, true);
  };

  const handleToggleTrack = (trackId: string, enabled: boolean) => {
    if (locked) return;
    updateTracks(
      binding.tracks.map((t) => (t.id === trackId ? { ...t, enabled } : t)),
      true
    );
  };

  const insertKeyframeAtOffset = (track: MotionTrack, rawOffset: number) => {
    if (locked || track.keyframes.length >= MAX_KEYFRAMES_PER_TRACK) return;
    const offset = Math.max(0, Math.min(1, Number(rawOffset.toFixed(2))));
    const existing = track.keyframes.find((k) => Math.abs(k.offset - offset) < 0.015);
    if (existing) {
      setSelectedTrackId(track.id);
      setSelectedKfId(existing.id);
      return;
    }
    const evaluated = MOTION_CORE_KERNEL.evalTrack(
      track.keyframes.map((k) => [
        k.offset,
        k.value,
        k.easing ? resolveCssEasing(k.easing) : "",
      ]),
      offset,
      resolveCssEasing(binding.timing.easing)
    );
    const isColor = track.property === "color" || track.property === "bgColor";
    const value: number | string = isColor
      ? typeof track.keyframes[0]?.value === "string"
        ? track.keyframes[0].value
        : "#1e2226"
      : typeof evaluated === "number" && Number.isFinite(evaluated)
        ? Number(evaluated.toFixed(2))
        : 0;

    const newKf: MotionKeyframe = {
      id: `kf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      offset,
      value,
    };
    const sorted = [...track.keyframes, newKf].sort((a, b) => a.offset - b.offset);
    updateTracks(
      binding.tracks.map((t) => (t.id === track.id ? { ...t, keyframes: sorted } : t)),
      true
    );
    setSelectedTrackId(track.id);
    setSelectedKfId(newKf.id);
    scrubTo(offset * durationMs);
  };

  const updateSelectedKeyframe = (patch: Partial<MotionKeyframe>, record = true) => {
    if (locked || !activeTrack || !activeKf) return;
    const nextKfs = activeTrack.keyframes
      .map((k) => {
        if (k.id !== activeKf.id) return k;
        const merged: MotionKeyframe = { ...k, ...patch };
        if (patch.easing === "") delete merged.easing;
        return merged;
      })
      .sort((a, b) => a.offset - b.offset);
    updateTracks(
      binding.tracks.map((t) => (t.id === activeTrack.id ? { ...t, keyframes: nextKfs } : t)),
      record
    );
  };

  const handleDeleteSelectedKeyframe = () => {
    if (locked || !activeTrack || !activeKf || activeTrack.keyframes.length <= 2) return;
    const nextKfs = activeTrack.keyframes.filter((k) => k.id !== activeKf.id);
    updateTracks(
      binding.tracks.map((t) => (t.id === activeTrack.id ? { ...t, keyframes: nextKfs } : t)),
      true
    );
    setSelectedKfId(nextKfs[0]?.id ?? "");
  };

  const handleDiamondPointerDown = (
    e: ReactPointerEvent<HTMLButtonElement>,
    track: MotionTrack,
    kf: MotionKeyframe
  ) => {
    e.stopPropagation();
    setSelectedTrackId(track.id);
    setSelectedKfId(kf.id);
    scrubTo(kf.offset * durationMs);
    if (locked) return;

    const lane = e.currentTarget.parentElement;
    if (!lane) return;
    const rect = lane.getBoundingClientRect();
    if (rect.width <= 0) return;

    const startX = e.clientX;
    let moved = false;
    draggingKfRef.current = true;

    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.abs(ev.clientX - startX) < 3) return;
      if (!moved) {
        moved = true;
        useEditorStore.getState().beginTransaction("Retime Keyframe", "inspector");
      }
      const nextOffset = Math.max(
        0,
        Math.min(1, Number(((ev.clientX - rect.left) / rect.width).toFixed(2)))
      );
      const nextKfs = track.keyframes
        .map((k) => (k.id === kf.id ? { ...k, offset: nextOffset } : k))
        .sort((a, b) => a.offset - b.offset);
      updateTracks(
        binding.tracks.map((t) => (t.id === track.id ? { ...t, keyframes: nextKfs } : t)),
        false
      );
      scrubTo(nextOffset * durationMs);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      draggingKfRef.current = false;
      if (moved) {
        useEditorStore.getState().commitTransaction("Retime Keyframe", "inspector");
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleAdvancedTriggerChange = (nextType: MotionTriggerType) => {
    if (locked) return;
    if (nextType === "scrollProgress") {
      onPatchBinding(
        {
          trigger: { type: "scrollProgress", scrollRange: [0.1, 0.85] },
          timing: {
            ...binding.timing,
            iterations: 1,
          },
        },
        true
      );
      return;
    }
    if (nextType === "afterMotion") {
      const firstPred = validPredecessors[0];
      if (!firstPred) return;
      onPatchBinding(
        {
          trigger: { type: "afterMotion", afterMotionId: firstPred.id },
        },
        true
      );
      return;
    }
    const nextTrigger =
      nextType === "onEnterViewport"
        ? { type: "onEnterViewport" as const, threshold: 0.15, once: true }
        : nextType === "onHover"
          ? { type: "onHover" as const, touchFallback: "tap-toggle" as const }
          : { type: nextType };
    onPatchBinding({ trigger: nextTrigger }, true);
  };

  const isColorTrack =
    activeTrack?.property === "color" || activeTrack?.property === "bgColor";
  const numericBounds =
    activeTrack && !isColorTrack
      ? NUMERIC_PROPERTY_BOUNDS[
          activeTrack.property as Exclude<AnimatableProperty, "color" | "bgColor">
        ]
      : null;

  const mobileOv = binding.responsive?.mobile;

  return (
    <div className="pf-kf-timeline" data-advanced-keyframe-timeline="true">
      {/* Live Scrubbable Timeline Playhead */}
      <div className="pf-kf-scrub-bar">
        <div className="pf-kf-scrub-head">
          <strong>
            Timeline · {playheadMs}ms / {durationMs}ms ({playheadPct}%)
          </strong>
          {isScrubActive && (
            <button
              type="button"
              className="btn-tiny"
              aria-label="Reset timeline preview pose"
              onClick={resetPose}
            >
              Reset Pose
            </button>
          )}
        </div>
        <input
          type="range"
          aria-label="Scrub motion timeline"
          min={0}
          max={durationMs}
          step={10}
          value={playheadMs}
          onChange={(e) => scrubTo(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#4E7276", cursor: "ew-resize" }}
        />
      </div>

      {/* Multi-Track Keyframe Lanes */}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div className="pf-motion-section-head">
          <span>Property Tracks ({binding.tracks.length})</span>
          <span>Double-click lane to add KF</span>
        </div>

        {binding.tracks.map((tr) => {
          const isSelectedTr = tr.id === activeTrack?.id;
          return (
            <div
              key={tr.id}
              className={`pf-kf-track-row ${isSelectedTr ? "is-active" : ""}`}
              data-kf-track-property={tr.property}
            >
              <div className="pf-kf-track-head">
                <label
                  style={{ display: "inline-flex", alignItems: "center", gap: 5, cursor: "pointer" }}
                  onClick={() => {
                    setSelectedTrackId(tr.id);
                    if (tr.keyframes[0]) setSelectedKfId(tr.keyframes[0].id);
                  }}
                >
                  <input
                    type="checkbox"
                    aria-label={`Enable ${ANIMATABLE_PROPERTY_LABELS[tr.property] || tr.property} track`}
                    checked={tr.enabled !== false}
                    disabled={locked}
                    onChange={(e) => handleToggleTrack(tr.id, e.target.checked)}
                  />
                  <span>{ANIMATABLE_PROPERTY_LABELS[tr.property] || tr.property}</span>
                </label>
                <div className="pf-motion-row-actions">
                  <button
                    type="button"
                    className="pf-motion-icon-btn"
                    title="Add keyframe at playhead"
                    aria-label={`Add keyframe to ${ANIMATABLE_PROPERTY_LABELS[tr.property] || tr.property}`}
                    disabled={locked || tr.keyframes.length >= MAX_KEYFRAMES_PER_TRACK}
                    onClick={() => insertKeyframeAtOffset(tr, playheadMs / durationMs)}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="pf-motion-icon-btn is-danger"
                    title="Remove track"
                    aria-label={`Remove ${ANIMATABLE_PROPERTY_LABELS[tr.property] || tr.property} track`}
                    disabled={locked || binding.tracks.length <= 1}
                    onClick={() => handleRemoveTrack(tr.id)}
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div
                className="pf-kf-lane"
                data-kf-lane={tr.property}
                onDoubleClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0) return;
                  const frac = (e.clientX - rect.left) / rect.width;
                  insertKeyframeAtOffset(tr, frac);
                }}
              >
                <span className="pf-kf-playhead" style={{ left: `${playheadPct}%` }} />
                {tr.keyframes.map((kf) => (
                  <button
                    key={kf.id}
                    type="button"
                    data-kf-diamond={kf.id}
                    aria-label={`${ANIMATABLE_PROPERTY_LABELS[tr.property] || tr.property} keyframe at ${Math.round(kf.offset * 100)}%`}
                    title={`${Math.round(kf.offset * 100)}% · ${kf.value}${tr.unit === "unitless" || tr.unit === "color" ? "" : tr.unit}`}
                    className={`pf-kf-diamond ${
                      isSelectedTr && activeKf?.id === kf.id ? "is-selected" : ""
                    }`}
                    style={{ left: `${Math.round(kf.offset * 100)}%` }}
                    onPointerDown={(e) => handleDiamondPointerDown(e, tr, kf)}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {/* Add Property Track Control */}
        {availablePropsToAdd.length > 0 && binding.tracks.length < MAX_TRACKS_PER_BINDING && (
          <div style={{ display: "flex", gap: 5 }}>
            <select
              className="studio-select"
              aria-label="Choose property track to add"
              disabled={locked}
              value={addTrackProp || availablePropsToAdd[0]?.property || ""}
              onChange={(e) => setAddTrackProp(e.target.value)}
              style={{ flex: 1 }}
            >
              {availablePropsToAdd.map((p) => (
                <option key={p.property} value={p.property}>
                  {ANIMATABLE_PROPERTY_LABELS[p.property] || p.property}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-tiny"
              disabled={locked}
              onClick={handleAddTrack}
            >
              + Add Track
            </button>
          </div>
        )}
      </div>

      {/* Selected Keyframe Editor */}
      {activeTrack && activeKf && (
        <div className="pf-kf-editor-box" data-kf-editor="true">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontSize: "0.68rem",
              fontWeight: 700,
              color: "#1E2226",
            }}
          >
            <span>
              Keyframe · {ANIMATABLE_PROPERTY_LABELS[activeTrack.property] || activeTrack.property}
            </span>
            <button
              type="button"
              className="btn-tiny"
              style={{ color: "#B91C1C" }}
              disabled={locked || activeTrack.keyframes.length <= 2}
              onClick={handleDeleteSelectedKeyframe}
            >
              Delete KF
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <div className="select-field">
              <span>Offset</span>
              <ScrubbableNumberInput
                ariaLabel="Keyframe offset (%)"
                value={Math.round(activeKf.offset * 100)}
                min={0}
                max={100}
                step={1}
                unit="%"
                compact
                disabled={locked}
                onScrubStart={() =>
                  useEditorStore.getState().beginTransaction("Adjust Keyframe Offset", "inspector")
                }
                onChange={(val, isFinal) => {
                  const nextOff = Math.max(0, Math.min(1, Number((val / 100).toFixed(2))));
                  updateSelectedKeyframe({ offset: nextOff }, isFinal);
                  scrubTo(nextOff * durationMs);
                }}
                onScrubEnd={(committed) => {
                  if (committed) {
                    useEditorStore.getState().commitTransaction("Adjust Keyframe Offset", "inspector");
                  } else {
                    useEditorStore.getState().cancelTransaction();
                  }
                }}
                onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
              />
            </div>

            <div className="select-field">
              <span>Value</span>
              {isColorTrack ? (
                <input
                  type="color"
                  aria-label="Keyframe color value"
                  disabled={locked}
                  value={
                    typeof activeKf.value === "string" && activeKf.value.startsWith("#")
                      ? activeKf.value
                      : "#1e2226"
                  }
                  onChange={(e) => updateSelectedKeyframe({ value: e.target.value }, true)}
                  style={{ width: "100%", height: 28, borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
              ) : (
                <ScrubbableNumberInput
                  ariaLabel="Keyframe value"
                  value={typeof activeKf.value === "number" ? activeKf.value : 0}
                  min={numericBounds?.min ?? -2400}
                  max={numericBounds?.max ?? 2400}
                  step={activeTrack.unit === "x" ? 0.05 : 1}
                  shiftMultiplier={activeTrack.unit === "x" ? 4 : 10}
                  altMultiplier={activeTrack.unit === "x" ? 0.2 : 0.25}
                  unit={activeTrack.unit === "unitless" ? undefined : activeTrack.unit}
                  compact
                  disabled={locked}
                  onScrubStart={() =>
                    useEditorStore.getState().beginTransaction("Adjust Keyframe Value", "inspector")
                  }
                  onChange={(val, isFinal) => {
                    updateSelectedKeyframe({ value: val }, isFinal);
                    scrubTo(activeKf.offset * durationMs);
                  }}
                  onScrubEnd={(committed) => {
                    if (committed) {
                      useEditorStore.getState().commitTransaction("Adjust Keyframe Value", "inspector");
                    } else {
                      useEditorStore.getState().cancelTransaction();
                    }
                  }}
                  onScrubCancel={() => useEditorStore.getState().cancelTransaction()}
                />
              )}
            </div>
          </div>

          <label className="select-field">
            <span>Segment Easing</span>
            <select
              className="studio-select"
              aria-label="Keyframe segment easing"
              disabled={locked}
              value={activeKf.easing ?? ""}
              onChange={(e) => updateSelectedKeyframe({ easing: e.target.value }, true)}
            >
              {SEGMENT_EASINGS.map((opt) => (
                <option key={opt.value || "default"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Advanced Sequencing & Scroll Progress Trigger */}
      <div className="pf-kf-editor-box" style={{ borderColor: "var(--ui-border, #e2e8f0)" }}>
        <label className="select-field">
          <span>Advanced Trigger</span>
          <select
            className="studio-select"
            aria-label="Advanced motion trigger"
            disabled={locked}
            value={binding.trigger.type}
            onChange={(e) => handleAdvancedTriggerChange(e.target.value as MotionTriggerType)}
          >
            <option value="onEnterViewport">On Scroll Reveal</option>
            <option value="onLoad">On Page Load</option>
            {targetType === "component" && <option value="onHover">On Hover</option>}
            {targetType === "component" && <option value="onClick">On Click</option>}
            {targetType === "component" && <option value="onFocus">On Focus</option>}
            <option value="loop">Continuous Loop</option>
            <option value="scrollProgress">Scroll Progress (Scrub)</option>
            <option value="afterMotion" disabled={validPredecessors.length === 0}>
              After Another Motion {validPredecessors.length === 0 ? "(Add another motion first)" : ""}
            </option>
          </select>
        </label>

        {binding.trigger.type === "afterMotion" && validPredecessors.length > 0 && (
          <label className="select-field">
            <span>Play After</span>
            <select
              className="studio-select"
              aria-label="Predecessor motion"
              disabled={locked}
              value={binding.trigger.afterMotionId ?? validPredecessors[0].id}
              onChange={(e) =>
                onPatchBinding(
                  { trigger: { type: "afterMotion", afterMotionId: e.target.value } },
                  true
                )
              }
            >
              {validPredecessors.map((pred) => (
                <option key={pred.id} value={pred.id}>
                  {pred.label || pred.presetId || pred.id}
                </option>
              ))}
            </select>
          </label>
        )}

        {binding.trigger.type === "scrollProgress" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <div className="select-field">
              <span>Scroll Start</span>
              <ScrubbableNumberInput
                ariaLabel="Scroll range start (%)"
                value={Math.round((binding.trigger.scrollRange?.[0] ?? 0.1) * 100)}
                min={0}
                max={90}
                step={5}
                unit="%"
                compact
                disabled={locked}
                onChange={(val, isFinal) => {
                  const start = Math.max(0, Math.min(0.9, Number((val / 100).toFixed(2))));
                  const end = Math.max(start + 0.05, binding.trigger.scrollRange?.[1] ?? 0.85);
                  onPatchBinding(
                    { trigger: { type: "scrollProgress", scrollRange: [start, Math.min(1, end)] } },
                    isFinal
                  );
                }}
              />
            </div>
            <div className="select-field">
              <span>Scroll End</span>
              <ScrubbableNumberInput
                ariaLabel="Scroll range end (%)"
                value={Math.round((binding.trigger.scrollRange?.[1] ?? 0.85) * 100)}
                min={10}
                max={100}
                step={5}
                unit="%"
                compact
                disabled={locked}
                onChange={(val, isFinal) => {
                  const start = binding.trigger.scrollRange?.[0] ?? 0.1;
                  const end = Math.max(start + 0.05, Math.min(1, Number((val / 100).toFixed(2))));
                  onPatchBinding(
                    { trigger: { type: "scrollProgress", scrollRange: [start, end] } },
                    isFinal
                  );
                }}
              />
            </div>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          <label className="select-field">
            <span>Origin</span>
            <select
              className="studio-select"
              aria-label="Transform origin"
              disabled={locked}
              value={binding.timing.transformOrigin ?? ""}
              onChange={(e) => {
                const nextTiming = { ...binding.timing };
                if (e.target.value) nextTiming.transformOrigin = e.target.value;
                else delete nextTiming.transformOrigin;
                onPatchBinding({ timing: nextTiming }, true);
              }}
            >
              {TRANSFORM_ORIGINS.map((o) => (
                <option key={o.value || "center"} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="select-field">
            <span>Reduced Motion</span>
            <select
              className="studio-select"
              aria-label="Reduced motion fallback"
              disabled={locked}
              value={binding.reducedMotion}
              onChange={(e) =>
                onPatchBinding(
                  { reducedMotion: e.target.value as MotionBinding["reducedMotion"] },
                  true
                )
              }
            >
              <option value="fade">Gentle Fade</option>
              <option value="instant">Instant</option>
              <option value="disable">Disable</option>
            </select>
          </label>
        </div>

        {/* Progressive disclosure for Mobile Override */}
        <details style={{ fontSize: "0.7rem", color: "#334155" }}>
          <summary style={{ cursor: "pointer", fontWeight: 600 }}>Mobile Behavior</summary>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <input
                type="checkbox"
                aria-label="Disable motion on mobile"
                checked={mobileOv?.enabled === false}
                disabled={locked}
                onChange={(e) =>
                  onPatchBinding(
                    {
                      responsive: {
                        mobile: {
                          ...(mobileOv ?? {}),
                          enabled: e.target.checked ? false : true,
                        },
                      },
                    },
                    true
                  )
                }
              />
              <span>Disable on Mobile</span>
            </label>
            <div className="select-field">
              <span>Mobile Intensity</span>
              <ScrubbableNumberInput
                ariaLabel="Mobile intensity (%)"
                value={Math.round((mobileOv?.intensityScale ?? 1) * 100)}
                min={0}
                max={200}
                step={10}
                unit="%"
                compact
                disabled={locked || mobileOv?.enabled === false}
                onChange={(val, isFinal) =>
                  onPatchBinding(
                    {
                      responsive: {
                        mobile: {
                          ...(mobileOv ?? {}),
                          intensityScale: Number((val / 100).toFixed(2)),
                        },
                      },
                    },
                    isFinal
                  )
                }
              />
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}
