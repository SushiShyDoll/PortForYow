import { create } from "zustand";
import type { MeyuPose } from "@/components/common/MeyuMascot";
import { v2ToV1Snapshot, validateAndNormalizeDocument } from "@/domain/document/migrations";
import { evaluateMotionApplication } from "@/domain/motion/conflicts";
import {
  pruneMotionsForDeletedTargets,
  remapMotionsForClonedTargets,
  removeMotionBindingWithCleanup,
} from "@/domain/motion/lifecycle";
import {
  createEmptyMotionSlice,
  MotionBindingSchema,
  sanitizeMotionDocumentSlice,
} from "@/domain/motion/schema";
import {
  MAX_MOTION_BINDINGS,
  type AnimatableProperty,
  type MotionBinding,
  type MotionDocumentSlice,
  type MotionTargetType,
} from "@/domain/motion/types";
import {
  buildPortfolioByArchitecture,
  createSection,
  generateUniqueSectionId,
} from "@/features/editor/sectionFactory";
import {
  cloneSectionWithDescendantRemap,
  getSectionDisplayName,
  pruneDeletedSectionArtifacts,
} from "@/features/editor/sectionManager";
import { PALETTES } from "@/features/portfolios/palettes";
import { getTemplateById } from "@/features/portfolios/templateRegistry";
import { slugifyHandle } from "@/services/supabase/auth";
import {
  applyDocumentPatches,
  cloneSelectionSnapshot,
  computeDocumentPatches,
  createEditorTransaction,
  sanitizeSelectionForDocument,
  type ActiveTransactionSession,
  type CommandSource,
  type EditorTransaction,
  type SelectionSnapshot,
} from "./historyEngine";
import type {
  CornerKey,
  EditorDevice,
  EditorDocumentSnapshot,
  EditorMode,
  ElementGroup,
  ElementOverride,
  FreeElement,
  ResponsiveElementOverrides,
  SectionInstance,
  SidebarData,
  SurprisePrefs,
  ThemeConfig,
} from "@/types/editor";
import type { PortfolioMode, PortfolioRecord } from "@/types/supabase";
import type { PaletteKey } from "@/types/template";

export type LauncherScreen = "choices" | "templates" | "surprise";
export type DrawerPanel =
  | "sections"
  | "elements"
  | "icons"
  | "animate"
  | "style"
  | "templates"
  | "surprise";
export type CloudSyncStatus = "idle" | "dirty" | "saving" | "saved" | "error";

export type SubPartKind = "text" | "container" | "icon" | "heading" | "body";

export interface SelectedSubPart {
  nodeId: string;
  elId: string;
  part: SubPartKind;
  label: string;
}

export interface StudioToastAction {
  label: string;
  onAction: () => void;
}

export interface StudioToast {
  id: number;
  pose: MeyuPose;
  tone: "info" | "success" | "error";
  title: string;
  message: string;
  duration?: number;
  action?: StudioToastAction;
  /** Default true: dismissed automatically upon entering Preview mode */
  editorOnly?: boolean;
}

export interface SurpriseInput {
  firstName?: string;
  lastName?: string;
  role: string;
  color: PaletteKey;
  layout: string;
  design?: string;
  style?: string;
}

export interface DraggingMotionPayload {
  presetId: string;
  targetType: MotionTargetType;
  label: string;
}

export interface MotionPreviewRequest {
  targetId: string;
  targetType: "component" | "section";
  bindingIds?: string[];
  nonce: number;
}

export interface MotionScrubRequest {
  targetId: string;
  targetType: "component" | "section";
  bindingId: string;
  timeMs: number;
}

export interface PendingMotionConflict {
  targetId: string;
  targetType: "component" | "section";
  targetLabel: string;
  candidate: MotionBinding;
  legacyBindingToMaterialize?: MotionBinding | null;
  conflictingBindingIds: string[];
  conflictingProperties: AnimatableProperty[];
  conflictingNames: string[];
  canPlayAfter: boolean;
  playAfterBindingId: string | null;
}

export type MotionLibraryTargetFilter = "all" | "component" | "section" | "asset";

const RECENT_MOTIONS_STORAGE_KEY = "pf_recent_motions_v1";

function loadRecentMotions(): string[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) return [];
    const raw = window.localStorage.getItem(RECENT_MOTIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, 4);
  } catch {
    return [];
  }
}

