import type { AnimatableProperty, MotionBinding } from "./types";

export type MotionPurpose = "entrance" | "continuous" | "interaction" | "exit";

export const MOTION_PURPOSE_LABELS: Record<MotionPurpose, string> = {
  entrance: "Entrance",
  continuous: "Continuous",
  interaction: "Interaction",
  exit: "Exit",
};

/**
 * Classifies a binding by its user-facing functional purpose without imposing
 * any hard limit on the number of animations or sequencing capabilities.
 */
export function classifyMotionPurpose(binding: MotionBinding): MotionPurpose {
  if (binding.trigger.type === "loop" || binding.timing.iterations === "infinite") {
    return "continuous";
  }
  if (binding.trigger.type === "onLeaveViewport") {
    return "exit";
  }
  if (
    binding.trigger.type === "onHover" ||
    binding.trigger.type === "onClick" ||
    binding.trigger.type === "onFocus" ||
    binding.trigger.type === "scrollProgress"
  ) {
    return "interaction";
  }
  return "entrance";
}

export const ANIMATABLE_PROPERTY_LABELS: Record<AnimatableProperty, string> = {
  x: "X Position",
  y: "Y Position",
  scaleX: "Scale X",
  scaleY: "Scale Y",
  rotate: "Rotation",
  opacity: "Opacity",
  blur: "Blur",
  radius: "Corner Radius",
  clipInsetTop: "Mask Top",
  clipInsetRight: "Mask Right",
  clipInsetBottom: "Mask Bottom",
  clipInsetLeft: "Mask Left",
  color: "Text Color",
  bgColor: "Background Color",
  effectProgress: "Effect Progress",
};

export interface MotionConflictAnalysis {
  hasConflict: boolean;
  conflictingBindingIds: string[];
  conflictingProperties: AnimatableProperty[];
  conflictingNames: string[];
}

export interface MotionApplicationEvaluation {
  decision: "apply" | "select-existing" | "replace-primary-entrance" | "conflict";
  existingBindingId?: string;
  replacedBindingId?: string;
  replacedLabel?: string;
  conflict: MotionConflictAnalysis;
  canPlayAfter: boolean;
  playAfterBindingId: string | null;
}

function activePropertiesOf(binding: MotionBinding): Set<AnimatableProperty> {
  const props = new Set<AnimatableProperty>();
  if (!binding.enabled) return props;
  for (const t of binding.tracks) {
    if (t.enabled !== false) {
      props.add(t.property);
    }
  }
  return props;
}

/**
 * Checks whether adding `candidate` onto a target that already has `existingBindings`
 * creates overlapping animated property channels.
 */
export function detectMotionChannelConflicts(
  existingBindings: MotionBinding[],
  candidate: MotionBinding
): MotionConflictAnalysis {
  const candidateProps = activePropertiesOf(candidate);
  const conflictingBindingIds: string[] = [];
  const conflictingNames: string[] = [];
  const conflictingPropSet = new Set<AnimatableProperty>();

  for (const existing of existingBindings) {
    if (existing.id === candidate.id || !existing.enabled) continue;
    const existingProps = activePropertiesOf(existing);
    let overlaps = false;
    for (const prop of candidateProps) {
      if (existingProps.has(prop)) {
        overlaps = true;
        conflictingPropSet.add(prop);
      }
    }
    if (overlaps) {
      conflictingBindingIds.push(existing.id);
      conflictingNames.push(existing.label || existing.presetId || "Motion");
    }
  }

  return {
    hasConflict: conflictingBindingIds.length > 0,
    conflictingBindingIds,
    conflictingProperties: Array.from(conflictingPropSet),
    conflictingNames,
  };
}

/**
 * Evaluates user-friendly motion application rules (Checkpoint 5.3.1):
 * A. No existing motion -> apply immediately.
 * B. Identical preset reapplied -> select existing instance instead of duplicating.
 * C. Compatible motion (disjoint channels) -> add automatically.
 * D. Different entrance preset replacing a single standard primary entrance (without
 *    overlapping unrelated continuous/interaction/exit bindings or custom multi-tracks) ->
 *    replace primary entrance smoothly with non-blocking Undo toast.
 * F. Genuine property or timing conflict -> present plain-language contextual choices
 *    (Replace current / Play after / Play together / Cancel).
 */
