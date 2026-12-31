import {
  MAX_MOTION_BINDINGS,
  MOTION_SCHEMA_VERSION,
  type MotionBinding,
  type MotionDocumentSlice,
} from "./types";

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Removes all motion bindings targeting any deleted element or deleted section
 * (including descendant `${sectionId}__...` targets) and cleanly demotes any
 * surviving `afterMotion` binding whose predecessor was removed so no dangling
 * `afterMotionId` survives in the document.
 */
export function pruneMotionsForDeletedTargets(
  slice: MotionDocumentSlice,
  deletedTargetIds: ReadonlySet<string>,
  deletedSectionId?: string
): MotionDocumentSlice {
  if (!slice || slice.bindings.length === 0) {
    return { version: MOTION_SCHEMA_VERSION, bindings: [] };
  }

  const secPrefix = deletedSectionId ? `${deletedSectionId}__` : null;
  const removedBindingIds = new Set<string>();
  const kept: MotionBinding[] = [];

  for (const b of slice.bindings) {
    const matchesTarget =
      deletedTargetIds.has(b.targetId) ||
      (deletedSectionId !== undefined && b.targetId === deletedSectionId) ||
      (secPrefix !== null && b.targetId.startsWith(secPrefix));
    if (matchesTarget) {
      removedBindingIds.add(b.id);
    } else {
      kept.push(b);
    }
  }

  if (removedBindingIds.size === 0) {
    return slice;
  }

  const cleaned = kept.map((b) => {
    if (
      b.trigger.type === "afterMotion" &&
      b.trigger.afterMotionId &&
      removedBindingIds.has(b.trigger.afterMotionId)
    ) {
      return {
        ...b,
        trigger: {
          type: "onEnterViewport" as const,
          threshold: 0.15,
          once: true,
        },
      };
    }
    return b;
  });

  return {
    version: MOTION_SCHEMA_VERSION,
    bindings: cleaned,
  };
}

/**
 * Removes a single motion binding by ID and cleanly demotes any surviving
 * `afterMotion` bindings that depended on it.
 */
export function removeMotionBindingWithCleanup(
  slice: MotionDocumentSlice,
  bindingId: string
): MotionDocumentSlice {
  if (!slice || slice.bindings.length === 0) {
    return { version: MOTION_SCHEMA_VERSION, bindings: [] };
  }
  const existed = slice.bindings.some((b) => b.id === bindingId);
  if (!existed) return slice;

  const cleaned = slice.bindings
    .filter((b) => b.id !== bindingId)
    .map((b) => {
      if (b.trigger.type === "afterMotion" && b.trigger.afterMotionId === bindingId) {
        return {
          ...b,
          trigger: {
            type: "onEnterViewport" as const,
            threshold: 0.15,
            once: true,
          },
        };
      }
      return b;
    });

  return {
    version: MOTION_SCHEMA_VERSION,
    bindings: cleaned,
  };
}

/**
 * Clones motion bindings for duplicated free elements or duplicated sections,
 * remapping `targetId` and intra-clone `afterMotionId` references while
 * enforcing `MAX_MOTION_BINDINGS`.
 */
export function remapMotionsForClonedTargets(
  slice: MotionDocumentSlice,
  targetIdMap: ReadonlyMap<string, string>,
  sectionIdRemap?: { oldSecId: string; newSecId: string }
): MotionDocumentSlice {
  if (!slice || slice.bindings.length === 0) {
    return { version: MOTION_SCHEMA_VERSION, bindings: [] };
  }

  const oldPrefix = sectionIdRemap ? `${sectionIdRemap.oldSecId}__` : null;
  const newPrefix = sectionIdRemap ? `${sectionIdRemap.newSecId}__` : null;

  const sourceBindings: Array<{ orig: MotionBinding; nextTargetId: string }> = [];
  for (const b of slice.bindings) {
    const mappedDirect = targetIdMap.get(b.targetId);
    if (mappedDirect) {
      sourceBindings.push({ orig: b, nextTargetId: mappedDirect });
      continue;
    }
    if (sectionIdRemap && b.targetId === sectionIdRemap.oldSecId) {
      sourceBindings.push({ orig: b, nextTargetId: sectionIdRemap.newSecId });
      continue;
    }
    if (oldPrefix && newPrefix && b.targetId.startsWith(oldPrefix)) {
      sourceBindings.push({
        orig: b,
        nextTargetId: `${newPrefix}${b.targetId.slice(oldPrefix.length)}`,
      });
    }
  }

  if (sourceBindings.length === 0) return slice;

  const existingIds = new Set(slice.bindings.map((b) => b.id));
  const bindingIdMap = new Map<string, string>();
  const nowToken = Date.now().toString(36);

  sourceBindings.forEach(({ orig }, idx) => {
    let candidate = `mot_${nowToken}_${idx}_${Math.floor(Math.random() * 1e5).toString(36)}`;
    while (existingIds.has(candidate)) {
      candidate = `${candidate}x`;
    }
    existingIds.add(candidate);
    bindingIdMap.set(orig.id, candidate);
  });

  const clonedBindings: MotionBinding[] = [];
  const availableSlots = Math.max(0, MAX_MOTION_BINDINGS - slice.bindings.length);

  for (const { orig, nextTargetId } of sourceBindings) {
    if (clonedBindings.length >= availableSlots) break;
    const copy = deepClone(orig);
    copy.id = bindingIdMap.get(orig.id)!;
    copy.targetId = nextTargetId;
    if (copy.trigger.type === "afterMotion" && copy.trigger.afterMotionId) {
      const remappedDep = bindingIdMap.get(copy.trigger.afterMotionId);
      if (remappedDep) {
        copy.trigger.afterMotionId = remappedDep;
      }
    }
    clonedBindings.push(copy);
  }

  if (clonedBindings.length === 0) return slice;

  return {
    version: MOTION_SCHEMA_VERSION,
    bindings: [...slice.bindings, ...clonedBindings],
  };
}
