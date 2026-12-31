import { describe, expect, it } from "vitest";
import { createSection } from "@/features/editor/sectionFactory";
import { useEditorStore } from "@/stores/editorStore";
import { renderSectionContent, type RenderContext } from "@/engines/canvas/sectionRenderer";
import { MEYU_POSES } from "@/components/common/MeyuMascot";
import fs from "node:fs";
import path from "node:path";

const DRAWER_SECTION_TYPES = [
  "navbar",
  "pill-nav",
  "blank-navbar",
  "hero",
  "dual-hero",
  "bento",
  "deck-hero",
  "terminal-hero",
  "brutal-hero",
  "zen-hero",
  "polaroid-board",
  "cyber-hero",
  "os-desktop",
  "broadsheet-hero",
  "projects",
  "masonry",
  "index-table",
  "services",
  "about",
  "experience",
  "skills",
  "technologies",
  "certifications",
  "faq-split",
  "contact",
  "statement-footer",
  "blank-footer",
  "blank-full",
  "blank-hero",
  "blank-half",
  "blank-third",
  "blank-divider",
];

describe("Phase 1 Workstream D — Bug Fixes & Asset Integrity", () => {
  it("renders non-empty HTML for every drawer section type including blank-full", () => {
    const theme = useEditorStore.getState().theme;
    for (const type of DRAWER_SECTION_TYPES) {
      const sec = createSection(type);
      const ctx: RenderContext = {
        sections: [sec],
        theme,
        sidebarData: {
          monogram: "PF",
          name: "Tester",
          role: "Builder",
          bio: "Bio",
          status: "Available",
          email: "test@example.com",
        },
        isEdit: true,
      };
      const html = renderSectionContent(sec, ctx).trim();
      expect(html.length, `Section type "${type}" rendered empty HTML`).toBeGreaterThan(20);
    }
  });

  it("serves all 9 Meyu mascot poses as optimized WebP assets under 100 KB each", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    let totalBytes = 0;
    for (const meta of Object.values(MEYU_POSES)) {
      expect(meta.src.endsWith(".webp")).toBe(true);
      const filePath = path.join(publicDir, meta.src.replace(/^\//, ""));
      expect(fs.existsSync(filePath), `Missing mascot asset ${filePath}`).toBe(true);
      const stat = fs.statSync(filePath);
      expect(stat.size).toBeGreaterThan(5_000);
      expect(stat.size).toBeLessThan(100_000);
      totalBytes += stat.size;
    }
    expect(totalBytes).toBeLessThan(600_000);
  });
});