export function evaluateMotionApplication(
  existingBindings: MotionBinding[],
  candidate: MotionBinding,
  opts?: { allowDuplicatePreset?: boolean }
): MotionApplicationEvaluation {
  const conflict = detectMotionChannelConflicts(existingBindings, candidate);

  // Rule B: Reapplying identical preset selects the existing binding instead of accidental duplication
  if (!opts?.allowDuplicatePreset && candidate.presetId) {
    const exactMatch = existingBindings.find(
      (b) => b.presetId && b.presetId === candidate.presetId && b.targetId === candidate.targetId
    );
    if (exactMatch) {
      return {
        decision: "select-existing",
        existingBindingId: exactMatch.id,
        conflict,
        canPlayAfter: false,
        playAfterBindingId: null,
      };
    }
  }

  // Rules A & C: No conflict -> apply immediately
  if (!conflict.hasConflict) {
    return {
      decision: "apply",
      conflict,
      canPlayAfter: false,
      playAfterBindingId: null,
    };
  }

  const candidatePurpose = classifyMotionPurpose(candidate);
  const conflictingBindings = existingBindings.filter((b) =>
    conflict.conflictingBindingIds.includes(b.id)
  );

  // Rule D: Dropping/clicking a different entrance preset when the ONLY conflicting binding
  // is a single standard (non-chained, non-custom-keyframe-heavy) entrance animation
  if (
    candidatePurpose === "entrance" &&
    conflictingBindings.length === 1 &&
    classifyMotionPurpose(conflictingBindings[0]) === "entrance" &&
    conflictingBindings[0].trigger.type !== "afterMotion" &&
    !existingBindings.some(
      (b) => b.trigger.type === "afterMotion" && b.trigger.afterMotionId === conflictingBindings[0].id
    ) &&
    conflictingBindings[0].tracks.every((t) => t.keyframes.length <= 3)
  ) {
    const targetToReplace = conflictingBindings[0];
    return {
      decision: "replace-primary-entrance",
      replacedBindingId: targetToReplace.id,
      replacedLabel: targetToReplace.label || targetToReplace.presetId || "Entrance",
      conflict,
      canPlayAfter: false,
      playAfterBindingId: null,
    };
  }

  // Rule F: Genuine property/timing conflict -> determine whether "Play after" is safely supported
  const finitePrimaryConflict = conflictingBindings.find(
    (b) => b.trigger.type !== "loop" && b.timing.iterations !== "infinite"
  );
  return {
    decision: "conflict",
    conflict,
    canPlayAfter: Boolean(finitePrimaryConflict) && candidatePurpose !== "interaction",
    playAfterBindingId: finitePrimaryConflict?.id ?? null,
  };
}

/**
 * Summarizes overlapping channels among currently active bindings on a single target
 * so the Motion Inspector can display clear per-binding conflict badges.
 */
export function findConflictsAmongBindings(
  bindingsForTarget: MotionBinding[]
): Record<string, AnimatableProperty[]> {
  const byProp = new Map<AnimatableProperty, string[]>();
  for (const b of bindingsForTarget) {
    if (!b.enabled) continue;
    for (const prop of activePropertiesOf(b)) {
      const list = byProp.get(prop) ?? [];
      list.push(b.id);
      byProp.set(prop, list);
    }
  }

  const out: Record<string, AnimatableProperty[]> = {};
  for (const [prop, ids] of byProp.entries()) {
    if (ids.length < 2) continue;
    for (const id of ids) {
      if (!out[id]) out[id] = [];
      out[id].push(prop);
    }
  }
  return out;
}

export function formatConflictProperties(props: AnimatableProperty[]): string {
  return props.map((p) => ANIMATABLE_PROPERTY_LABELS[p] || p).join(", ");
}
