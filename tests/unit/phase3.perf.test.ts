import { describe, expect, it } from "vitest";
import { migrateV1ToV2, v2ToV1Snapshot } from "@/domain/document/migrations";
import { useEditorStore } from "@/stores/editorStore";

describe("Phase 3.7 — 15-Section Portfolio Performance & Patch Efficiency", () => {
  it("performs V1<->V2 round-trip and 20 Immer patch transactions + undo/redo rapidly on a 15-section portfolio", () => {
    const store = useEditorStore.getState();
    store.applyTemplate("noir-monochrome");

    // Expand portfolio to 15 sections using diverse section types
    const extraTypes = [
      "bento",
      "services",
      "faq-split",
      "skills",
      "technologies",
      "certifications",
      "masonry",
      "index-table",
      "experience",
      "projects",
      "about",
    ];
    for (const type of extraTypes) {
      if (useEditorStore.getState().sections.length >= 15) break;
      useEditorStore.getState().addSection(type);
    }
    expect(useEditorStore.getState().sections.length).toBeGreaterThanOrEqual(15);

    const snap = useEditorStore.getState().serializeSnapshot();
    const tMigStart = performance.now();
    const v2 = migrateV1ToV2(snap);
    const back = v2ToV1Snapshot(v2);
    const migMs = performance.now() - tMigStart;

    expect(v2.schemaVersion).toBe(2);
    expect(back.sections.length).toBe(snap.sections.length);
    expect(migMs).toBeLessThan(250);

    // Measure 20 atomic transactions (simulating rapid drags/edits) + 20 undos + 20 redos
    const targetSecId = useEditorStore.getState().sections[0].id;
    const tTxStart = performance.now();
    for (let i = 0; i < 20; i++) {
      useEditorStore.getState().beginTransaction(`Drag ${i}`, "manual");
      useEditorStore.getState().updateSectionData(targetSecId, { paddingTop: 16 + i }, false);
      useEditorStore.getState().updateSectionData(targetSecId, { paddingBottom: 16 + i }, false);
      useEditorStore.getState().commitTransaction(`Drag ${i}`, "manual");
    }
    const txAvgMs = (performance.now() - tTxStart) / 20;

    const tUndoStart = performance.now();
    for (let i = 0; i < 20; i++) {
      expect(useEditorStore.getState().undo()).toBe(true);
    }
    for (let i = 0; i < 20; i++) {
      expect(useEditorStore.getState().redo()).toBe(true);
    }
    const undoRedoAvgMs = (performance.now() - tUndoStart) / 40;

    // Generous CI ceiling while guaranteeing fast patch-based state transitions
    expect(txAvgMs).toBeLessThan(50);
    expect(undoRedoAvgMs).toBeLessThan(50);
    expect(useEditorStore.getState().sections[0].data.paddingTop).toBe(35);
  });
});
