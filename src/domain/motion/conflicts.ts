import type { AnimatableProperty, MotionBinding } from "./types";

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
