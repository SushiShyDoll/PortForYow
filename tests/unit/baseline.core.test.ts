import { describe, expect, it, beforeEach } from "vitest";
import {
  computeCornerCss,
  computeInnerImageCornerCss,
  createCornerValue,
  createUniformCorners,
  getCornerPixelRadii,
  resolveEffectiveCorners,
  resolveSharedCornersSummary,
  updateCornersConfig,
} from "@/engines/canvas/cornerEngine";
import { renderSectionContent } from "@/engines/canvas/sectionRenderer";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import {
  buildPortfolioByArchitecture,
  createSection,
} from "@/features/editor/sectionFactory";
import { regexMeyuProvider } from "@/features/meyu/regexCommandParser";
import {
  getTemplateById,
  resolveTemplateId,
  TEMPLATE_CATALOG,
} from "@/features/portfolios/templateRegistry";
import { useEditorStore } from "@/stores/editorStore";

describe("Phase 1 Functional Regression Baseline — Core Engines", () => {
  beforeEach(() => {
    useEditorStore.getState().startFromBlank();
  });

  describe("Template Registry & Section Factory (All 15 Templates + Blank + Surprise Me)", () => {
    it("registers exactly 15 unique templates and resolves legacy aliases", () => {
      expect(TEMPLATE_CATALOG).toHaveLength(15);
      const ids = new Set(TEMPLATE_CATALOG.map((t) => t.id));
      expect(ids.size).toBe(15);
      expect(resolveTemplateId("noir-monochrome")).toBe("noir-editorial");
      expect(resolveTemplateId("sidebar-dev")).toBe("sidebar-command");
      expect(resolveTemplateId("wabi-sabi-zen")).toBe("wabi-sabi-zen");
    });

    it("builds and renders valid HTML for all 15 portfolio architectures", () => {
      for (const tpl of TEMPLATE_CATALOG) {
        const built = buildPortfolioByArchitecture(tpl.arch, tpl.paletteKey, "Alex Rivera");
        expect(built.sections.length).toBeGreaterThan(0);
        for (const sec of built.sections) {
          const html = renderSectionContent(sec, {
            isEdit: true,
            theme: useEditorStore.getState().theme,
            sections: built.sections,
          });
          expect(html.length).toBeGreaterThan(20);
        }
      }
    });

    it("builds a valid Surprise Me portfolio", () => {
      useEditorStore.getState().generateSurprisePortfolio({
        role: "engineer",
        mood: "noir",
        layout: "editorial",
        surface: "hairline",
        typography: "editorial",
      });
      const state = useEditorStore.getState();
      expect(state.sections.length).toBeGreaterThan(0);
      expect(state.theme.bg).toBeTruthy();
    });

    it("creates a blank-full section cleanly", () => {
      const sec = createSection("blank-full");
      expect(sec.type).toBe("blank-full");
      const html = renderSectionContent(sec, {
        isEdit: true,
        theme: useEditorStore.getState().theme,
        sections: [sec],
      });
      expect(html).toContain(sec.id);
    });
  });

  describe("Corner Customization Engine", () => {
    it("computes CSS border-radius and bevel clip-path for mixed asymmetric corners", () => {
      const mixed = {
        linked: false,
        topLeft: createCornerValue("rounded", 64, "px"),
        topRight: createCornerValue("square", 0, "px"),
        bottomRight: createCornerValue("beveled", 48, "px"),
        bottomLeft: createCornerValue("square", 0, "px"),
      };
      const css = computeCornerCss(mixed);
      expect(css.borderRadius).toBe("64px 0px 0px 0px");
      expect(css.hasBevel).toBe(true);
      expect(css.clipPath).toContain("polygon(");
      expect(css.clipPath).toContain("min(48px, 50%)");
      expect(css.needsOverflowClip).toBe(true);
    });

    it("computes concentric inner image corners for padded frames (e.g. 8px Zen mat)", () => {
      const outer = {
        linked: false,
        topLeft: createCornerValue("rounded", 64, "px"),
        topRight: createCornerValue("square", 0, "px"),
        bottomRight: createCornerValue("beveled", 48, "px"),
        bottomLeft: createCornerValue("square", 0, "px"),
      };
      const inner = computeInnerImageCornerCss(outer, 8);
      expect(inner.borderRadius).toBe("56px 0px 0px 0px");
      expect(inner.clipPath).toContain("min(40px, 50%)");
    });

    it("respects linked vs independent mutation and prevents overlapping corner radii", () => {
      const linkedBase = createUniformCorners("rounded", 12, "px", true);
      const updatedLinked = updateCornersConfig(linkedBase, "topLeft", { value: 32 });
      expect(updatedLinked.topRight.value).toBe(32);
      expect(updatedLinked.bottomRight.value).toBe(32);

      const indivBase = { ...linkedBase, linked: false };
      const updatedIndiv = updateCornersConfig(indivBase, "topLeft", { value: 40 });
      expect(updatedIndiv.topLeft.value).toBe(40);
      expect(updatedIndiv.topRight.value).toBe(12);

      const clamped = getCornerPixelRadii(createUniformCorners("rounded", 999, "px", true), 200, 40);
      expect(clamped.topLeft).toBe(20);
      expect(clamped.bottomRight).toBe(20);
    });

    it("summarizes shared multi-selection corners and marks mixed values", () => {
      const overrides = {
        el1: { corners: createUniformCorners("rounded", 12, "px", true) },
        el2: { corners: createUniformCorners("rounded", 32, "px", true) },
      };
      const summary = resolveSharedCornersSummary(["el1", "el2"], overrides);
      expect(summary.hasAnyMixed).toBe(true);
      expect(summary.mixedCorners.topLeft).toBe(true);
      expect(resolveEffectiveCorners(overrides.el1).topLeft.value).toBe(12);
    });
  });

  describe("Section Manager, Editor Store, Undo/Redo, Grouping & Locking", () => {
    it("supports section move up/down, rename, duplicate with unique descendant IDs, delete, and undo/redo", () => {
      const tpl = getTemplateById("noir-editorial")!;
      useEditorStore.getState().applyTemplate(tpl.id);
      const initialIds = useEditorStore.getState().sections.map((s) => s.id);
      expect(initialIds.length).toBeGreaterThanOrEqual(3);

      // Rename preserves stable ID
      useEditorStore.getState().renameSection(initialIds[1], "Custom Hero");
      expect(useEditorStore.getState().sections[1].id).toBe(initialIds[1]);
      expect(useEditorStore.getState().sections[1].name).toBe("Custom Hero");

      // Move down & move up
      useEditorStore.getState().moveSectionDown(initialIds[0]);
      expect(useEditorStore.getState().sections[1].id).toBe(initialIds[0]);
      useEditorStore.getState().moveSectionUp(initialIds[0]);
      expect(useEditorStore.getState().sections[0].id).toBe(initialIds[0]);

      // Duplicate inserts immediately after with new unique ID
      const countBeforeDup = useEditorStore.getState().sections.length;
      const dup = useEditorStore.getState().duplicateSection(initialIds[0]);
      const dupId = typeof dup === "string" ? dup : dup?.id;
      expect(dupId).toBeTruthy();
      expect(dupId).not.toBe(initialIds[0]);
      expect(useEditorStore.getState().sections).toHaveLength(countBeforeDup + 1);
      expect(useEditorStore.getState().sections[1].id).toBe(dupId);

      // Delete removes duplicated section and clears stale selection
      useEditorStore.getState().deleteSection(dupId!);
      expect(useEditorStore.getState().sections).toHaveLength(countBeforeDup);

      // Undo restores deleted duplicated section
      useEditorStore.getState().undo();
      expect(useEditorStore.getState().sections).toHaveLength(countBeforeDup + 1);

      // Redo re-deletes it
      useEditorStore.getState().redo();
      expect(useEditorStore.getState().sections).toHaveLength(countBeforeDup);
    });

    it("supports free elements, multi-selection, grouping, locking, and responsive desktop/mobile overrides", () => {
      const store = useEditorStore.getState();
      const id1 = store.addFreeElement("card");
      const id2 = store.addFreeElement("button");
      expect(useEditorStore.getState().freeElements).toHaveLength(2);

      // Multi-select & group
      useEditorStore.getState().selectElements([id1, id2]);
      useEditorStore.getState().toggleGroupSelectedElements();
      expect(useEditorStore.getState().groups).toHaveLength(1);
      expect(useEditorStore.getState().groups[0].memberIds).toEqual([id1, id2]);

      // Lock selected elements
      useEditorStore.getState().toggleLockSelectedElements();
      expect(useEditorStore.getState().elementOverrides.desktop[id1]?.locked).toBe(true);

      // Desktop vs Mobile override independence
      useEditorStore.getState().setElementOverride(id1, { opacity: 80 }, true);
      useEditorStore.getState().setDevice("mobile");
      useEditorStore.getState().setElementOverride(id1, { opacity: 50 }, true);
      expect(useEditorStore.getState().elementOverrides.desktop[id1]?.opacity).toBe(80);
      expect(useEditorStore.getState().elementOverrides.mobile[id1]?.opacity).toBe(50);
    });
  });

  describe("Meyu Local Deterministic Engine", () => {
    it("parses and executes template switch and identity update commands locally", async () => {
      const reply = await regexMeyuProvider.processPrompt("switch to wabi-sabi template");
      expect(reply.receipts.length).toBeGreaterThan(0);
      expect(useEditorStore.getState().sections.length).toBeGreaterThan(0);
    });
  });

  describe("Standalone Export Baseline", () => {
    it("builds a complete standalone HTML document with runtime script", () => {
      useEditorStore.getState().applyTemplate("wabi-sabi-zen");
      const s = useEditorStore.getState();
      const html = buildStandaloneHtml({
        mode: s.mode,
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
      });
      expect(html).toContain("<!DOCTYPE html>");
      expect(html).toContain("pf-canvas");
      expect(html).toContain("toggle-pf-theme");
    });
  });
});
