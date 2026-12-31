import { applyPatches, enablePatches, produceWithPatches, type Patch } from "immer";
import type { EditorDocumentSnapshot } from "@/types/editor";
import type { SelectedSubPart } from "./editorStore";

enablePatches();

export type CommandSource = "manual" | "shortcut" | "inspector" | "ai" | "system";

export interface SelectionSnapshot {
  selectedSectionId: string | null;
  selectedElementIds: string[];
  selectedSubPart: SelectedSubPart | null;
  cornerEditMode: boolean;
}

export interface EditorTransaction {
  id: string;
  label: string;
  source: CommandSource;
  timestamp: number;
  forwardPatches: Patch[];
  inversePatches: Patch[];
  selectionBefore: SelectionSnapshot;
  selectionAfter: SelectionSnapshot;
}

export interface ActiveTransactionSession {
  label: string;
  source: CommandSource;
  baseDoc: EditorDocumentSnapshot;
  selectionBefore: SelectionSnapshot;
}

let txUid = 1;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

/**
 * Recursively reconciles an Immer draft against a target plain-JSON value so
 * Immer emits minimal leaf-level RFC 6902 patches rather than replacing the
 * entire root document on every edit.
 */
function reconcileDraftValue(draft: Record<string, unknown>, target: Record<string, unknown>): void {
  const targetKeys = new Set(Object.keys(target));

  for (const existingKey of Object.keys(draft)) {
    if (!targetKeys.has(existingKey)) {
      delete draft[existingKey];
    }
  }

  for (const key of targetKeys) {
    const nextVal = target[key];
    const curVal = draft[key];

    if (Object.is(curVal, nextVal)) continue;

    if (isPlainRecord(curVal) && isPlainRecord(nextVal)) {
      reconcileDraftValue(curVal, nextVal);
    } else if (Array.isArray(curVal) && Array.isArray(nextVal)) {
      reconcileDraftArray(curVal, nextVal);
    } else {
      draft[key] =
        nextVal === undefined ? undefined : (JSON.parse(JSON.stringify(nextVal)) as unknown);
    }
  }
}

function reconcileDraftArray(draft: unknown[], target: unknown[]): void {
  const minLen = Math.min(draft.length, target.length);
  for (let i = 0; i < minLen; i += 1) {
    const curVal = draft[i];
    const nextVal = target[i];
    if (Object.is(curVal, nextVal)) continue;
    if (isPlainRecord(curVal) && isPlainRecord(nextVal)) {
      reconcileDraftValue(curVal, nextVal);
    } else if (Array.isArray(curVal) && Array.isArray(nextVal)) {
      reconcileDraftArray(curVal, nextVal);
    } else {
      draft[i] =
        nextVal === undefined ? undefined : (JSON.parse(JSON.stringify(nextVal)) as unknown);
    }
  }
  if (draft.length > target.length) {
    draft.splice(target.length, draft.length - target.length);
  } else if (target.length > draft.length) {
    for (let i = draft.length; i < target.length; i += 1) {
      const nextVal = target[i];
      draft.push(
        nextVal === undefined ? undefined : (JSON.parse(JSON.stringify(nextVal)) as unknown)
      );
    }
  }
}

/**
 * Computes compact RFC 6902 forward and inverse patches transforming `beforeDoc` -> `afterDoc`.
 */
export function computeDocumentPatches(
  beforeDoc: EditorDocumentSnapshot,
  afterDoc: EditorDocumentSnapshot
): {
  nextDoc: EditorDocumentSnapshot;
  forwardPatches: Patch[];
  inversePatches: Patch[];
} {
  const [nextDoc, forwardPatches, inversePatches] = produceWithPatches(beforeDoc, (draft) => {
    reconcileDraftValue(
      draft as unknown as Record<string, unknown>,
      afterDoc as unknown as Record<string, unknown>
    );
  });
  return { nextDoc, forwardPatches, inversePatches };
}

/**
 * Applies a sequence of Immer patches to a document snapshot immutably.
 */
export function applyDocumentPatches(
  currentDoc: EditorDocumentSnapshot,
  patches: Patch[]
): EditorDocumentSnapshot {
  if (patches.length === 0) return currentDoc;
  return applyPatches(currentDoc, patches);
}

/**
 * Creates an immutable EditorTransaction record.
 */
export function createEditorTransaction(params: {
  label: string;
  source: CommandSource;
  forwardPatches: Patch[];
  inversePatches: Patch[];
  selectionBefore: SelectionSnapshot;
  selectionAfter: SelectionSnapshot;
}): EditorTransaction {
  return {
    id: `tx_${Date.now().toString(36)}_${txUid++}`,
    label: params.label,
    source: params.source,
    timestamp: Date.now(),
    forwardPatches: params.forwardPatches,
    inversePatches: params.inversePatches,
    selectionBefore: cloneSelectionSnapshot(params.selectionBefore),
    selectionAfter: cloneSelectionSnapshot(params.selectionAfter),
  };
}

export function cloneSelectionSnapshot(sel: SelectionSnapshot): SelectionSnapshot {
  return {
    selectedSectionId: sel.selectedSectionId,
    selectedElementIds: [...sel.selectedElementIds],
    selectedSubPart: sel.selectedSubPart ? { ...sel.selectedSubPart } : null,
    cornerEditMode: sel.cornerEditMode,
  };
}

/**
 * Ensures a restored selection snapshot never references a section or freeform element
 * that does not exist in the restored document.
 */
export function sanitizeSelectionForDocument(
  sel: SelectionSnapshot,
  doc: EditorDocumentSnapshot
): SelectionSnapshot {
  const sectionIds = new Set(doc.sections.map((s) => s.id));
  const freeIds = new Set(doc.freeElements.map((f) => f.id));

  const validSectionId =
    sel.selectedSectionId && sectionIds.has(sel.selectedSectionId) ? sel.selectedSectionId : null;

  const isElValid = (elId: string): boolean => {
    if (freeIds.has(elId)) return true;
    const sep = elId.indexOf("__");
    if (sep > 0) {
      return sectionIds.has(elId.slice(0, sep));
    }
    // Sidebar elements (`sb__...`) or static canvas nodes
    return elId.startsWith("sb__") || sectionIds.has(elId);
  };

  const validElIds = sel.selectedElementIds.filter(isElValid);
  const validSubPart =
    sel.selectedSubPart && isElValid(sel.selectedSubPart.elId)
      ? { ...sel.selectedSubPart }
      : null;

  return {
    selectedSectionId: validElIds.length > 0 ? null : validSectionId,
    selectedElementIds: validElIds,
    selectedSubPart: validSubPart,
    cornerEditMode: validElIds.length === 1 ? sel.cornerEditMode : false,
  };
}
