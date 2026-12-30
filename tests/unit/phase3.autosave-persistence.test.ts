import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AutosaveController } from "@/features/editor/autosaveController";
import { deleteLocalDraft, loadLocalDraft, saveLocalDraft } from "@/services/storage/draftDb";
import {
  PortfolioAssetOwnershipError,
  PortfolioRevisionConflictError,
} from "@/services/supabase/portfolios";

describe("Checkpoint 3.3 — AutosaveController, IndexedDB Drafts & Conflict Errors", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces rapid edits into ONE save after 1.5s and flushes by 10s max-wait during continuous editing", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const ctrl = new AutosaveController({
      debounceMs: 1500,
      maxWaitMs: 10_000,
      isBlocked: () => false,
      onSave,
    });

    // Rapid burst of 5 edits -> resets 1.5s debounce
    for (let i = 0; i < 5; i += 1) {
      ctrl.notifyDirty();
      await vi.advanceTimersByTimeAsync(500);
    }
    expect(onSave).not.toHaveBeenCalled();

    // Idle for 1.5s -> triggers exactly 1 save
    await vi.advanceTimersByTimeAsync(1500);
    expect(onSave).toHaveBeenCalledTimes(1);

    // Continuous editing every 1s for 10s -> triggers max-wait flush at 10s
    for (let i = 0; i < 10; i += 1) {
      ctrl.notifyDirty();
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(onSave).toHaveBeenCalledTimes(2);
    ctrl.dispose();
  });

  it("defers autosave while an interactive drag/scrub transaction is active and flushes once unblocked", async () => {
    let blocked = true;
    const onSave = vi.fn().mockResolvedValue(undefined);
    const ctrl = new AutosaveController({
      debounceMs: 500,
      maxWaitMs: 2000,
      isBlocked: () => blocked,
      onSave,
    });

    ctrl.notifyDirty();
    await vi.advanceTimersByTimeAsync(1200);
    expect(onSave).not.toHaveBeenCalled();

    blocked = false;
    await vi.advanceTimersByTimeAsync(500);
    expect(onSave).toHaveBeenCalledTimes(1);
    ctrl.dispose();
  });

  it("persists, reloads, and deletes local recovery drafts cleanly via draftDb (with sessionStorage fallback)", async () => {
    const key = "pf_test_draft_3_3";
    await deleteLocalDraft(key);
    expect(await loadLocalDraft(key)).toBeNull();

    await saveLocalDraft(key, { name: "Unsaved Draft", section_count: 3 });
    const loaded = await loadLocalDraft<{ name: string; section_count: number }>(key);
    expect(loaded?.payload).toEqual({ name: "Unsaved Draft", section_count: 3 });

    await deleteLocalDraft(key);
    expect(await loadLocalDraft(key)).toBeNull();
  });

  it("exposes typed revision conflict and asset ownership error classes", () => {
    const conflict = new PortfolioRevisionConflictError("conflict", {
      currentRevision: 7,
      currentUpdatedAt: "2026-12-31T00:00:00Z",
    });
    expect(conflict.code).toBe("REVISION_CONFLICT");
    expect(conflict.currentRevision).toBe(7);

    const ownership = new PortfolioAssetOwnershipError("denied");
    expect(ownership.code).toBe("UNAUTHORIZED_ASSET_REF");
  });

  it("increments documentRevision on setTitle and setHandle so debounced autosave triggers", async () => {
    const { useEditorStore } = await import("@/stores/editorStore");
    useEditorStore.getState().startFromBlank();
    const rev0 = useEditorStore.getState().documentRevision;
    useEditorStore.getState().setTitle("Updated Portfolio Title");
    const rev1 = useEditorStore.getState().documentRevision;
    useEditorStore.getState().setHandle("updated-handle");
    const rev2 = useEditorStore.getState().documentRevision;
    expect(rev1).toBe(rev0 + 1);
    expect(rev2).toBe(rev1 + 1);
    expect(useEditorStore.getState().syncStatus).toBe("dirty");
  });
});
