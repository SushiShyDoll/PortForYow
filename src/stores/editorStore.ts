import { create } from "zustand";
import type { MeyuPose } from "@/components/common/MeyuMascot";
import {
  buildPortfolioByArchitecture,
  createSection,
  generateUniqueSectionId,
} from "@/features/editor/sectionFactory";
import {
  cloneSectionWithDescendantRemap,
  pruneDeletedSectionArtifacts,
} from "@/features/editor/sectionManager";
import { PALETTES } from "@/features/portfolios/palettes";
import { getTemplateById } from "@/features/portfolios/templateRegistry";
import { slugifyHandle } from "@/services/supabase/auth";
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

export interface StudioToast {
  id: number;
  pose: MeyuPose;
  tone: "info" | "success" | "error";
  title: string;
  message: string;
  duration?: number;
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

const MAX_HISTORY = 60;

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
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

  // UI & Viewport State
  device: EditorDevice;
  editMode: EditorMode;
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
    section: "colors" | "text" | "icon" | "position" | "corners";
    nonce: number;
  } | null;
  copiedStyle: Partial<ElementOverride> | null;
  cornerEditMode: boolean;
  activeCorner: CornerKey;

  // History Stack
  historyStack: EditorDocumentSnapshot[];
  historyIndex: number;

  // Cloud Sync State
  activePortfolioId: string | null;
  activeRecord: PortfolioRecord | null;
  syncStatus: CloudSyncStatus;

  // Core Snapshot / History Actions
  serializeSnapshot: () => EditorDocumentSnapshot;
  recordHistory: () => void;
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

  // Atomic Multi-Selection Actions (Single Undo Step)
  deleteSelectedElements: () => void;
  duplicateSelectedElements: () => void;
  nudgeSelectedElements: (dx: number, dy: number) => void;
  commitBatchMove: (
    moves: Array<{ id: string; isFree: boolean; x: number; y: number; cx?: number }>
  ) => void;
  toggleLockSelectedElements: () => void;
  toggleGroupSelectedElements: () => void;
  focusInspectorSection: (section: "colors" | "text" | "icon" | "position" | "corners") => void;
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

  device: "desktop",
  editMode: "edit",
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

  historyStack: [],
  historyIndex: -1,

  activePortfolioId: null,
  activeRecord: null,
  syncStatus: "idle",

  serializeSnapshot: () => buildSnapshotFromState(get()),

  recordHistory: () => {
    const s = get();
    const snap = buildSnapshotFromState(s);
    const snapJson = JSON.stringify(snap);
    const current = s.historyStack[s.historyIndex];
    if (current && JSON.stringify(current) === snapJson) return;

    const trimmed = s.historyStack.slice(0, s.historyIndex + 1);
    trimmed.push(snap);
    const capped = trimmed.length > MAX_HISTORY ? trimmed.slice(trimmed.length - MAX_HISTORY) : trimmed;
    set({
      historyStack: capped,
      historyIndex: capped.length - 1,
      syncStatus: s.syncStatus === "saving" ? "saving" : "dirty",
    });
  },

  undo: () => {
    const s = get();
    if (s.historyIndex <= 0) return false;
    const nextIdx = s.historyIndex - 1;
    const snap = deepClone(s.historyStack[nextIdx]);
    set({
      ...snap,
      historyIndex: nextIdx,
      selectedSectionId:
        s.selectedSectionId && snap.sections.some((sec) => sec.id === s.selectedSectionId)
          ? s.selectedSectionId
          : null,
      selectedElementIds: [],
      selectedSubPart: null,
      syncStatus: "dirty",
    });
    return true;
  },

  redo: () => {
    const s = get();
    if (s.historyIndex >= s.historyStack.length - 1) return false;
    const nextIdx = s.historyIndex + 1;
    const snap = deepClone(s.historyStack[nextIdx]);
    set({
      ...snap,
      historyIndex: nextIdx,
      selectedSectionId:
        s.selectedSectionId && snap.sections.some((sec) => sec.id === s.selectedSectionId)
          ? s.selectedSectionId
          : null,
      selectedElementIds: [],
      selectedSubPart: null,
      syncStatus: "dirty",
    });
    return true;
  },

  startFromBlank: () => {
    if (get().historyStack.length === 0) get().recordHistory();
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
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      activeDrawerPanel: "sections",
      launcherOpen: false,
    });
    get().recordHistory();
  },

  applyTemplate: (templateId, opts) => {
    if (get().historyStack.length === 0) get().recordHistory();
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
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      launcherOpen: false,
    });
    get().recordHistory();
    return true;
  },

  generateSurprisePortfolio: (prefs) => {
    if (get().historyStack.length === 0) get().recordHistory();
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
      selectedSectionId: null,
      selectedElementIds: [],
      editMode: "edit",
      launcherOpen: false,
    });
    get().recordHistory();
  },

  hydrateFromRecord: (record) => {
    const saved = (record.data && typeof record.data === "object"
      ? record.data
      : {}) as Partial<EditorDocumentSnapshot>;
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
    set({
      historyStack: [snap],
      historyIndex: 0,
      syncStatus: "saved",
    });
  },

  applyPalette: (key) => {
    const pal = PALETTES[key as PaletteKey];
    if (!pal) return;
    if (get().historyStack.length === 0) get().recordHistory();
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
    if (record && get().historyStack.length === 0) get().recordHistory();
    set((s) => ({ theme: { ...s.theme, ...patch } }));
    if (record) get().recordHistory();
  },

  setTitle: (title) => set({ title, syncStatus: "dirty" }),
  setHandle: (handle) => set({ handle, syncStatus: "dirty" }),
  setModeBadge: (mode, label) => set({ mode, modeLabel: label }),
  updateSidebarData: (patch) => {
    if (get().historyStack.length === 0) get().recordHistory();
    set((s) => ({ sidebarData: { ...s.sidebarData, ...patch } }));
    get().recordHistory();
  },
  setSurprisePrefs: (patch) => set((s) => ({ surprisePrefs: { ...s.surprisePrefs, ...patch } })),

  addSection: (type, overrides = {}, atIndex) => {
    if (get().historyStack.length === 0) get().recordHistory();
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
    if (s.historyStack.length === 0) s.recordHistory();

    const pruned = pruneDeletedSectionArtifacts(id, {
      elementOverrides: s.elementOverrides,
      inlineTextMap: s.inlineTextMap,
      richTextMap: s.richTextMap,
      groups: s.groups,
      selectedElementIds: s.selectedElementIds,
      selectedSubPart: s.selectedSubPart,
    });

    set({
      sections: s.sections.filter((sec) => sec.id !== id),
      elementOverrides: pruned.elementOverrides,
      inlineTextMap: pruned.inlineTextMap,
      richTextMap: pruned.richTextMap,
      groups: pruned.groups,
      selectedSectionId: s.selectedSectionId === id ? null : s.selectedSectionId,
      selectedElementIds: pruned.selectedElementIds,
      selectedSubPart: pruned.clearSubPart ? null : s.selectedSubPart,
    });
    get().recordHistory();
    return true;
  },

  moveSection: (id, delta) => {
    const s = get();
    const idx = s.sections.findIndex((sec) => sec.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= s.sections.length) return false;
    if (s.sections[idx]?.data?.locked) return false;
    if (s.historyStack.length === 0) s.recordHistory();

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
    if (s.historyStack.length === 0) s.recordHistory();

    const cloned = cloneSectionWithDescendantRemap(s.sections[idx], s.sections, {
      elementOverrides: s.elementOverrides,
      inlineTextMap: s.inlineTextMap,
      richTextMap: s.richTextMap,
      groups: s.groups,
    });

    const nextSections = [...s.sections];
    nextSections.splice(idx + 1, 0, cloned.duplicate);

    set({
      sections: nextSections,
      elementOverrides: cloned.elementOverrides,
      inlineTextMap: cloned.inlineTextMap,
      richTextMap: cloned.richTextMap,
      groups: cloned.groups,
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
    if (!target) return false;
    if (record && s.historyStack.length === 0) s.recordHistory();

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
    if (!target) return false;
    if (s.historyStack.length === 0) s.recordHistory();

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
    if (s.historyStack.length === 0) s.recordHistory();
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
    if (!s.sections.some((sec) => sec.id === id)) return;
    if (record && s.historyStack.length === 0) s.recordHistory();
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
    if (get().historyStack.length === 0) get().recordHistory();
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
    if (get().historyStack.length === 0) get().recordHistory();
    set((s) => ({
      freeElements: [...s.freeElements, element],
      selectedElementIds: [element.id],
    }));
    get().recordHistory();
  },

  updateFreeElement: (id, patch, record = true) => {
    if (record && get().historyStack.length === 0) get().recordHistory();
    set((s) => ({
      freeElements: s.freeElements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    }));
    if (record) get().recordHistory();
  },

  deleteFreeElement: (id) => {
    if (get().historyStack.length === 0) get().recordHistory();
    set((s) => ({
      freeElements: s.freeElements.filter((el) => el.id !== id),
      selectedElementIds: s.selectedElementIds.filter((x) => x !== id),
    }));
    get().recordHistory();
  },

  setElementOverride: (elId, patch, record = true) => {
    if (record && get().historyStack.length === 0) get().recordHistory();
    set((s) => {
      const dev = s.device;
      const prevMap = s.elementOverrides[dev] ?? {};
      const nextOv: ElementOverride = { ...(prevMap[elId] ?? {}), ...patch };
      return {
        elementOverrides: {
          ...s.elementOverrides,
          [dev]: { ...prevMap, [elId]: nextOv },
        },
      };
    });
    if (record) get().recordHistory();
  },

  clearElementOverrides: (elId) => {
    if (get().historyStack.length === 0) get().recordHistory();
    set((s) => {
      const dev = s.device;
      const nextMap = { ...(s.elementOverrides[dev] ?? {}) };
      delete nextMap[elId];
      return {
        elementOverrides: { ...s.elementOverrides, [dev]: nextMap },
      };
    });
    get().recordHistory();
  },

  setInlineText: (key, value, isRich = false) => {
    if (get().historyStack.length === 0) get().recordHistory();
    set((s) =>
      isRich
        ? { richTextMap: { ...s.richTextMap, [key]: value } }
        : { inlineTextMap: { ...s.inlineTextMap, [key]: value } }
    );
    get().recordHistory();
  },

  setGroups: (groups) => {
    if (get().historyStack.length === 0) get().recordHistory();
    set({ groups });
    get().recordHistory();
  },

  deleteSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) {
      if (s.selectedSectionId) {
        s.deleteSection(s.selectedSectionId);
      }
      return;
    }
    if (s.historyStack.length === 0) s.recordHistory();
    const freeIds = new Set(s.freeElements.map((f) => f.id));
    const dev = s.device;
    const nextOverrides = { ...(s.elementOverrides[dev] ?? {}) };
    const toRemoveFree = new Set<string>();

    s.selectedElementIds.forEach((id) => {
      if (freeIds.has(id)) {
        toRemoveFree.add(id);
      } else {
        nextOverrides[id] = { ...(nextOverrides[id] ?? {}), hidden: true };
      }
    });

    set({
      freeElements: s.freeElements.filter((f) => !toRemoveFree.has(f.id)),
      elementOverrides: {
        ...s.elementOverrides,
        [dev]: nextOverrides,
      },
      selectedElementIds: [],
    });
    get().recordHistory();
  },

  duplicateSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    const copies: FreeElement[] = [];
    const nextDesktopOverrides = { ...(s.elementOverrides.desktop ?? {}) };
    const nextMobileOverrides = { ...(s.elementOverrides.mobile ?? {}) };

    s.selectedElementIds.forEach((id) => {
      const free = s.freeElements.find((f) => f.id === id);
      if (free) {
        const newId = `free-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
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
    if (s.historyStack.length === 0) s.recordHistory();
    set({
      freeElements: [...s.freeElements, ...copies],
      elementOverrides: {
        desktop: nextDesktopOverrides,
        mobile: nextMobileOverrides,
      },
      selectedElementIds: copies.map((c) => c.id),
    });
    get().recordHistory();
  },

  nudgeSelectedElements: (dx, dy) => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    const dev = s.device;
    const prevMap = s.elementOverrides[dev] ?? {};
    const unlocked = s.selectedElementIds.filter((id) => !prevMap[id]?.locked);
    if (unlocked.length === 0) return;
    if (s.historyStack.length === 0) s.recordHistory();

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
    if (moves.length === 0) return;
    const s = get();
    if (s.historyStack.length === 0) s.recordHistory();
    const dev = s.device;
    const moveMap = new Map(moves.map((m) => [m.id, m]));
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
    moves.forEach((m) => {
      if (m.isFree) return;
      nextOverrides[m.id] = { ...(nextOverrides[m.id] ?? {}), x: m.x, y: m.y };
    });
    set({
      freeElements: nextFree,
      elementOverrides: { ...s.elementOverrides, [dev]: nextOverrides },
    });
    get().recordHistory();
  },

  toggleLockSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length === 0) return;
    if (s.historyStack.length === 0) s.recordHistory();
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
    get().recordHistory();
  },

  toggleGroupSelectedElements: () => {
    const s = get();
    if (s.selectedElementIds.length < 2) return;
    if (s.historyStack.length === 0) s.recordHistory();
    const existingIdx = s.groups.findIndex((g) =>
      s.selectedElementIds.every((id) => g.memberIds.includes(id))
    );
    const nextGroups =
      existingIdx >= 0
        ? s.groups.filter((_, idx) => idx !== existingIdx)
        : [...s.groups, { id: `grp-${Date.now()}`, memberIds: [...s.selectedElementIds] }];
    set({ groups: nextGroups });
    get().recordHistory();
  },

  focusInspectorSection: (section) =>
    set({ inspectorFocusTarget: { section, nonce: Date.now() } }),
  setCopiedStyle: (copiedStyle) => set({ copiedStyle }),
  setCornerEditMode: (cornerEditMode) => set({ cornerEditMode }),
  setActiveCorner: (activeCorner) => set({ activeCorner }),

  selectSection: (id) =>
    set((s) => {
      if (id === null) {
        return {
          selectedSectionId: null,
          selectedElementIds: [],
          selectedSubPart: null,
          cornerEditMode: false,
        };
      }
      const exists = s.sections.some((sec) => sec.id === id);
      return {
        selectedSectionId: exists ? id : null,
        selectedElementIds: [],
        selectedSubPart: null,
        cornerEditMode: false,
      };
    }),
  selectElements: (ids) =>
    set((s) => ({
      selectedSectionId: null,
      selectedElementIds: ids,
      selectedSubPart: null,
      cornerEditMode: ids.length === 1 && s.selectedElementIds[0] === ids[0] ? s.cornerEditMode : false,
    })),
  selectSubPart: (subPart) =>
    set((s) => ({
      selectedSectionId: null,
      selectedSubPart: subPart,
      selectedElementIds: subPart ? [subPart.elId] : s.selectedElementIds,
      cornerEditMode: subPart?.part === "container" ? s.cornerEditMode : false,
    })),
  clearSelection: () =>
    set({
      selectedSectionId: null,
      selectedElementIds: [],
      selectedSubPart: null,
      cornerEditMode: false,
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
