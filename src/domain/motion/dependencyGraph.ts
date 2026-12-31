import type {
  MotionBinding,
  MotionGraphResolution,
  MotionTriggerConfig,
  MotionValidationIssue,
} from "./types";

function isInfiniteBinding(binding: MotionBinding): boolean {
  return binding.trigger.type === "loop" || binding.timing.iterations === "infinite";
}

function demoteAfterMotionTrigger(trigger: MotionTriggerConfig): MotionTriggerConfig {
  return {
    type: "onEnterViewport",
    threshold: trigger.threshold ?? 0.15,
    once: trigger.once ?? true,
  };
}

/**
 * Validates and topologically orders `afterMotion` sequencing dependencies.
 * Guarantees deterministic, deadlock-free playback by breaking:
 * - Self-referencing dependencies (`afterMotionId === binding.id`)
 * - Circular dependency chains (`A -> B -> A`, `A -> B -> C -> A`)
 * - Dependencies waiting on infinite/looping animations
 * - Dependencies referencing deleted/missing or disabled motions
 */
export function resolveMotionDependencies(bindings: MotionBinding[]): MotionGraphResolution {
  const byId = new Map<string, MotionBinding>();
  for (const b of bindings) {
    byId.set(b.id, b);
  }

  const issues: MotionValidationIssue[] = [];
  const effectiveTriggerById: Record<string, MotionTriggerConfig> = {};
  const validParentEdge = new Map<string, string>();

  // Step 1: Validate immediate edge rules (self-ref, dangling, disabled, infinite)
  for (const b of bindings) {
    if (b.trigger.type !== "afterMotion") {
      effectiveTriggerById[b.id] = { ...b.trigger };
      continue;
    }

    const depId = b.trigger.afterMotionId;
    if (!depId || depId === b.id) {
      issues.push({
        code: depId === b.id ? "self-dependency" : "dangling-dependency",
        bindingId: b.id,
        relatedBindingId: depId,
        message:
          depId === b.id
            ? `Motion "${b.id}" cannot depend on itself; reverted to onEnterViewport.`
            : `Motion "${b.id}" has missing afterMotionId; reverted to onEnterViewport.`,
      });
      effectiveTriggerById[b.id] = demoteAfterMotionTrigger(b.trigger);
      continue;
    }

    const parent = byId.get(depId);
    if (!parent) {
      issues.push({
        code: "dangling-dependency",
        bindingId: b.id,
        relatedBindingId: depId,
        message: `Motion "${b.id}" references missing motion "${depId}"; reverted to onEnterViewport.`,
      });
      effectiveTriggerById[b.id] = demoteAfterMotionTrigger(b.trigger);
      continue;
    }

    if (!parent.enabled) {
      issues.push({
        code: "disabled-dependency",
        bindingId: b.id,
        relatedBindingId: depId,
        message: `Motion "${b.id}" depends on disabled motion "${depId}"; running on onEnterViewport fallback.`,
      });
      effectiveTriggerById[b.id] = demoteAfterMotionTrigger(b.trigger);
      continue;
    }

    if (isInfiniteBinding(parent)) {
      issues.push({
        code: "infinite-dependency",
        bindingId: b.id,
        relatedBindingId: depId,
        message: `Motion "${b.id}" cannot wait for infinite/looping motion "${depId}"; reverted to onEnterViewport.`,
      });
      effectiveTriggerById[b.id] = demoteAfterMotionTrigger(b.trigger);
      continue;
    }

    effectiveTriggerById[b.id] = { ...b.trigger };
    validParentEdge.set(b.id, depId);
  }

  // Step 2: Detect and break circular afterMotion chains via 3-color DFS
  // 0 = unvisited, 1 = visiting (on current stack), 2 = done
  const color = new Map<string, 0 | 1 | 2>();
  const brokenCycleNodes = new Set<string>();

  for (const b of bindings) {
    if ((color.get(b.id) ?? 0) !== 0) continue;
    const stack: string[] = [];
    const stackIndex = new Map<string, number>();
    let cur: string | undefined = b.id;

    while (cur) {
      const state = color.get(cur) ?? 0;
      if (state === 2) break;
      if (state === 1) {
        // Cycle detected: break the back-edge at the entry node of the cycle
        const cycleStart = stackIndex.get(cur) ?? 0;
        const cycleMembers = stack.slice(cycleStart);
        // Deterministically break edge on the highest-index member in bindings array
        const breakNodeId = cycleMembers[cycleMembers.length - 1] ?? cur;
        const depId = validParentEdge.get(breakNodeId);
        validParentEdge.delete(breakNodeId);
        brokenCycleNodes.add(breakNodeId);
        const targetBinding = byId.get(breakNodeId);
        if (targetBinding) {
          effectiveTriggerById[breakNodeId] = demoteAfterMotionTrigger(targetBinding.trigger);
        }
        issues.push({
          code: "circular-dependency",
          bindingId: breakNodeId,
          relatedBindingId: depId,
          message: `Circular afterMotion dependency detected involving "${breakNodeId}"; broke cycle to onEnterViewport.`,
        });
        break;
      }
      color.set(cur, 1);
      stackIndex.set(cur, stack.length);
      stack.push(cur);
      cur = validParentEdge.get(cur);
    }

    for (const id of stack) {
      color.set(id, 2);
    }
  }

  // Step 3: Build dependents adjacency map and deterministic topological order
  const dependentsById: Record<string, string[]> = {};
  for (const b of bindings) {
    dependentsById[b.id] = [];
  }
  for (const [childId, parentId] of validParentEdge.entries()) {
    if (!dependentsById[parentId]) dependentsById[parentId] = [];
    dependentsById[parentId].push(childId);
  }

  const orderedBindings: MotionBinding[] = [];
  const emitted = new Set<string>();
  const visitTopo = (id: string) => {
    if (emitted.has(id)) return;
    const parentId = validParentEdge.get(id);
    if (parentId && !emitted.has(parentId)) {
      visitTopo(parentId);
    }
    const b = byId.get(id);
    if (b) {
      emitted.add(id);
      orderedBindings.push(b);
    }
  };
  for (const b of bindings) {
    visitTopo(b.id);
  }

  return {
    orderedBindings,
    effectiveTriggerById,
    dependentsById,
    issues,
  };
}

/**
 * Validates whether adding/updating `candidateBinding` would create a cycle or invalid dependency.
 */
export function validateAfterMotionCandidate(
  existingBindings: MotionBinding[],
  candidateBinding: MotionBinding
): MotionValidationIssue[] {
  const merged = [
    ...existingBindings.filter((b) => b.id !== candidateBinding.id),
    candidateBinding,
  ];
  const res = resolveMotionDependencies(merged);
  return res.issues.filter(
    (iss) =>
      iss.bindingId === candidateBinding.id || iss.relatedBindingId === candidateBinding.id
  );
}
