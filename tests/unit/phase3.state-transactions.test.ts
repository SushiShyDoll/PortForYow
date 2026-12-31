import { describe, expect, it } from "vitest";
import { migrateV1ToV2 } from "@/domain/document/migrations";
import { executeEditorCommands } from "@/features/meyu/commandBus";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 3.2 — Immer Patch Undo/Redo, Atomic Transactions & Unified CommandBus", () => {
  it("records compact Immer patches and atomically restores document + selection + history on undo/redo", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("wabi-sabi-zen");
    // Reset history to a clean baseline for this test
    store.hydrateFromRecord({
      id: "test-doc-1",
      name: "Zen Test",
      handle: "zen-test",
      mode: "template",
      data: useEditorStore.getState().serializeSnapshot() as unknown as Record<string, unknown>,
    });

    const secId = useEditorStore.getState().sections[0].id;
    const elId = `${secId}__h1_0`;

    // Select element BEFORE editing -> selectionBefore should be captured
    useEditorStore.getState().selectElements([elId]);
    expect(useEditorStore.getState().selectedElementIds).toEqual([elId]);

    // Apply style edit
    useEditorStore.getState().setElementOverride(elId, { fontSize: 48 }, true);
    const afterEdit = useEditorStore.getState();
    expect(afterEdit.undoStack.length).toBe(1);
    expect(afterEdit.undoStack[0].forwardPatches.length).toBeGreaterThan(0);
    expect(afterEdit.undoStack[0].forwardPatches.length).toBeLessThan(10); // Compact leaf patch, not full clone
    expect(afterEdit.elementOverrides.desktop[elId]?.fontSize).toBe(48);

    // Delete selected element (hides it & clears selection)
    useEditorStore.getState().deleteSelectedElements();
    expect(useEditorStore.getState().selectedElementIds).toEqual([]);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.hidden).toBe(true);
    expect(useEditorStore.getState().undoStack.length).toBe(2);

    // Undo deletion -> atomically restores BOTH visibility AND element selection!
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.hidden).toBeUndefined();
    expect(useEditorStore.getState().selectedElementIds).toEqual([elId]);
    expect(useEditorStore.getState().redoStack.length).toBe(1);

    // Redo deletion -> atomically re-hides element AND clears selection!
    expect(useEditorStore.getState().redo()).toBe(true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.hidden).toBe(true);
    expect(useEditorStore.getState().selectedElementIds).toEqual([]);
  });

  it("collapses a multi-tick continuous drag/scrub into exactly ONE undo action and restores cleanly on cancelTransaction", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("noir-editorial");
    store.hydrateFromRecord({
      id: "test-doc-2",
      name: "Noir Scrub Test",
      handle: "noir-scrub",
      mode: "template",
      data: useEditorStore.getState().serializeSnapshot() as unknown as Record<string, unknown>,
    });

    const secId = useEditorStore.getState().sections[0].id;
    const elId = `${secId}__title_0`;
    useEditorStore.getState().selectElements([elId]);

    // 1. Continuous 20-tick scrub committed as ONE transaction
    useEditorStore.getState().beginTransaction("Adjust Font Size", "inspector");
    for (let sz = 20; sz <= 40; sz += 1) {
      useEditorStore.getState().setElementOverride(elId, { fontSize: sz }, false);
    }
    expect(useEditorStore.getState().undoStack.length).toBe(0);
    expect(useEditorStore.getState().commitTransaction("Adjust Font Size", "inspector")).toBe(true);

    expect(useEditorStore.getState().undoStack.length).toBe(1);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.fontSize).toBe(40);

    // Single undo restores pre-scrub state completely
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.fontSize).toBeUndefined();
    expect(useEditorStore.getState().selectedElementIds).toEqual([elId]);

    // 2. Cancelled transaction (Escape) restores exact prior state with ZERO history entries
    useEditorStore.getState().setElementOverride(elId, { opacity: 80 }, true);
    const revBeforeCancel = useEditorStore.getState().documentRevision;
    const undoCountBefore = useEditorStore.getState().undoStack.length;

    useEditorStore.getState().beginTransaction("Adjust Opacity", "inspector");
    useEditorStore.getState().setElementOverride(elId, { opacity: 25 }, false);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.opacity).toBe(25);

    expect(useEditorStore.getState().cancelTransaction()).toBe(true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.opacity).toBe(80);
    expect(useEditorStore.getState().undoStack.length).toBe(undoCountBefore);
    expect(useEditorStore.getState().documentRevision).toBe(revBeforeCancel);
    expect(useEditorStore.getState().activeTransaction).toBeNull();
  });

  it("enforces centralized locking for elements, section descendants, and Meyu commands", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("wabi-sabi-zen");
    const firstSec = useEditorStore.getState().sections[0];
    const elId = `${firstSec.id}__heading_0`;

    // Lock element
    useEditorStore.getState().selectElements([elId]);
    useEditorStore.getState().toggleLockSelectedElements();
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.locked).toBe(true);

    // Locked element refuses style, nudge, text, and delete mutations
    useEditorStore.getState().setElementOverride(elId, { fontSize: 72 }, true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.fontSize).toBeUndefined();

    useEditorStore.getState().nudgeSelectedElements(10, 10);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.x).toBeUndefined();

    useEditorStore.getState().deleteSelectedElements();
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.hidden).toBeUndefined();

    // Unlocking works cleanly
    useEditorStore.getState().setElementOverride(elId, { locked: false }, true);
    useEditorStore.getState().setElementOverride(elId, { fontSize: 36 }, true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.fontSize).toBe(36);

    // Lock entire section -> blocks section deletion, renaming, descendant edits, and Meyu deletion
    useEditorStore.getState().updateSectionData(firstSec.id, { locked: true }, true);
    expect(useEditorStore.getState().deleteSection(firstSec.id)).toBe(false);
    expect(useEditorStore.getState().renameSection(firstSec.id, "Blocked Rename")).toBe(false);

    useEditorStore.getState().setElementOverride(elId, { fontSize: 99 }, true);
    expect(useEditorStore.getState().elementOverrides.desktop[elId]?.fontSize).toBe(36);

    const meyuRes = executeEditorCommands([{ type: "delete_section_by_id", id: firstSec.id }]);
    expect(meyuRes.mutated).toBe(false);
    expect(useEditorStore.getState().sections.some((s) => s.id === firstSec.id)).toBe(true);

    // Explicit unlock restores editability
    useEditorStore.getState().updateSectionData(firstSec.id, { locked: false }, true);
    expect(useEditorStore.getState().renameSection(firstSec.id, "Unlocked Rename")).toBe(true);
    expect(useEditorStore.getState().sections[0].name).toBe("Unlocked Rename");
  });

  it("executes multi-command Meyu batches as ONE atomic undoable step", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("noir-editorial");
    store.hydrateFromRecord({
      id: "test-doc-meyu",
      name: "Meyu Batch Test",
      handle: "meyu-batch",
      mode: "template",
      data: useEditorStore.getState().serializeSnapshot() as unknown as Record<string, unknown>,
    });

    const initialSectionCount = useEditorStore.getState().sections.length;
    const initialPalette = useEditorStore.getState().paletteKey;

    const res = executeEditorCommands([
      { type: "add_section", sectionType: "skills" },
      { type: "apply_palette", paletteKey: "atelier" },
      { type: "update_bio", text: "Atomic Meyu batch bio" },
    ]);

    expect(res.mutated).toBe(true);
    expect(useEditorStore.getState().sections.length).toBe(initialSectionCount + 1);
    expect(useEditorStore.getState().paletteKey).toBe("atelier");
    expect(useEditorStore.getState().sidebarData.bio).toBe("Atomic Meyu batch bio");
    // All 3 commands collapsed into ONE single undo transaction!
    expect(useEditorStore.getState().undoStack.length).toBe(1);
    expect(useEditorStore.getState().undoStack[0].source).toBe("ai");

    // 1 single Undo reverts ALL 3 mutations simultaneously
    expect(useEditorStore.getState().undo()).toBe(true);
    expect(useEditorStore.getState().sections.length).toBe(initialSectionCount);
    expect(useEditorStore.getState().paletteKey).toBe(initialPalette);
    expect(useEditorStore.getState().sidebarData.bio).not.toBe("Atomic Meyu batch bio");
  });

  it("hydrates both legacy V1 snapshots and canonical PortfolioDocumentV2 records seamlessly", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("terminal-cli");
    const v1 = useEditorStore.getState().serializeSnapshot();
    const v2 = migrateV1ToV2(v1, { documentId: "doc-v2-hydrate", templateId: "terminal-cli" });

    store.startFromBlank();
    expect(useEditorStore.getState().sections.length).toBe(0);

    // Hydrate directly from V2 document JSON
    useEditorStore.getState().hydrateFromRecord({
      id: "doc-v2-hydrate",
      name: v2.meta.title,
      handle: v2.meta.handle,
      template_id: "terminal-cli",
      mode: "template",
      data: v2 as unknown as Record<string, unknown>,
    });

    expect(useEditorStore.getState().sections.length).toBe(v1.sections.length);
    expect(useEditorStore.getState().sections.map((s) => s.id)).toEqual(v1.sections.map((s) => s.id));
    expect(useEditorStore.getState().undoStack.length).toBe(0);
    expect(useEditorStore.getState().syncStatus).toBe("saved");
  });
});
