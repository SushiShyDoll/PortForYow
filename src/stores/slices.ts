import { useShallow } from "zustand/react/shallow";
import { useEditorStore } from "./editorStore";

/**
 * Partitioned semantic slice hooks backed by the single canonical Zustand store.
 * Preserves 100% atomic single-commit transactions across document, selection,
 * and undo/redo history while allowing fine-grained component subscriptions.
 */

export function useDocumentSlice() {
  return useEditorStore(
    useShallow((s) => ({
      mode: s.mode,
      modeLabel: s.modeLabel,
      title: s.title,
      handle: s.handle,
      paletteKey: s.paletteKey,
      theme: s.theme,
      sidebarData: s.sidebarData,
      sections: s.sections,
      freeElements: s.freeElements,
      elementOverrides: s.elementOverrides,
      richTextMap: s.richTextMap,
      inlineTextMap: s.inlineTextMap,
      groups: s.groups,
      surprisePrefs: s.surprisePrefs,
      documentRevision: s.documentRevision,
      serializeSnapshot: s.serializeSnapshot,
    }))
  );
}

export function useHistorySlice() {
  return useEditorStore(
    useShallow((s) => ({
      undoStack: s.undoStack,
      redoStack: s.redoStack,
      canUndo: s.undoStack.length > 0,
      canRedo: s.redoStack.length > 0,
      activeTransaction: s.activeTransaction,
      beginTransaction: s.beginTransaction,
      commitTransaction: s.commitTransaction,
      cancelTransaction: s.cancelTransaction,
      undo: s.undo,
      redo: s.redo,
      recordHistory: s.recordHistory,
    }))
  );
}

export function useSelectionSlice() {
  return useEditorStore(
    useShallow((s) => ({
      selectedSectionId: s.selectedSectionId,
      selectedElementIds: s.selectedElementIds,
      selectedSubPart: s.selectedSubPart,
      inspectorFocusTarget: s.inspectorFocusTarget,
      copiedStyle: s.copiedStyle,
      cornerEditMode: s.cornerEditMode,
      activeCorner: s.activeCorner,
      selectSection: s.selectSection,
      selectElements: s.selectElements,
      selectSubPart: s.selectSubPart,
      clearSelection: s.clearSelection,
      setCornerEditMode: s.setCornerEditMode,
      setActiveCorner: s.setActiveCorner,
      focusInspectorSection: s.focusInspectorSection,
      setCopiedStyle: s.setCopiedStyle,
    }))
  );
}

export function useViewportSlice() {
  return useEditorStore(
    useShallow((s) => ({
      device: s.device,
      editMode: s.editMode,
      isEmbed: s.isEmbed,
      launcherOpen: s.launcherOpen,
      launcherScreen: s.launcherScreen,
      activeDrawerPanel: s.activeDrawerPanel,
      touchSelectMode: s.touchSelectMode,
      publishModalOpen: s.publishModalOpen,
      shortcutsModalOpen: s.shortcutsModalOpen,
      toast: s.toast,
      setDevice: s.setDevice,
      setEditMode: s.setEditMode,
      openLauncher: s.openLauncher,
      closeLauncher: s.closeLauncher,
      setActiveDrawerPanel: s.setActiveDrawerPanel,
      setTouchSelectMode: s.setTouchSelectMode,
      setPublishModalOpen: s.setPublishModalOpen,
      setShortcutsModalOpen: s.setShortcutsModalOpen,
      showToast: s.showToast,
      dismissToast: s.dismissToast,
    }))
  );
}

export function useSyncSlice() {
  return useEditorStore(
    useShallow((s) => ({
      activePortfolioId: s.activePortfolioId,
      activeRecord: s.activeRecord,
      syncStatus: s.syncStatus,
      documentRevision: s.documentRevision,
      setCloudRecord: s.setCloudRecord,
      setActivePortfolioId: s.setActivePortfolioId,
      setSyncStatus: s.setSyncStatus,
    }))
  );
}