function saveRecentMotions(ids: string[]): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(RECENT_MOTIONS_STORAGE_KEY, JSON.stringify(ids.slice(0, 4)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function stripLegacyAnimForTarget(
  overrides: ResponsiveElementOverrides,
  targetId: string
): { changed: boolean; next: ResponsiveElementOverrides } {
  const hasDesk = Boolean(overrides.desktop?.[targetId]?.anim);
  const hasMob = Boolean(overrides.mobile?.[targetId]?.anim);
  if (!hasDesk && !hasMob) return { changed: false, next: overrides };

  const stripMap = (map: Record<string, ElementOverride>) => {
    const cur = map[targetId];
    if (!cur || !cur.anim) return map;
    const copy: ElementOverride = { ...cur };
    delete copy.anim;
    const nextMap = { ...map };
    if (Object.keys(copy).length === 0) delete nextMap[targetId];
    else nextMap[targetId] = copy;
    return nextMap;
  };

  return {
    changed: true,
    next: {
      desktop: hasDesk ? stripMap(overrides.desktop) : overrides.desktop,
      mobile: hasMob ? stripMap(overrides.mobile) : overrides.mobile,
    },
  };
}

function isTargetLockedInState(
  s: Pick<EditorStoreState, "device" | "elementOverrides" | "sections">,
  targetId: string,
  targetType: "component" | "section"
): boolean {
  if (targetType === "section") {
    return Boolean(s.sections.find((sec) => sec.id === targetId)?.data?.locked);
  }
  return isElementLockedInState(s, targetId);
}

const MAX_HISTORY = 100;

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function captureSelectionFromState(s: {
  selectedSectionId: string | null;
  selectedElementIds: string[];
  selectedSubPart: SelectedSubPart | null;
  cornerEditMode: boolean;
}): SelectionSnapshot {
  return {
    selectedSectionId: s.selectedSectionId,
    selectedElementIds: [...s.selectedElementIds],
    selectedSubPart: s.selectedSubPart ? { ...s.selectedSubPart } : null,
    cornerEditMode: s.cornerEditMode,
  };
}

function isElementLockedInState(
  s: Pick<EditorStoreState, "device" | "elementOverrides" | "sections">,
  elId: string
): boolean {
  if (typeof elId !== "string" || !elId) return false;
  if (s.elementOverrides[s.device]?.[elId]?.locked) return true;
  const sepIdx = elId.indexOf("__");
  if (sepIdx > 0) {
    const secId = elId.slice(0, sepIdx);
    const sec = s.sections.find((secItem) => secItem.id === secId);
    if (sec?.data?.locked) return true;
  }
  return false;
}

const DEFAULT_THEME: ThemeConfig = {
  shell: "standard",
  bg: "#111111",
  surface: "#1A1A1A",
  text: "#E8E8E8",
  muted: "#999999",
  accent: "#E5E2DF",
  firstName: "#8F8A85",
  font: "editorial",
  headingFont: "",
  bodyFont: "",
  surfaceStyle: "hairline",
  headingStyle: "clean",
  radius: "20px",
};

const DEFAULT_SIDEBAR: SidebarData = {
  monogram: "A",
  name: "Alex Rivera",
  role: "SOFTWARE ENGINEER",
  bio: "I build fast web apps, thoughtful UI architecture, and reliable developer tools.",
  availability: "Open to opportunities",
  socials: ["GH", "IN", "DR", "✉"],
};

const DEFAULT_SURPRISE_PREFS: SurprisePrefs = {
  role: "designer",
  color: "atelier",
  layout: "gallery-deck",
  design: "hairline",
  style: "atelier",
  firstName: "Alex",
  lastName: "Rivera",
};

export interface EditorStoreState {
  // Document State
  mode: PortfolioMode | string;
  modeLabel: string;
  title: string;
  handle: string;
  paletteKey: PaletteKey | string;
  theme: ThemeConfig;
  sidebarData: SidebarData;
  sections: SectionInstance[];
  freeElements: FreeElement[];
  elementOverrides: ResponsiveElementOverrides;
  richTextMap: Record<string, string>;
  inlineTextMap: Record<string, string>;
  groups: ElementGroup[];
  surprisePrefs: SurprisePrefs;
  motions: MotionDocumentSlice;

  // UI & Viewport State
  device: EditorDevice;
  editMode: EditorMode;
  continuousMotionPaused: boolean;
  draggingMotionPreset: DraggingMotionPayload | null;
  motionPreviewRequest: MotionPreviewRequest | null;
  motionScrubRequest: MotionScrubRequest | null;
  pendingMotionConflict: PendingMotionConflict | null;
  copiedMotions: MotionBinding[] | null;
  recentMotionPresetIds: string[];
  motionLibraryTargetFilter: MotionLibraryTargetFilter;
  selectedMotionBindingId: string | null;
  pickingMotionOriginBindingId: string | null;
  isEmbed: boolean;
  launcherOpen: boolean;
  launcherScreen: LauncherScreen;
  activeDrawerPanel: DrawerPanel;
  touchSelectMode: boolean;
  publishModalOpen: boolean;
  shortcutsModalOpen: boolean;
  toast: StudioToast | null;

  // Unified Selection State (replaces split state.selectedId / state.selectedSectionId)
  selectedSectionId: string | null;
  selectedElementIds: string[];
  selectedSubPart: SelectedSubPart | null;
  inspectorFocusTarget: {
    section: "colors" | "text" | "icon" | "position" | "corners" | "motion";
    nonce: number;
  } | null;
  copiedStyle: Partial<ElementOverride> | null;
  cornerEditMode: boolean;
  activeCorner: CornerKey;

  // Patch-Based History & Atomic Transaction State (Immer RFC 6902 patches)
  undoStack: EditorTransaction[];
  redoStack: EditorTransaction[];
  lastCommittedDoc: EditorDocumentSnapshot | null;
  lastCommittedSelection: SelectionSnapshot;
  activeTransaction: ActiveTransactionSession | null;
  documentRevision: number;
  /** Derived cursor compatibility (`undoStack.length` when initialized, `-1` before baseline) */
  historyIndex: number;

  // Cloud Sync State
  activePortfolioId: string | null;
  activeRecord: PortfolioRecord | null;
  syncStatus: CloudSyncStatus;

  // Core Snapshot / History / Transaction Actions
  serializeSnapshot: () => EditorDocumentSnapshot;
  recordHistory: (label?: string, source?: CommandSource) => void;
  beginTransaction: (label?: string, source?: CommandSource) => void;
  commitTransaction: (label?: string, source?: CommandSource) => boolean;
  cancelTransaction: () => boolean;
  undo: () => boolean;
  redo: () => boolean;

  // Document Lifecycle Actions
  startFromBlank: () => void;
  applyTemplate: (templateId: string, opts?: { preserveTitleHandle?: boolean }) => boolean;
  generateSurprisePortfolio: (prefs: SurpriseInput) => void;
  hydrateFromRecord: (record: Partial<PortfolioRecord>) => void;

  // Theme & Metadata Actions
  applyPalette: (key: PaletteKey | string) => void;
  updateTheme: (patch: Partial<ThemeConfig>, record?: boolean) => void;
  setTitle: (title: string) => void;
  setHandle: (handle: string) => void;
  setModeBadge: (mode: PortfolioMode | string, label: string) => void;
  updateSidebarData: (patch: Partial<SidebarData>) => void;
  setSurprisePrefs: (patch: Partial<SurprisePrefs>) => void;

  // Section Actions
  addSection: (type: string, overrides?: Record<string, unknown>, atIndex?: number) => SectionInstance;
  deleteSection: (id: string) => boolean;
  moveSection: (id: string, delta: number) => boolean;
  moveSectionUp: (id: string) => boolean;
  moveSectionDown: (id: string) => boolean;
  duplicateSection: (id: string) => SectionInstance | null;
  renameSection: (id: string, name: string, record?: boolean) => boolean;
  resetSectionStyles: (id: string) => boolean;
  reorderSectionTo: (id: string, targetIndex: number) => void;
  updateSectionData: (id: string, patch: Record<string, unknown>, record?: boolean) => void;
  setSectionSpan: (id: string, colSpan: number) => void;
  addSplitRowPreset: (leftType: string, rightType: string, leftSpan?: number, rightSpan?: number) => void;

  // Freeform Element & Override Actions
  addFreeElement: (element: FreeElement) => void;
  updateFreeElement: (id: string, patch: Partial<FreeElement>, record?: boolean) => void;
  deleteFreeElement: (id: string) => void;
  setElementOverride: (elId: string, patch: Partial<ElementOverride>, record?: boolean) => void;
  clearElementOverrides: (elId: string) => void;
  setInlineText: (key: string, value: string, isRich?: boolean) => void;
  setGroups: (groups: ElementGroup[]) => void;

  // Motion Binding Actions (Phase 5)
  addMotionBinding: (binding: MotionBinding, record?: boolean) => boolean;
  updateMotionBinding: (id: string, patch: Partial<MotionBinding>, record?: boolean) => boolean;
  removeMotionBinding: (id: string, legacyTargetId?: string) => boolean;
  removeMotionsForTarget: (targetId: string) => void;
  materializeLegacyMotion: (
    targetId: string,
    canonicalBinding: MotionBinding,
    record?: boolean
  ) => boolean;
  applyMotionBindingToTarget: (params: {
    targetId: string;
    targetType: "component" | "section";
    candidate: MotionBinding;
    existingLegacyBinding?: MotionBinding | null;
    targetLabel?: string;
    resolution?: "smart" | "check" | "stack" | "replace" | "after";
    selectTarget?: boolean;
    preview?: boolean;
  }) => "applied" | "replaced" | "selected-existing" | "conflict" | "locked" | "invalid";
  resolvePendingMotionConflict: (choice: "stack" | "replace" | "after" | "cancel") => void;
  setSelectedMotionBindingId: (id: string | null) => void;
  reorderMotionBinding: (targetId: string, bindingId: string, delta: -1 | 1) => boolean;
  duplicateMotionBinding: (bindingId: string, fallbackBinding?: MotionBinding | null) => MotionBinding | null;
  copyMotionBinding: (bindingId: string, fallbackBinding?: MotionBinding | null) => boolean;
  copyMotionsForTarget: (targetId: string, fallbackBindings?: MotionBinding[]) => boolean;
  pasteMotionsToTarget: (params: {
    targetId: string;
    targetType: "component" | "section";
    existingLegacyBinding?: MotionBinding | null;
    targetLabel?: string;
  }) => "applied" | "replaced" | "selected-existing" | "conflict" | "locked" | "empty" | "invalid";
  setContinuousMotionPaused: (paused: boolean) => void;
  setDraggingMotionPreset: (payload: DraggingMotionPayload | null) => void;
  requestMotionPreview: (req: Omit<MotionPreviewRequest, "nonce">) => void;
  clearMotionPreview: () => void;
  setMotionScrubRequest: (req: MotionScrubRequest | null) => void;
  clearMotionScrub: () => void;
  setMotionLibraryTargetFilter: (filter: MotionLibraryTargetFilter) => void;
  setPickingMotionOriginBindingId: (bindingId: string | null) => void;
  recordRecentMotionPreset: (presetId: string) => void;

  // Atomic Multi-Selection Actions (Single Undo Step)
  deleteSelectedElements: () => void;
  duplicateSelectedElements: () => void;
  nudgeSelectedElements: (dx: number, dy: number) => void;
  commitBatchMove: (
    moves: Array<{ id: string; isFree: boolean; x: number; y: number; cx?: number }>
  ) => void;
  toggleLockSelectedElements: () => void;
  toggleGroupSelectedElements: () => void;
  focusInspectorSection: (
    section: "colors" | "text" | "icon" | "position" | "corners" | "motion"
  ) => void;
  setCopiedStyle: (style: Partial<ElementOverride> | null) => void;
  setCornerEditMode: (enabled: boolean) => void;
  setActiveCorner: (corner: CornerKey) => void;

  // Selection & UI Actions
  selectSection: (id: string | null) => void;
  selectElements: (ids: string[]) => void;
  selectSubPart: (subPart: SelectedSubPart | null) => void;
  clearSelection: () => void;
  setDevice: (device: EditorDevice) => void;
  setEditMode: (mode: EditorMode) => void;
  setIsEmbed: (isEmbed: boolean) => void;
  openLauncher: (screen?: LauncherScreen) => void;
  closeLauncher: () => void;
  setActiveDrawerPanel: (panel: DrawerPanel) => void;
  setTouchSelectMode: (enabled: boolean) => void;
  setPublishModalOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  showToast: (toast: Omit<StudioToast, "id">) => void;
  dismissToast: () => void;

  // Cloud State Actions
  setCloudRecord: (record: PortfolioRecord | null) => void;
  setActivePortfolioId: (id: string | null) => void;
  setSyncStatus: (status: CloudSyncStatus) => void;
}

function buildSnapshotFromState(s: EditorStoreState): EditorDocumentSnapshot {
  return {
    mode: s.mode,
    title: s.title.trim() || "My Personal Portfolio",
    handle: s.handle.trim() || "your-name",
    paletteKey: s.paletteKey,
    theme: deepClone(s.theme),
    sidebarData: deepClone(s.sidebarData),
    sections: deepClone(s.sections),
    freeElements: deepClone(s.freeElements),
    elementOverrides: deepClone(s.elementOverrides),
    richTextMap: deepClone(s.richTextMap),
    inlineTextMap: deepClone(s.inlineTextMap),
    groups: deepClone(s.groups),
    surprisePrefs: deepClone(s.surprisePrefs),
    ...(s.motions.bindings.length > 0 ? { motions: deepClone(s.motions) } : {}),
  };
}

let toastUid = 1;

export const useEditorStore = create<EditorStoreState>((set, get) => ({
  mode: "blank",
  modeLabel: "Blank Page",
  title: "My Personal Portfolio",
  handle: "your-name",
  paletteKey: "noir",
  theme: deepClone(DEFAULT_THEME),
  sidebarData: deepClone(DEFAULT_SIDEBAR),
  sections: [],
  freeElements: [],
  elementOverrides: { desktop: {}, mobile: {} },
  richTextMap: {},
  inlineTextMap: {},
  groups: [],
  surprisePrefs: deepClone(DEFAULT_SURPRISE_PREFS),
  motions: createEmptyMotionSlice(),

  device: "desktop",
  editMode: "edit",
  continuousMotionPaused: false,
  draggingMotionPreset: null,
  motionPreviewRequest: null,
  motionScrubRequest: null,
  pendingMotionConflict: null,
  copiedMotions: null,
  recentMotionPresetIds: loadRecentMotions(),
  motionLibraryTargetFilter: "all",
  selectedMotionBindingId: null,
  pickingMotionOriginBindingId: null,
  isEmbed: false,
  launcherOpen: true,
  launcherScreen: "choices",
  activeDrawerPanel: "sections",
  touchSelectMode: false,
  publishModalOpen: false,
  shortcutsModalOpen: false,
  toast: null,

  selectedSectionId: null,
  selectedElementIds: [],
  selectedSubPart: null,
  inspectorFocusTarget: null,
  copiedStyle: null,
  cornerEditMode: false,
  activeCorner: "topLeft",

  undoStack: [],
  redoStack: [],
  lastCommittedDoc: null,
  lastCommittedSelection: {
    selectedSectionId: null,
    selectedElementIds: [],
    selectedSubPart: null,
    cornerEditMode: false,
  },
  activeTransaction: null,
  documentRevision: 0,
  historyIndex: -1,

  activePortfolioId: null,
  activeRecord: null,
  syncStatus: "idle",

  serializeSnapshot: () => buildSnapshotFromState(get()),

  beginTransaction: (label = "Edit", source = "manual") => {
    const s = get();
    // Nested beginTransaction calls stay within the outer atomic transaction
    if (s.activeTransaction) return;
    const baseDoc = buildSnapshotFromState(s);
    const selectionBefore = captureSelectionFromState(s);
    set({
      lastCommittedDoc: s.lastCommittedDoc ?? baseDoc,
      lastCommittedSelection: selectionBefore,
      activeTransaction: {
        label,
        source,
        baseDoc,
        selectionBefore,
      },
      historyIndex: s.historyIndex < 0 ? 0 : s.historyIndex,
    });
  },

  commitTransaction: (label, source) => {
    const s = get();
    const tx = s.activeTransaction;
    if (!tx) return false;

    const afterDoc = buildSnapshotFromState(s);
    const selectionAfter = captureSelectionFromState(s);
    const { nextDoc, forwardPatches, inversePatches } = computeDocumentPatches(tx.baseDoc, afterDoc);

    if (forwardPatches.length === 0) {
      set({
        activeTransaction: null,
        lastCommittedSelection: selectionAfter,
      });
      return false;
    }

    const entry = createEditorTransaction({
      label: label ?? tx.label,
      source: source ?? tx.source,
      forwardPatches,
      inversePatches,
      selectionBefore: tx.selectionBefore,
      selectionAfter,
    });

    const nextUndo =
      s.undoStack.length >= MAX_HISTORY
        ? [...s.undoStack.slice(s.undoStack.length - MAX_HISTORY + 1), entry]
        : [...s.undoStack, entry];

    set({
      undoStack: nextUndo,
      redoStack: [],
      lastCommittedDoc: nextDoc,
      lastCommittedSelection: cloneSelectionSnapshot(selectionAfter),
      activeTransaction: null,
      historyIndex: nextUndo.length,
      documentRevision: s.documentRevision + 1,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    return true;
  },

  cancelTransaction: () => {
    const s = get();
    const tx = s.activeTransaction;
    if (!tx) return false;

    const restoredDoc = deepClone(tx.baseDoc);
    const restoredSel = sanitizeSelectionForDocument(tx.selectionBefore, restoredDoc);

    set({
      ...restoredDoc,
      motions: restoredDoc.motions ? deepClone(restoredDoc.motions) : createEmptyMotionSlice(),
      selectedSectionId: restoredSel.selectedSectionId,
      selectedElementIds: restoredSel.selectedElementIds,
      selectedSubPart: restoredSel.selectedSubPart,
      cornerEditMode: restoredSel.cornerEditMode,
      lastCommittedSelection: restoredSel,
      activeTransaction: null,
    });
    return true;
  },

  recordHistory: (label = "Edit", source = "manual") => {
    const s = get();
    // Defer intermediate ticks while a continuous or batched transaction is open
    if (s.activeTransaction) return;

    const currentDoc = buildSnapshotFromState(s);
    const selectionAfter = captureSelectionFromState(s);

    if (!s.lastCommittedDoc) {
      set({
        lastCommittedDoc: currentDoc,
        lastCommittedSelection: cloneSelectionSnapshot(selectionAfter),
        historyIndex: 0,
      });
      return;
    }

    const { nextDoc, forwardPatches, inversePatches } = computeDocumentPatches(
      s.lastCommittedDoc,
      currentDoc
    );
    if (forwardPatches.length === 0) return;

    const entry = createEditorTransaction({
      label,
      source,
      forwardPatches,
      inversePatches,
      selectionBefore: s.lastCommittedSelection,
      selectionAfter,
    });

    const nextUndo =
      s.undoStack.length >= MAX_HISTORY
        ? [...s.undoStack.slice(s.undoStack.length - MAX_HISTORY + 1), entry]
        : [...s.undoStack, entry];

    set({
      undoStack: nextUndo,
      redoStack: [],
      lastCommittedDoc: nextDoc,
      lastCommittedSelection: cloneSelectionSnapshot(selectionAfter),
      historyIndex: nextUndo.length,
      documentRevision: s.documentRevision + 1,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
  },

  undo: () => {
    const s = get();
    // If an uncommitted drag/scrub is open, cancel it cleanly before undoing
    if (s.activeTransaction) {
      get().cancelTransaction();
      return true;
    }
    if (s.undoStack.length === 0 || !s.lastCommittedDoc) return false;

    const tx = s.undoStack[s.undoStack.length - 1];
    const nextUndo = s.undoStack.slice(0, -1);
    const nextRedo = [...s.redoStack, tx];
    const restoredDoc = applyDocumentPatches(s.lastCommittedDoc, tx.inversePatches);
    const restoredSel = sanitizeSelectionForDocument(tx.selectionBefore, restoredDoc);

    // Atomic single-commit restoration across document, selection, and history stacks
    set({
      ...deepClone(restoredDoc),
      motions: restoredDoc.motions ? deepClone(restoredDoc.motions) : createEmptyMotionSlice(),
      selectedSectionId: restoredSel.selectedSectionId,
      selectedElementIds: restoredSel.selectedElementIds,
      selectedSubPart: restoredSel.selectedSubPart,
      cornerEditMode: restoredSel.cornerEditMode,
      undoStack: nextUndo,
      redoStack: nextRedo,
      lastCommittedDoc: restoredDoc,
      lastCommittedSelection: restoredSel,
      historyIndex: nextUndo.length,
      documentRevision: s.documentRevision + 1,
      syncStatus: "dirty",
    });
    return true;
  },

  redo: () => {
    const s = get();
    if (s.activeTransaction || s.redoStack.length === 0 || !s.lastCommittedDoc) return false;

    const tx = s.redoStack[s.redoStack.length - 1];
    const nextRedo = s.redoStack.slice(0, -1);
    const nextUndo = [...s.undoStack, tx];
    const restoredDoc = applyDocumentPatches(s.lastCommittedDoc, tx.forwardPatches);
    const restoredSel = sanitizeSelectionForDocument(tx.selectionAfter, restoredDoc);

    // Atomic single-commit replay across document, selection, and history stacks
    set({
      ...deepClone(restoredDoc),
      motions: restoredDoc.motions ? deepClone(restoredDoc.motions) : createEmptyMotionSlice(),
      selectedSectionId: restoredSel.selectedSectionId,
      selectedElementIds: restoredSel.selectedElementIds,
      selectedSubPart: restoredSel.selectedSubPart,
      cornerEditMode: restoredSel.cornerEditMode,
      undoStack: nextUndo,
      redoStack: nextRedo,
      lastCommittedDoc: restoredDoc,
      lastCommittedSelection: restoredSel,
      historyIndex: nextUndo.length,
      documentRevision: s.documentRevision + 1,
      syncStatus: "dirty",
    });
    return true;
  },

  startFromBlank: () => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    const pal = PALETTES.atelier;
    set({
      mode: "blank",
      modeLabel: "Blank Page",
      paletteKey: "atelier",
      theme: {
        shell: "standard",
        bg: pal.bg,
        surface: pal.surface,
        text: pal.text,
        muted: pal.muted,
        accent: pal.accent,
        firstName: pal.firstName,
        font: "atelier",
        headingFont: "",
        bodyFont: "",
        surfaceStyle: "hairline",
        headingStyle: "clean",
        radius: "20px",
      },
      sections: [],
      freeElements: [],
      elementOverrides: { desktop: {}, mobile: {} },
      richTextMap: {},
      inlineTextMap: {},
      groups: [],
      motions: createEmptyMotionSlice(),
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      activeDrawerPanel: "sections",
      launcherOpen: false,
    });
    get().recordHistory();
  },

  applyTemplate: (templateId, opts) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    const tpl = getTemplateById(templateId);
    if (!tpl) return false;

    const pal = PALETTES[tpl.paletteKey] ?? PALETTES.noir;
    const p = tpl.persona;
    const built = buildPortfolioByArchitecture(tpl.arch, p.firstName, p.lastName, p.roleKey, p);
    const prev = get();

    set({
      mode: "template",
      modeLabel: tpl.name,
      paletteKey: tpl.paletteKey,
      title: opts?.preserveTitleHandle ? prev.title : `${p.firstName} ${p.lastName} — ${tpl.name}`,
      handle: opts?.preserveTitleHandle ? prev.handle : p.handle || prev.handle,
      theme: {
        shell: built.shell,
        bg: pal.bg,
        surface: pal.surface,
        text: pal.text,
        muted: pal.muted,
        accent: pal.accent,
        firstName: pal.firstName,
        font: tpl.font,
        headingFont: tpl.headingFont || "",
        bodyFont: tpl.bodyFont || "",
        surfaceStyle: tpl.surface,
        headingStyle: tpl.headingStyle || "clean",
        radius: tpl.radius,
      },
      sidebarData: built.sidebarData,
      sections: built.sections,
      freeElements: [],
      elementOverrides: { desktop: {}, mobile: {} },
      richTextMap: {},
      inlineTextMap: {},
      groups: [],
      motions: createEmptyMotionSlice(),
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      launcherOpen: false,
    });
    get().recordHistory();
    return true;
  },

  generateSurprisePortfolio: (prefs) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    const pal = PALETTES[prefs.color] ?? PALETTES.atelier;
    const styleMap: Record<string, { font: string; radius: string }> = {
      editorial: { font: "editorial", radius: "20px" },
      atelier: { font: "atelier", radius: "24px" },
      tech: { font: "tech", radius: "10px" },
    };
    const styleCfg = styleMap[prefs.style || "editorial"] ?? styleMap.editorial;
    const first = (prefs.firstName || "Alex").trim() || "Alex";
    const last = (prefs.lastName || "Rivera").trim() || "Rivera";
    const slug = slugifyHandle(`${first}-${last}`, "my-portfolio");
    const built = buildPortfolioByArchitecture(prefs.layout, first, last, prefs.role, null);

    set({
      mode: "surprise",
      modeLabel: `Surprise • ${prefs.layout}`,
      paletteKey: prefs.color,
      title: `${first} ${last} — Portfolio`,
      handle: slug,
      surprisePrefs: { ...get().surprisePrefs, ...prefs },
      theme: {
        shell: built.shell,
        bg: pal.bg,
        surface: pal.surface,
        text: pal.text,
        muted: pal.muted,
        accent: pal.accent,
        firstName: pal.firstName,
        font: styleCfg.font,
        headingFont: "",
        bodyFont: "",
        surfaceStyle: prefs.layout === "liquid-glass" ? "glass" : prefs.design || "hairline",
        headingStyle:
          prefs.layout === "gallery-deck"
            ? "gallery"
            : prefs.layout === "broadsheet" ||
                prefs.layout === "swiss-index" ||
                prefs.layout === "retro-os"
              ? "ruled"
              : "clean",
        radius: prefs.design === "brutal" ? "8px" : styleCfg.radius,
      },
      sidebarData: built.sidebarData,
      sections: built.sections,
      freeElements: [],
      elementOverrides: { desktop: {}, mobile: {} },
      richTextMap: {},
      inlineTextMap: {},
      groups: [],
      motions: createEmptyMotionSlice(),
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      launcherOpen: false,
    });
    get().recordHistory();
  },

  hydrateFromRecord: (record) => {
    // Support both canonical V2 and legacy V1 payloads losslessly
    const rawData = record.data && typeof record.data === "object" ? record.data : {};
    const normalized = validateAndNormalizeDocument(rawData, {
      documentId: record.id || "draft_local",
      templateId: record.template_id ?? null,
      description: record.description ?? "",
    });
    const saved: Partial<EditorDocumentSnapshot> =
      normalized.ok && normalized.document
        ? v2ToV1Snapshot(normalized.document)
        : (rawData as Partial<EditorDocumentSnapshot>);
    const hasContent =
      (Array.isArray(saved.sections) && saved.sections.length > 0) ||
      (Array.isArray(saved.freeElements) && saved.freeElements.length > 0) ||
      Boolean(saved.theme);

    if (hasContent) {
      const pal =
        saved.paletteKey && saved.paletteKey in PALETTES
          ? PALETTES[saved.paletteKey as PaletteKey]
          : PALETTES.noir;
      const mergedTheme: ThemeConfig = {
        ...DEFAULT_THEME,
        bg: pal.bg,
        surface: pal.surface,
        text: pal.text,
        muted: pal.muted,
        accent: pal.accent,
        firstName: pal.firstName,
        ...(saved.theme ?? {}),
      };

      set({
        mode: saved.mode || record.mode || "blank",
        modeLabel: record.name || "Saved PortForYow",
        title: record.name || saved.title || "Untitled PortForYow",
        handle: record.handle || saved.handle || "my-portfolio",
        paletteKey: saved.paletteKey || "noir",
        theme: mergedTheme,
        sidebarData: { ...DEFAULT_SIDEBAR, ...(saved.sidebarData ?? {}) },
        sections: Array.isArray(saved.sections) ? deepClone(saved.sections) : [],
        freeElements: Array.isArray(saved.freeElements) ? deepClone(saved.freeElements) : [],
        elementOverrides: saved.elementOverrides
          ? deepClone(saved.elementOverrides)
          : { desktop: {}, mobile: {} },
        richTextMap: saved.richTextMap ? deepClone(saved.richTextMap) : {},
        inlineTextMap: saved.inlineTextMap ? deepClone(saved.inlineTextMap) : {},
        groups: Array.isArray(saved.groups) ? deepClone(saved.groups) : [],
        surprisePrefs: { ...DEFAULT_SURPRISE_PREFS, ...(saved.surprisePrefs ?? {}) },
        motions: sanitizeMotionDocumentSlice(saved.motions).slice,
        selectedSectionId: null,
        selectedElementIds: [],
        launcherOpen: false,
      });
    } else {
      get().startFromBlank();
      set((s) => ({
        title: record.name || saved.title || "Untitled PortForYow",
        handle: record.handle || saved.handle || "my-portfolio",
        theme: {
          ...s.theme,
          ...(record.theme_bg ? { bg: record.theme_bg } : {}),
          ...(record.theme_accent ? { accent: record.theme_accent } : {}),
          ...(record.theme_text ? { text: record.theme_text } : {}),
        },
      }));
    }

    const snap = buildSnapshotFromState(get());
    const sel = captureSelectionFromState(get());
    set({
      undoStack: [],
      redoStack: [],
      lastCommittedDoc: snap,
      lastCommittedSelection: sel,
      activeTransaction: null,
      historyIndex: 0,
      syncStatus: "saved",
    });
  },

  applyPalette: (key) => {
    const pal = PALETTES[key as PaletteKey];
    if (!pal) return;
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    set((s) => ({
      paletteKey: key,
      theme: {
        ...s.theme,
        bg: pal.bg,
        surface: pal.surface,
        text: pal.text,
        muted: pal.muted,
        accent: pal.accent,
        firstName: pal.firstName,
      },
    }));
    get().recordHistory();
  },

  updateTheme: (patch, record = true) => {
    if (record && !get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    set((s) => ({ theme: { ...s.theme, ...patch } }));
    if (record) get().recordHistory("Update Theme", "inspector");
  },

  setTitle: (title) =>
    set((s) => ({ title, syncStatus: "dirty", documentRevision: s.documentRevision + 1 })),
  setHandle: (handle) =>
    set((s) => ({ handle, syncStatus: "dirty", documentRevision: s.documentRevision + 1 })),
  setModeBadge: (mode, label) => set({ mode, modeLabel: label }),
  updateSidebarData: (patch) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    set((s) => ({ sidebarData: { ...s.sidebarData, ...patch } }));
    get().recordHistory("Update Sidebar", "manual");
  },
  setSurprisePrefs: (patch) => set((s) => ({ surprisePrefs: { ...s.surprisePrefs, ...patch } })),

  addSection: (type, overrides = {}, atIndex) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    const existingIds = get().sections.map((sec) => sec.id);
    const created = createSection(type, overrides);
    const newSec: SectionInstance = {
      ...created,
      id: existingIds.includes(created.id) ? generateUniqueSectionId(existingIds) : created.id,
    };
    set((s) => {
      const next = [...s.sections];
      if (typeof atIndex === "number" && atIndex >= 0 && atIndex <= next.length) {
        next.splice(atIndex, 0, newSec);
      } else if (type === "navbar" || type === "pill-nav") {
        next.unshift(newSec);
      } else {
        next.push(newSec);
      }
      return {
        sections: next,
        selectedSectionId: newSec.id,
        selectedElementIds: [],
        selectedSubPart: null,
      };
    });
    get().recordHistory();
    return newSec;
  },

  deleteSection: (id) => {
    const s = get();
    const target = s.sections.find((sec) => sec.id === id);
    if (!target) return false;
    if (target.data?.locked) return false;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const secName = getSectionDisplayName(target);
    const pruned = pruneDeletedSectionArtifacts(id, {
      elementOverrides: s.elementOverrides,
      inlineTextMap: s.inlineTextMap,
      richTextMap: s.richTextMap,
      groups: s.groups,
      selectedElementIds: s.selectedElementIds,
      selectedSubPart: s.selectedSubPart,
    });

    const nextMotions = pruneMotionsForDeletedTargets(s.motions, new Set<string>(), id);

    set({
      sections: s.sections.filter((sec) => sec.id !== id),
      elementOverrides: pruned.elementOverrides,
      inlineTextMap: pruned.inlineTextMap,
      richTextMap: pruned.richTextMap,
      groups: pruned.groups,
      motions: nextMotions,
      pendingMotionConflict:
        s.pendingMotionConflict?.targetId === id ? null : s.pendingMotionConflict,
      motionScrubRequest:
        s.motionScrubRequest?.targetId === id ? null : s.motionScrubRequest,
      selectedSectionId: s.selectedSectionId === id ? null : s.selectedSectionId,
      selectedElementIds: pruned.selectedElementIds,
      selectedSubPart: pruned.clearSubPart ? null : s.selectedSubPart,
    });
    get().recordHistory("Delete Section", "inspector");
    get().showToast({
      pose: "encouraging",
      tone: "info",
      title: "Section deleted",
      message: `Removed "${secName}" and its elements.`,
      duration: 5000,
      editorOnly: true,
      action: {
        label: "Undo",
        onAction: () => {
          get().undo();
        },
      },
    });
    return true;
  },

  moveSection: (id, delta) => {
    const s = get();
    const idx = s.sections.findIndex((sec) => sec.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= s.sections.length) return false;
    if (s.sections[idx]?.data?.locked) return false;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const next = [...s.sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    set({ sections: next });
    get().recordHistory();
    return true;
  },

  moveSectionUp: (id) => get().moveSection(id, -1),

  moveSectionDown: (id) => get().moveSection(id, 1),

  duplicateSection: (id) => {
    const s = get();
    const idx = s.sections.findIndex((sec) => sec.id === id);
    if (idx < 0) return null;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const cloned = cloneSectionWithDescendantRemap(s.sections[idx], s.sections, {
      elementOverrides: s.elementOverrides,
      inlineTextMap: s.inlineTextMap,
      richTextMap: s.richTextMap,
      groups: s.groups,
    });

    const nextSections = [...s.sections];
    nextSections.splice(idx + 1, 0, cloned.duplicate);

    const nextMotions = remapMotionsForClonedTargets(s.motions, new Map<string, string>(), {
      oldSecId: id,
      newSecId: cloned.duplicate.id,
    });

    set({
      sections: nextSections,
      elementOverrides: cloned.elementOverrides,
      inlineTextMap: cloned.inlineTextMap,
      richTextMap: cloned.richTextMap,
      groups: cloned.groups,
      motions: nextMotions,
      selectedSectionId: cloned.duplicate.id,
      selectedElementIds: [],
      selectedSubPart: null,
    });
    get().recordHistory();
    return cloned.duplicate;
  },

  renameSection: (id, name, record = true) => {
    const s = get();
    const target = s.sections.find((sec) => sec.id === id);
    if (!target || target.data?.locked) return false;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const trimmed = name.trim();
    set({
      sections: s.sections.map((sec) => {
        if (sec.id !== id) return sec;
        const nextSec: SectionInstance = { ...sec };
        if (trimmed) {
          nextSec.name = trimmed;
        } else {
          delete nextSec.name;
        }
        return nextSec;
      }),
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    if (record) get().recordHistory();
    return true;
  },

  resetSectionStyles: (id) => {
    const s = get();
    const target = s.sections.find((sec) => sec.id === id);
    if (!target || target.data?.locked) return false;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    set({
      sections: s.sections.map((sec) => {
        if (sec.id !== id) return sec;
        const nextData = { ...sec.data };
        delete nextData.bgColor;
        delete nextData.sectionBg;
        delete nextData.paddingY;
        delete nextData.paddingX;
        delete nextData.spacingBottom;
        delete nextData.contentAlign;
        delete nextData.desktopMaxWidth;
        delete nextData.mobileWidth;
        delete nextData.mobilePadding;
        delete nextData.hideOnDesktop;
        delete nextData.hideOnMobile;
        nextData.colSpan = 12;
        return { ...sec, data: nextData };
      }),
    });
    get().recordHistory();
    return true;
  },

  reorderSectionTo: (id, targetIndex) => {
    const s = get();
    const idx = s.sections.findIndex((sec) => sec.id === id);
    if (idx < 0 || s.sections[idx]?.data?.locked) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => {
      const curIdx = cur.sections.findIndex((sec) => sec.id === id);
      if (curIdx < 0) return cur;
      const next = [...cur.sections];
      const [moved] = next.splice(curIdx, 1);
      const clamped = Math.max(0, Math.min(next.length, targetIndex));
      next.splice(clamped, 0, moved);
      return { sections: next, selectedSectionId: id, selectedElementIds: [], selectedSubPart: null };
    });
    get().recordHistory();
  },

  updateSectionData: (id, patch, record = true) => {
    const s = get();
    const target = s.sections.find((sec) => sec.id === id);
    if (!target) return;
    // Block edits to locked sections unless explicitly unlocking (`locked: false` or `locked: undefined`)
    const isUnlocking = Object.prototype.hasOwnProperty.call(patch, "locked") && !patch.locked;
    if (target.data?.locked && !isUnlocking) return;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => ({
      sections: cur.sections.map((sec) => {
        if (sec.id !== id) return sec;
        const nextData = { ...sec.data, ...patch };
        for (const [k, v] of Object.entries(patch)) {
          if (v === undefined) delete nextData[k];
        }
        return { ...sec, data: nextData };
      }),
      syncStatus: cur.syncStatus === "saving" ? "saving" : "dirty",
    }));
    if (record) get().recordHistory();
  },

  setSectionSpan: (id, colSpan) => {
    get().updateSectionData(id, { colSpan }, true);
  },

  addSplitRowPreset: (leftType, rightType, leftSpan = 7, rightSpan = 5) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    const left = createSection(leftType, { colSpan: leftSpan });
    const right = createSection(rightType, { colSpan: rightSpan });
    set((s) => ({
      sections: [...s.sections, left, right],
      selectedSectionId: left.id,
      selectedElementIds: [],
    }));
    get().recordHistory();
  },

  addFreeElement: (element) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    set((s) => ({
      freeElements: [...s.freeElements, element],
      selectedElementIds: [element.id],
    }));
    get().recordHistory("Add Element", "manual");
  },

  updateFreeElement: (id, patch, record = true) => {
    const s = get();
    if (isElementLockedInState(s, id)) return;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => ({
      freeElements: cur.freeElements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    }));
    if (record) get().recordHistory("Update Element", "manual");
  },

  deleteFreeElement: (id) => {
    const s = get();
    if (isElementLockedInState(s, id)) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => ({
      freeElements: cur.freeElements.filter((el) => el.id !== id),
      motions: pruneMotionsForDeletedTargets(cur.motions, new Set([id])),
      selectedElementIds: cur.selectedElementIds.filter((x) => x !== id),
    }));
    get().recordHistory("Delete Element", "manual");
  },

  setElementOverride: (elId, patch, record = true) => {
    const s = get();
    // Respect locked elements/sections centrally, while still permitting explicit unlock (`locked: false`)
    if (isElementLockedInState(s, elId) && patch.locked !== false) return;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => {
      const dev = cur.device;
      const prevMap = cur.elementOverrides[dev] ?? {};
      const nextOv: ElementOverride = { ...(prevMap[elId] ?? {}), ...patch };
      return {
        elementOverrides: {
          ...cur.elementOverrides,
          [dev]: { ...prevMap, [elId]: nextOv },
        },
      };
    });
    if (record) get().recordHistory("Style Element", "inspector");
  },

  clearElementOverrides: (elId) => {
    const s = get();
    if (isElementLockedInState(s, elId)) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) => {
      const dev = cur.device;
      const nextMap = { ...(cur.elementOverrides[dev] ?? {}) };
      delete nextMap[elId];
      return {
        elementOverrides: { ...cur.elementOverrides, [dev]: nextMap },
      };
    });
    get().recordHistory("Reset Element Styles", "inspector");
  },

  setInlineText: (key, value, isRich = false) => {
    const s = get();
    if (isElementLockedInState(s, key)) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    set((cur) =>
      isRich
        ? { richTextMap: { ...cur.richTextMap, [key]: value } }
        : { inlineTextMap: { ...cur.inlineTextMap, [key]: value } }
    );
    get().recordHistory("Edit Text", "manual");
  },

  setGroups: (groups) => {
    if (!get().lastCommittedDoc) get().recordHistory("Baseline", "system");
    set({ groups });
    get().recordHistory("Update Groups", "manual");
  },

  addMotionBinding: (binding, record = true) => {
    const s = get();
    if (isElementLockedInState(s, binding.targetId)) return false;
    const parsed = MotionBindingSchema.safeParse(binding);
    if (!parsed.success) return false;
    const existingIdx = s.motions.bindings.findIndex((b) => b.id === parsed.data.id);
    if (existingIdx < 0 && s.motions.bindings.length >= MAX_MOTION_BINDINGS) return false;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const nextBindings =
      existingIdx >= 0
        ? s.motions.bindings.map((b, idx) => (idx === existingIdx ? deepClone(parsed.data) : b))
        : [...s.motions.bindings, deepClone(parsed.data)];

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    if (record) get().recordHistory("Add Motion", "inspector");
    return true;
  },

  updateMotionBinding: (id, patch, record = true) => {
    const s = get();
    const existing = s.motions.bindings.find((b) => b.id === id);
    if (!existing) return false;
    if (
      isTargetLockedInState(
        s,
        existing.targetId,
        existing.targetType === "section" ? "section" : "component"
      )
    ) {
      return false;
    }
    const candidate: MotionBinding = {
      ...deepClone(existing),
      ...deepClone(patch),
      id: existing.id,
      schemaVersion: existing.schemaVersion,
    };
    const parsed = MotionBindingSchema.safeParse(candidate);
    if (!parsed.success) return false;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    set({
      motions: {
        version: s.motions.version,
        bindings: s.motions.bindings.map((b) => (b.id === id ? deepClone(parsed.data) : b)),
      },
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    if (record) get().recordHistory("Update Motion", "inspector");
    return true;
  },

  removeMotionBinding: (id, legacyTargetId) => {
    const s = get();
    const existing = s.motions.bindings.find((b) => b.id === id);
    const targetId = existing?.targetId ?? legacyTargetId;
    if (!existing && !targetId) return false;
    if (
      targetId &&
      isTargetLockedInState(s, targetId, existing?.targetType === "section" ? "section" : "component")
    ) {
      return false;
    }

    const stripped = targetId
      ? stripLegacyAnimForTarget(s.elementOverrides, targetId)
      : { changed: false, next: s.elementOverrides };
    if (!existing && !stripped.changed) return false;

    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const nextMotions = existing ? removeMotionBindingWithCleanup(s.motions, id) : s.motions;
    set({
      motions: nextMotions,
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      pendingMotionConflict: null,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory("Remove Motion", "inspector");
    return true;
  },

  removeMotionsForTarget: (targetId) => {
    const s = get();
    const targetType = s.sections.some((sec) => sec.id === targetId) ? "section" : "component";
    if (isTargetLockedInState(s, targetId, targetType)) return;
    const hasCanonical = s.motions.bindings.some((b) => b.targetId === targetId);
    const stripped = stripLegacyAnimForTarget(s.elementOverrides, targetId);
    if (!hasCanonical && !stripped.changed) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const nextMotions = hasCanonical
      ? pruneMotionsForDeletedTargets(s.motions, new Set([targetId]))
      : s.motions;
    set({
      motions: nextMotions,
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      pendingMotionConflict: null,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory("Clear Motions", "inspector");
  },

  materializeLegacyMotion: (targetId, canonicalBinding, record = true) => {
    const s = get();
    const targetType = canonicalBinding.targetType === "section" ? "section" : "component";
    if (isTargetLockedInState(s, targetId, targetType)) return false;
    const parsed = MotionBindingSchema.safeParse(canonicalBinding);
    if (!parsed.success) return false;
    if (record && !s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const stripped = stripLegacyAnimForTarget(s.elementOverrides, targetId);
    const existingIdx = s.motions.bindings.findIndex((b) => b.id === parsed.data.id);
    if (existingIdx < 0 && s.motions.bindings.length >= MAX_MOTION_BINDINGS) return false;

    const nextBindings =
      existingIdx >= 0
        ? s.motions.bindings.map((b, idx) => (idx === existingIdx ? deepClone(parsed.data) : b))
        : [...s.motions.bindings, deepClone(parsed.data)];

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    if (record) get().recordHistory("Update Motion", "inspector");
    return true;
  },

  applyMotionBindingToTarget: ({
    targetId,
    targetType,
    candidate,
    existingLegacyBinding = null,
    targetLabel,
    resolution = "smart",
    selectTarget = true,
    preview = true,
  }) => {
    const s = get();
    if (isTargetLockedInState(s, targetId, targetType)) return "locked";

    const parsed = MotionBindingSchema.safeParse(candidate);
    if (!parsed.success) return "invalid";
    let safeCandidate = deepClone(parsed.data);

    const existingForTarget = s.motions.bindings.filter((b) => b.targetId === targetId);
    const effectiveExisting =
      existingForTarget.length === 0 && existingLegacyBinding
        ? [existingLegacyBinding]
        : existingForTarget;

    const evaluation = evaluateMotionApplication(effectiveExisting, safeCandidate, {
      allowDuplicatePreset: resolution === "stack" || resolution === "after",
    });
    const conflict = evaluation.conflict;

    // Rule C (Smart): Identical preset reapplied -> select existing instance instead of accidental duplicate
    if (resolution === "smart" && evaluation.decision === "select-existing" && evaluation.existingBindingId) {
      const nextSelectionPatch = selectTarget
        ? targetType === "section"
          ? {
              selectedSectionId: targetId,
              selectedElementIds: [] as string[],
              selectedSubPart: null,
              cornerEditMode: false,
            }
          : {
              selectedSectionId: null,
              selectedElementIds: [targetId],
              selectedSubPart: null,
              cornerEditMode: false,
            }
        : {};
      set({
        ...nextSelectionPatch,
        selectedMotionBindingId: evaluation.existingBindingId,
        pendingMotionConflict: null,
        inspectorFocusTarget: { section: "motion", nonce: Date.now() },
      });
      if (preview) {
        get().requestMotionPreview({
          targetId,
          targetType,
          bindingIds: [evaluation.existingBindingId],
        });
      }
      get().showToast({
        pose: "encouraging",
        tone: "info",
        title: "Already applied",
        message: `Selected existing "${safeCandidate.label || safeCandidate.presetId || "animation"}". Use Duplicate to add another copy.`,
        duration: 2400,
        editorOnly: true,
      });
      return "selected-existing";
    }

    // Rule F (Smart or explicit Check): Genuine conflict -> show compact plain-language contextual prompt
    if (
      (resolution === "check" && conflict.hasConflict) ||
      (resolution === "smart" && evaluation.decision === "conflict")
    ) {
      if (selectTarget) {
        if (targetType === "section") get().selectSection(targetId);
        else get().selectElements([targetId]);
      }
      set({
        pendingMotionConflict: {
          targetId,
          targetType,
          targetLabel: targetLabel || targetId,
          candidate: safeCandidate,
          legacyBindingToMaterialize:
            existingForTarget.length === 0 ? existingLegacyBinding : null,
          conflictingBindingIds: conflict.conflictingBindingIds,
          conflictingProperties: conflict.conflictingProperties,
          conflictingNames: conflict.conflictingNames,
          canPlayAfter: evaluation.canPlayAfter,
          playAfterBindingId: evaluation.playAfterBindingId,
        },
        inspectorFocusTarget: { section: "motion", nonce: Date.now() },
      });
      return "conflict";
    }

    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const stripped = stripLegacyAnimForTarget(s.elementOverrides, targetId);
    let nextBindings = [...s.motions.bindings];
    let didSmartReplaceEntrance = false;
    const replacedEntranceLabel = evaluation.replacedLabel || "previous entrance";

    // Rule D (Smart): Replace single primary entrance while preserving all unrelated motions
    const replaceIds =
      resolution === "smart" &&
      evaluation.decision === "replace-primary-entrance" &&
      evaluation.replacedBindingId
        ? [evaluation.replacedBindingId]
        : resolution === "replace"
          ? conflict.conflictingBindingIds
          : [];

    if (
      resolution === "smart" &&
      evaluation.decision === "replace-primary-entrance" &&
      evaluation.replacedBindingId
    ) {
      didSmartReplaceEntrance = true;
    }

    // If stacking or sequencing on top of a legacy `ov.anim`, materialize it so it is never lost or duplicated
    if (
      replaceIds.length === 0 &&
      existingForTarget.length === 0 &&
      existingLegacyBinding
    ) {
      const parsedLegacy = MotionBindingSchema.safeParse(existingLegacyBinding);
      if (parsedLegacy.success && nextBindings.length < MAX_MOTION_BINDINGS) {
        nextBindings.push(deepClone(parsedLegacy.data));
      }
    }

    if (replaceIds.length > 0) {
      const removeSet = new Set(replaceIds);
      nextBindings = nextBindings
        .filter((b) => !removeSet.has(b.id))
        .map((b) => {
          if (
            b.trigger.type === "afterMotion" &&
            b.trigger.afterMotionId &&
            removeSet.has(b.trigger.afterMotionId)
          ) {
            return {
              ...b,
              trigger: { type: "onEnterViewport" as const, threshold: 0.15, once: true },
            };
          }
          return b;
        });
    }

    // Rule F ("Play after current animation"): chain via afterMotion to the primary finite conflicting binding
    if (resolution === "after") {
      const chainParentId =
        evaluation.playAfterBindingId ??
        nextBindings.find(
          (b) =>
            b.targetId === targetId &&
            b.enabled &&
            b.trigger.type !== "loop" &&
            b.timing.iterations !== "infinite"
        )?.id;
      if (chainParentId) {
        safeCandidate = {
          ...safeCandidate,
          trigger: { type: "afterMotion", afterMotionId: chainParentId },
        };
      }
    }

    if (nextBindings.length >= MAX_MOTION_BINDINGS) return "invalid";
    nextBindings.push(safeCandidate);

    const nextSelectionPatch = selectTarget
      ? targetType === "section"
        ? {
            selectedSectionId: targetId,
            selectedElementIds: [] as string[],
            selectedSubPart: null,
            cornerEditMode: false,
          }
        : {
            selectedSectionId: null,
            selectedElementIds: [targetId],
            selectedSubPart: null,
            cornerEditMode: false,
          }
      : {};

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      ...nextSelectionPatch,
      selectedMotionBindingId: safeCandidate.id,
      pendingMotionConflict: null,
      inspectorFocusTarget: { section: "motion", nonce: Date.now() },
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory(
      replaceIds.length > 0
        ? "Replace Motion"
        : resolution === "after"
          ? "Sequence Motion"
          : "Apply Motion",
      "inspector"
    );

    if (safeCandidate.presetId) {
      get().recordRecentMotionPreset(safeCandidate.presetId);
    }
    if (preview) {
      get().requestMotionPreview({
        targetId,
        targetType,
        bindingIds: [safeCandidate.id],
      });
    }
    if (didSmartReplaceEntrance) {
      get().showToast({
        pose: "celebrating",
        tone: "info",
        title: "Entrance updated",
        message: `Replaced "${replacedEntranceLabel}" with "${safeCandidate.label || safeCandidate.presetId}".`,
        duration: 4200,
        editorOnly: true,
        action: {
          label: "Undo",
          onAction: () => {
            get().undo();
          },
        },
      });
      return "replaced";
    }
    return "applied";
  },

  resolvePendingMotionConflict: (choice) => {
    const pending = get().pendingMotionConflict;
    if (!pending) return;
    if (choice === "cancel") {
      set({ pendingMotionConflict: null });
      return;
    }
    get().applyMotionBindingToTarget({
      targetId: pending.targetId,
      targetType: pending.targetType,
      candidate: pending.candidate,
      existingLegacyBinding: pending.legacyBindingToMaterialize ?? null,
      targetLabel: pending.targetLabel,
      resolution: choice,
      selectTarget: true,
      preview: true,
    });
  },

  setSelectedMotionBindingId: (id) => set({ selectedMotionBindingId: id }),

  reorderMotionBinding: (targetId, bindingId, delta) => {
    const s = get();
    const targetType = s.sections.some((sec) => sec.id === targetId) ? "section" : "component";
    if (isTargetLockedInState(s, targetId, targetType)) return false;

    const matchingIndices: number[] = [];
    s.motions.bindings.forEach((b, idx) => {
      if (b.targetId === targetId) matchingIndices.push(idx);
    });
    const pos = matchingIndices.findIndex((i) => s.motions.bindings[i].id === bindingId);
    const swapPos = pos + delta;
    if (pos < 0 || swapPos < 0 || swapPos >= matchingIndices.length) return false;

    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const nextBindings = [...s.motions.bindings];
    const idxA = matchingIndices[pos];
    const idxB = matchingIndices[swapPos];
    const tmp = nextBindings[idxA];
    nextBindings[idxA] = nextBindings[idxB];
    nextBindings[idxB] = tmp;

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory("Reorder Motion", "inspector");
    return true;
  },

  duplicateMotionBinding: (bindingId, fallbackBinding = null) => {
    const s = get();
    const idx = s.motions.bindings.findIndex((b) => b.id === bindingId);
    const source = idx >= 0 ? s.motions.bindings[idx] : fallbackBinding;
    if (!source) return null;
    const targetType = source.targetType === "section" ? "section" : "component";
    if (isTargetLockedInState(s, source.targetId, targetType)) return null;
    if (s.motions.bindings.length >= MAX_MOTION_BINDINGS) return null;

    const existingIds = new Set(s.motions.bindings.map((b) => b.id));
    let newId = `mot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    while (existingIds.has(newId)) newId = `${newId}x`;

    const baseLabel = (source.label || source.presetId || "Motion").replace(/\s*\(Copy\)$/i, "").trim();
    const copy: MotionBinding = {
      ...deepClone(source),
      id: newId,
      label: `${baseLabel} (Copy)`.slice(0, 110),
    };
    const parsed = MotionBindingSchema.safeParse(copy);
    if (!parsed.success) return null;

    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const stripped = stripLegacyAnimForTarget(s.elementOverrides, source.targetId);
    const nextBindings = [...s.motions.bindings];
    if (idx >= 0) {
      nextBindings.splice(idx + 1, 0, deepClone(parsed.data));
    } else {
      // Materialize legacy source + insert copy cleanly in 1 atomic Undo step
      const srcCopy: MotionBinding = {
        ...deepClone(source),
        id: `mot_${Date.now().toString(36)}_orig`,
      };
      if (MotionBindingSchema.safeParse(srcCopy).success && nextBindings.length + 2 <= MAX_MOTION_BINDINGS) {
        nextBindings.push(srcCopy, deepClone(parsed.data));
      } else {
        nextBindings.push(deepClone(parsed.data));
      }
    }

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory("Duplicate Motion", "inspector");
    return parsed.data;
  },

  copyMotionBinding: (bindingId, fallbackBinding = null) => {
    const s = get();
    const found = s.motions.bindings.find((b) => b.id === bindingId) ?? fallbackBinding;
    if (!found) return false;
    set({ copiedMotions: [deepClone(found)] });
    return true;
  },

  copyMotionsForTarget: (targetId, fallbackBindings) => {
    const s = get();
    const canonical = s.motions.bindings.filter((b) => b.targetId === targetId);
    const list = canonical.length > 0 ? canonical : (fallbackBindings ?? []);
    if (list.length === 0) return false;
    set({ copiedMotions: deepClone(list) });
    return true;
  },

  pasteMotionsToTarget: ({
    targetId,
    targetType,
    existingLegacyBinding = null,
    targetLabel,
  }) => {
    const s = get();
    if (!s.copiedMotions || s.copiedMotions.length === 0) return "empty";
    if (isTargetLockedInState(s, targetId, targetType)) return "locked";

    const existingIds = new Set(s.motions.bindings.map((b) => b.id));
    const idRemap = new Map<string, string>();
    const stamp = Date.now().toString(36);
    s.copiedMotions.forEach((orig, i) => {
      let cid = `mot_${stamp}_p${i}_${Math.random().toString(36).slice(2, 5)}`;
      while (existingIds.has(cid)) cid = `${cid}x`;
      existingIds.add(cid);
      idRemap.set(orig.id, cid);
    });

    const remapped: MotionBinding[] = [];
    for (const orig of s.copiedMotions) {
      const next: MotionBinding = {
        ...deepClone(orig),
        id: idRemap.get(orig.id)!,
        targetId,
        targetType,
      };
      if (next.trigger.type === "afterMotion" && next.trigger.afterMotionId) {
        const mappedDep = idRemap.get(next.trigger.afterMotionId);
        if (mappedDep) {
          next.trigger = { ...next.trigger, afterMotionId: mappedDep };
        } else {
          next.trigger = { type: "onEnterViewport", threshold: 0.15, once: true };
        }
      }
      const parsed = MotionBindingSchema.safeParse(next);
      if (parsed.success) remapped.push(parsed.data);
    }

    if (remapped.length === 0) return "invalid";

    // Single copied motion goes through full conflict-aware flow
    if (remapped.length === 1) {
      return get().applyMotionBindingToTarget({
        targetId,
        targetType,
        candidate: remapped[0],
        existingLegacyBinding,
        targetLabel,
        resolution: "check",
        selectTarget: false,
        preview: true,
      });
    }

    if (s.motions.bindings.length + remapped.length > MAX_MOTION_BINDINGS) return "invalid";
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const stripped = stripLegacyAnimForTarget(s.elementOverrides, targetId);
    const nextBindings = [...s.motions.bindings];
    const hasCanonicalForTarget = nextBindings.some((b) => b.targetId === targetId);
    if (!hasCanonicalForTarget && existingLegacyBinding && nextBindings.length + remapped.length < MAX_MOTION_BINDINGS) {
      const parsedLegacy = MotionBindingSchema.safeParse(existingLegacyBinding);
      if (parsedLegacy.success) nextBindings.push(deepClone(parsedLegacy.data));
    }
    nextBindings.push(...remapped);

    set({
      motions: { version: s.motions.version, bindings: nextBindings },
      ...(stripped.changed ? { elementOverrides: stripped.next } : {}),
      pendingMotionConflict: null,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
    get().recordHistory("Paste Motions", "inspector");
    get().requestMotionPreview({ targetId, targetType });
    return "applied";
  },

  setContinuousMotionPaused: (continuousMotionPaused) => set({ continuousMotionPaused }),
  setDraggingMotionPreset: (draggingMotionPreset) => set({ draggingMotionPreset }),
  requestMotionPreview: (req) =>
    set({
      motionScrubRequest: null,
      motionPreviewRequest: { ...req, nonce: Date.now() + Math.random() },
    }),
  clearMotionPreview: () => set({ motionPreviewRequest: null }),
  setMotionScrubRequest: (motionScrubRequest) =>
    set({
      motionPreviewRequest: null,
      motionScrubRequest,
    }),
  clearMotionScrub: () => set({ motionScrubRequest: null }),
  setMotionLibraryTargetFilter: (motionLibraryTargetFilter) => set({ motionLibraryTargetFilter }),
  setPickingMotionOriginBindingId: (pickingMotionOriginBindingId) =>
    set({ pickingMotionOriginBindingId }),
  recordRecentMotionPreset: (presetId) => {
    if (!presetId) return;
    set((s) => {
      const next = [presetId, ...s.recentMotionPresetIds.filter((id) => id !== presetId)].slice(
        0,
        4
      );
      saveRecentMotions(next);
      return { recentMotionPresetIds: next };
    });
  },

  deleteSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) {
      if (s.selectedSectionId) {
        s.deleteSection(s.selectedSectionId);
      }
      return;
    }
    const unlockedIds = s.selectedElementIds.filter((id) => !isElementLockedInState(s, id));
    if (unlockedIds.length === 0) return;

    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const freeIds = new Set(s.freeElements.map((f) => f.id));
    const dev = s.device;
    const nextOverrides = { ...(s.elementOverrides[dev] ?? {}) };
    const toRemoveFree = new Set<string>();

    unlockedIds.forEach((id) => {
      if (freeIds.has(id)) {
        toRemoveFree.add(id);
      } else {
        nextOverrides[id] = { ...(nextOverrides[id] ?? {}), hidden: true };
      }
    });

    const nextMotions = pruneMotionsForDeletedTargets(s.motions, new Set(unlockedIds));

    set({
      freeElements: s.freeElements.filter((f) => !toRemoveFree.has(f.id)),
      elementOverrides: {
        ...s.elementOverrides,
        [dev]: nextOverrides,
      },
      motions: nextMotions,
      selectedElementIds: s.selectedElementIds.filter((id) => !unlockedIds.includes(id)),
    });
    get().recordHistory("Delete Selection", "shortcut");
  },

  duplicateSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    const copies: FreeElement[] = [];
    const targetIdMap = new Map<string, string>();
    const nextDesktopOverrides = { ...(s.elementOverrides.desktop ?? {}) };
    const nextMobileOverrides = { ...(s.elementOverrides.mobile ?? {}) };

    s.selectedElementIds.forEach((id) => {
      const free = s.freeElements.find((f) => f.id === id);
      if (free) {
        const newId = `free-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
        targetIdMap.set(id, newId);
        copies.push({
          ...deepClone(free),
          id: newId,
          x: free.x + 24,
          y: free.y + 24,
          ...(free.cx !== undefined ? { cx: free.cx + 24 } : {}),
        });
        if (nextDesktopOverrides[id]) {
          nextDesktopOverrides[newId] = deepClone(nextDesktopOverrides[id]);
        }
        if (nextMobileOverrides[id]) {
          nextMobileOverrides[newId] = deepClone(nextMobileOverrides[id]);
        }
      }
    });
    if (copies.length === 0) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const nextMotions = remapMotionsForClonedTargets(s.motions, targetIdMap);
    set({
      freeElements: [...s.freeElements, ...copies],
      elementOverrides: {
        desktop: nextDesktopOverrides,
        mobile: nextMobileOverrides,
      },
      motions: nextMotions,
      selectedElementIds: copies.map((c) => c.id),
    });
    get().recordHistory();
  },

  nudgeSelectedElements: (dx, dy) => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    const dev = s.device;
    const prevMap = s.elementOverrides[dev] ?? {};
    const unlocked = s.selectedElementIds.filter((id) => !isElementLockedInState(s, id));
    if (unlocked.length === 0) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");

    const freeMap = new Map(s.freeElements.map((f) => [f.id, f]));
    const nextOverrides = { ...prevMap };
    const nextFree = s.freeElements.map((f) => {
      if (!unlocked.includes(f.id)) return f;
      return {
        ...f,
        x: Math.round(f.x + dx),
        y: Math.round(f.y + dy),
        ...(f.cx !== undefined ? { cx: Math.round(f.cx + dx) } : {}),
      };
    });

    unlocked.forEach((id) => {
      if (freeMap.has(id)) return;
      const cur = nextOverrides[id] ?? {};
      nextOverrides[id] = {
        ...cur,
        x: Math.round((cur.x ?? 0) + dx),
        y: Math.round((cur.y ?? 0) + dy),
      };
    });

    set({
      freeElements: nextFree,
      elementOverrides: { ...s.elementOverrides, [dev]: nextOverrides },
    });
    get().recordHistory();
  },

  commitBatchMove: (moves) => {
    const s = get();
    const unlockedMoves = moves.filter((m) => !isElementLockedInState(s, m.id));
    if (unlockedMoves.length === 0) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const dev = s.device;
    const moveMap = new Map(unlockedMoves.map((m) => [m.id, m]));
    const nextOverrides = { ...(s.elementOverrides[dev] ?? {}) };
    const nextFree = s.freeElements.map((f) => {
      const m = moveMap.get(f.id);
      if (!m || !m.isFree) return f;
      return {
        ...f,
        x: m.x,
        y: m.y,
        ...(m.cx !== undefined ? { cx: m.cx } : {}),
      };
    });
    unlockedMoves.forEach((m) => {
      if (m.isFree) return;
      nextOverrides[m.id] = { ...(nextOverrides[m.id] ?? {}), x: m.x, y: m.y };
    });
    set({
      freeElements: nextFree,
      elementOverrides: { ...s.elementOverrides, [dev]: nextOverrides },
    });
    get().recordHistory("Move Elements", "manual");
  },

  toggleLockSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const dev = s.device;
    const prevMap = s.elementOverrides[dev] ?? {};
    const anyUnlocked = s.selectedElementIds.some((id) => !prevMap[id]?.locked);
    const nextOverrides = { ...prevMap };
    s.selectedElementIds.forEach((id) => {
      nextOverrides[id] = { ...(nextOverrides[id] ?? {}), locked: anyUnlocked };
    });
    set({
      elementOverrides: { ...s.elementOverrides, [dev]: nextOverrides },
    });
    get().recordHistory(anyUnlocked ? "Lock Selection" : "Unlock Selection", "manual");
  },

  toggleGroupSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length < 2) return;
    if (!s.lastCommittedDoc) s.recordHistory("Baseline", "system");
    const existingIdx = s.groups.findIndex((g) =>
      s.selectedElementIds.every((id) => g.memberIds.includes(id))
    );
    const nextGroups =
      existingIdx >= 0
        ? s.groups.filter((_, idx) => idx !== existingIdx)
        : [...s.groups, { id: `grp-${Date.now()}`, memberIds: [...s.selectedElementIds] }];
    set({ groups: nextGroups });
    get().recordHistory(existingIdx >= 0 ? "Ungroup Elements" : "Group Elements", "manual");
  },

  focusInspectorSection: (section) =>
    set({ inspectorFocusTarget: { section, nonce: Date.now() } }),
  setCopiedStyle: (copiedStyle) => set({ copiedStyle }),
  setCornerEditMode: (cornerEditMode) =>
    set((s) => ({
      cornerEditMode,
      ...(!s.activeTransaction
        ? {
            lastCommittedSelection: {
              ...s.lastCommittedSelection,
              cornerEditMode,
            },
          }
        : {}),
    })),
  setActiveCorner: (activeCorner) => set({ activeCorner }),

  selectSection: (id) =>
    set((s) => {
      const nextSectionId = id !== null && s.sections.some((sec) => sec.id === id) ? id : null;
      const nextSel: SelectionSnapshot = {
        selectedSectionId: nextSectionId,
        selectedElementIds: [],
        selectedSubPart: null,
        cornerEditMode: false,
      };
      return {
        ...nextSel,
        pendingMotionConflict: null,
        motionPreviewRequest: null,
        motionScrubRequest: null,
        ...(!s.activeTransaction ? { lastCommittedSelection: nextSel } : {}),
      };
    }),
  selectElements: (ids) =>
    set((s) => {
      const nextCornerMode =
        ids.length === 1 && s.selectedElementIds[0] === ids[0] ? s.cornerEditMode : false;
      const nextSel: SelectionSnapshot = {
        selectedSectionId: null,
        selectedElementIds: [...ids],
        selectedSubPart: null,
        cornerEditMode: nextCornerMode,
      };
      return {
        ...nextSel,
        pendingMotionConflict: null,
        motionPreviewRequest: null,
        motionScrubRequest: null,
        ...(!s.activeTransaction ? { lastCommittedSelection: nextSel } : {}),
      };
    }),
  selectSubPart: (subPart) =>
    set((s) => {
      const nextElIds = subPart ? [subPart.elId] : [...s.selectedElementIds];
      const nextCornerMode = subPart?.part === "container" ? s.cornerEditMode : false;
      const nextSel: SelectionSnapshot = {
        selectedSectionId: null,
        selectedElementIds: nextElIds,
        selectedSubPart: subPart ? { ...subPart } : null,
        cornerEditMode: nextCornerMode,
      };
      return {
        ...nextSel,
        pendingMotionConflict: null,
        motionPreviewRequest: null,
        motionScrubRequest: null,
        ...(!s.activeTransaction ? { lastCommittedSelection: nextSel } : {}),
      };
    }),
  clearSelection: () =>
    set((s) => {
      const nextSel: SelectionSnapshot = {
        selectedSectionId: null,
        selectedElementIds: [],
        selectedSubPart: null,
        cornerEditMode: false,
      };
      return {
        ...nextSel,
        pendingMotionConflict: null,
        motionPreviewRequest: null,
        motionScrubRequest: null,
        ...(!s.activeTransaction ? { lastCommittedSelection: nextSel } : {}),
      };
    }),
  setDevice: (device) =>
    set({ device, selectedElementIds: [], selectedSubPart: null, cornerEditMode: false }),
  setEditMode: (editMode) =>
    set({
      editMode,
      ...(editMode === "preview"
        ? {
            selectedSectionId: null,
            selectedElementIds: [],
            selectedSubPart: null,
            cornerEditMode: false,
          }
        : {}),
    }),
  setIsEmbed: (isEmbed) => set({ isEmbed }),
  openLauncher: (screen = "choices") => set({ launcherOpen: true, launcherScreen: screen }),
  closeLauncher: () => set({ launcherOpen: false }),
  setActiveDrawerPanel: (panel) => set({ activeDrawerPanel: panel }),
  setTouchSelectMode: (enabled) => set({ touchSelectMode: enabled }),
  setPublishModalOpen: (open) => set({ publishModalOpen: open }),
  setShortcutsModalOpen: (open) => set({ shortcutsModalOpen: open }),
  showToast: (toast) => set({ toast: { ...toast, id: toastUid++ } }),
  dismissToast: () => set({ toast: null }),

  setCloudRecord: (record) =>
    set({
      activeRecord: record,
      activePortfolioId: record?.id ?? null,
    }),
  setActivePortfolioId: (id) => set({ activePortfolioId: id }),
  setSyncStatus: (syncStatus) => set({ syncStatus }),
}));
