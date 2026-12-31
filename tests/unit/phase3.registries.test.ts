import { describe, expect, it } from "vitest";
import { ComponentRegistry } from "@/domain/registry/componentRegistry";
import { TemplateRegistry } from "@/domain/registry/templateRegistry";
import { renderSectionContent } from "@/engines/canvas/sectionRenderer";
import { createSection } from "@/features/editor/sectionFactory";
import { getSectionTypeLabel } from "@/features/editor/sectionManager";
import { useEditorStore } from "@/stores/editorStore";

describe("Checkpoint 3.5 — Unified ComponentRegistry & TemplateRegistry", () => {
  it("generates Left Drawer section categories with 100% factory & renderer parity (zero ID drift)", () => {
    const categories = ComponentRegistry.listSectionDrawerCategories();
    expect(categories.length).toBe(8);

    const store = useEditorStore.getState();
    const ctx = {
      sections: [],
      theme: store.theme,
      sidebarData: store.sidebarData,
      isEdit: true,
    };

    for (const cat of categories) {
      expect(cat.items.length).toBeGreaterThan(0);
      for (const item of cat.items) {
        expect(ComponentRegistry.has(item.type)).toBe(true);
        if (item.splitPreset) {
          const [leftType, rightType] = item.splitPreset;
          expect(ComponentRegistry.has(leftType)).toBe(true);
          expect(ComponentRegistry.has(rightType)).toBe(true);
          continue;
        }
        const sec = createSection(item.type);
        expect(sec.type).toBe(item.type);
        const html = renderSectionContent(sec, ctx);
        expect(html.trim().length, `Section "${item.type}" rendered empty HTML`).toBeGreaterThan(0);
      }
    }

    // Section manager labels delegate cleanly to ComponentRegistry
    expect(getSectionTypeLabel("zen-hero")).toBe("Wabi-Sabi Zen Spread");
    expect(getSectionTypeLabel("blank-full")).toBe("Blank Full Section");
  });

  it("resolves explicit component capabilities and multi-selection intersections accurately", () => {
    expect(ComponentRegistry.getCapabilities("free.image").corners).toBe(true);
    expect(ComponentRegistry.getCapabilities("free.image").mediaSource).toBe("image");
    expect(ComponentRegistry.getCapabilities("free.text").corners).toBe(false);
    expect(ComponentRegistry.getCapabilities("free.divider").corners).toBe(false);

    // Multi-selection of image + button shares corners, excludes mediaSource
    const imgBtn = ComponentRegistry.resolveSharedCapabilities(["free.image", "free.button"]);
    expect(imgBtn.corners).toBe(true);
    expect(imgBtn.fillAndBorder).toBe(true);
    expect(imgBtn.mediaSource).toBe("none");

    // Multi-selection of image + pure text disables corners cleanly
    const imgText = ComponentRegistry.resolveSharedCapabilities(["free.image", "free.text"]);
    expect(imgText.corners).toBe(false);
  });

  it("provides a single authoritative TemplateRegistry across IDs, architectures, aliases, and keyword lookup", () => {
    const all = TemplateRegistry.listPublic();
    expect(all.length).toBe(15);

    const archMap = TemplateRegistry.getArchToTemplateMap();
    expect(Object.keys(archMap).length).toBe(15);

    for (const tpl of all) {
      expect(TemplateRegistry.getById(tpl.id)?.id).toBe(tpl.id);
      expect(TemplateRegistry.getByArch(tpl.arch)?.id).toBe(tpl.id);
      expect(archMap[tpl.arch]).toBe(tpl.id);
    }

    // Legacy aliases & keyword search
    expect(TemplateRegistry.resolveId("noir-monochrome")).toBe("noir-editorial");
    expect(TemplateRegistry.findByKeywordOrId("wabi-sabi")?.id).toBe("wabi-sabi-zen");
    expect(TemplateRegistry.listStarterOptions().length).toBe(16); // Blank + 15 templates
  });
});
