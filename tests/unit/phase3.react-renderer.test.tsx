import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ComponentRegistry } from "@/domain/registry/componentRegistry";
import { TemplateRegistry } from "@/domain/registry/templateRegistry";
import type { RenderContext } from "@/engines/canvas/sectionRenderer";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { PortfolioSectionNode } from "@/engines/renderer/PortfolioSectionNode";
import {
  hasReactSectionRenderer,
  listReactRenderedSectionTypes,
} from "@/engines/renderer/SectionRendererRegistry";
import { StickySidebarView } from "@/engines/renderer/StickySidebarView";
import { assetUrlCache } from "@/services/assets/assetResolver";
import { useEditorStore } from "@/stores/editorStore";
import type { SectionInstance } from "@/types/editor";

function makeCtx(templateId: string, isEdit = true): { ctx: RenderContext; sections: SectionInstance[] } {
  useEditorStore.getState().applyTemplate(templateId);
  const s = useEditorStore.getState();
  const ctx: RenderContext = {
    sections: s.sections,
    theme: s.theme,
    sidebarData: s.sidebarData,
    isEdit,
  };
  return { ctx, sections: s.sections };
}

describe("Phase 3.6A — Shared React PortfolioRenderer (Tranche A + Sticky Sidebar)", () => {
  it("registers all 14 Tranche A section types in the React renderer registry", () => {
    const expected = [
      "navbar",
      "pill-nav",
      "hero",
      "zen-hero",
      "terminal-hero",
      "broadsheet-hero",
      "index-table",
      "statement-footer",
      "about",
      "skills",
      "technologies",
      "certifications",
      "faq-split",
      "services",
    ];
    for (const type of expected) {
      expect(hasReactSectionRenderer(type)).toBe(true);
    }
    expect(listReactRenderedSectionTypes().length).toBeGreaterThanOrEqual(expected.length);
  });

  it("renders Tranche A sections and StickySidebarView via pure React JSX with edit attributes", () => {
    const { ctx, sections } = makeCtx("wabi-sabi-zen", true);
    const zenSec = sections.find((s) => s.type === "zen-hero")!;
    const markup = renderToStaticMarkup(
      <PortfolioSectionNode
        sec={zenSec}
        ctx={ctx}
        device="desktop"
        isSelected={false}
        inSplitRow={false}
        assetCacheVersion={0}
      />
    );
    expect(markup).toContain('data-sec-type="zen-hero"');
    expect(markup).toContain('data-ce-ready="true"');
    expect(markup).toContain('data-bind="headline"');

    const previewCtx = { ...ctx, isEdit: false };
    const previewMarkup = renderToStaticMarkup(
      <PortfolioSectionNode
        sec={zenSec}
        ctx={previewCtx}
        device="desktop"
        isSelected={false}
        inSplitRow={false}
        assetCacheVersion={0}
      />
    );
    expect(previewMarkup).not.toContain("data-ce-ready");
    expect(previewMarkup).not.toContain("contenteditable");

    const sidebarMarkup = renderToStaticMarkup(<StickySidebarView ctx={ctx} assetCacheVersion={0} />);
    expect(sidebarMarkup).toContain('class="pf-sticky-aside"');
    expect(sidebarMarkup).toContain('data-aside="name"');
  });

  it("auto-escapes malicious XSS strings and sanitizes javascript: hrefs in React renderers", () => {
    const { ctx, sections } = makeCtx("noir-monochrome", true);
    const navSec = {
      ...sections[0],
      data: {
        ...sections[0].data,
        monogram: '<img src=x onerror="alert(1)">',
        navItems: [{ label: "<script>evil()</script>", href: "javascript:alert(1)" }],
      },
    };
    const markup = renderToStaticMarkup(
      <PortfolioSectionNode
        sec={navSec}
        ctx={ctx}
        device="desktop"
        isSelected={false}
        inSplitRow={false}
        assetCacheVersion={0}
      />
    );
    expect(markup).not.toContain("<script>evil()");
    expect(markup).not.toContain("javascript:alert");
    expect(markup).toContain('href="#top"');
    expect(markup).toContain("&lt;script&gt;evil()&lt;/script&gt;");
  });

  it("resolves pf-asset:// references and emits data-asset-id on React SafeImg", () => {
    const assetId = "11111111-2222-3333-4444-555555555555";
    assetUrlCache.set(assetId, "https://example.com/signed-portrait.png", Date.now() + 60_000);
    const { ctx, sections } = makeCtx("noir-monochrome", true);
    const heroSec = sections.find((s) => s.type === "hero")!;
    const patched = {
      ...heroSec,
      data: { ...heroSec.data, portrait: `pf-asset://${assetId}` },
    };
    const markup = renderToStaticMarkup(
      <PortfolioSectionNode
        sec={patched}
        ctx={ctx}
        device="desktop"
        isSelected={false}
        inSplitRow={false}
        assetCacheVersion={1}
      />
    );
    expect(markup).toContain(`data-asset-id="${assetId}"`);
    expect(markup).toContain('src="https://example.com/signed-portrait.png"');
    assetUrlCache.invalidate(assetId);
  });

  it("preserves standalone vanilla HTML/CSS/JS exports for Tranche A templates", () => {
    for (const id of [
      "noir-monochrome",
      "wabi-sabi-zen",
      "terminal-cli",
      "swiss-archive-index",
      "editorial-broadsheet",
    ]) {
      useEditorStore.getState().applyTemplate(id);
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
      expect(html).not.toContain("pf-asset://");
      expect(html).toContain("pf-canvas");
    }
  });

  it("registers and renders all 11 Tranche B sections (Bento, Dual, Deck, Masonry, Blank wireframes)", () => {
    const trancheBTypes = [
      "deck-hero",
      "dual-hero",
      "bento",
      "masonry",
      "blank-navbar",
      "blank-hero",
      "blank-full",
      "blank-half",
      "blank-third",
      "blank-divider",
      "blank-footer",
    ];
    for (const t of trancheBTypes) {
      expect(hasReactSectionRenderer(t)).toBe(true);
    }

    for (const tplId of ["bento-hub", "dual-craft", "kinetic-gallery", "masonry-wall"]) {
      const { ctx, sections } = makeCtx(tplId, true);
      for (const sec of sections) {
        if (!hasReactSectionRenderer(sec.type)) continue;
        const markup = renderToStaticMarkup(
          <PortfolioSectionNode
            sec={sec}
            ctx={ctx}
            device="desktop"
            isSelected={false}
            inSplitRow={false}
            assetCacheVersion={0}
          />
        );
        expect(markup).toContain(`data-sec-type="${sec.type}"`);
      }
    }
  });

  it("covers 100% of ComponentRegistry section types and renders all 15 templates + Surprise Me via pure React", () => {
    const sectionDefs = ComponentRegistry.listAll().filter(
      (d) => !d.type.startsWith("free.") && !d.splitPreset
    );
    expect(sectionDefs.length).toBe(32);
    for (const def of sectionDefs) {
      expect(hasReactSectionRenderer(def.type)).toBe(true);
    }
    expect(listReactRenderedSectionTypes().length).toBe(32);

    for (const tpl of TemplateRegistry.listPublic()) {
      const { ctx, sections } = makeCtx(tpl.id, true);
      expect(sections.length).toBeGreaterThan(0);
      for (const sec of sections) {
        expect(hasReactSectionRenderer(sec.type)).toBe(true);
        const markup = renderToStaticMarkup(
          <PortfolioSectionNode
            sec={sec}
            ctx={ctx}
            device="desktop"
            isSelected={false}
            inSplitRow={false}
            assetCacheVersion={0}
          />
        );
        expect(markup).toContain(`data-sec-type="${sec.type}"`);
        expect(markup.length).toBeGreaterThan(80);
      }

      // Verify standalone vanilla HTML export still succeeds for every template
      const s = useEditorStore.getState();
      const exported = buildStandaloneHtml({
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
      expect(exported).toContain("<!DOCTYPE html>");
      expect(exported).not.toContain("pf-asset://");
    }

    // Also verify Surprise Me portfolio renders via pure React
    useEditorStore.getState().generateSurprisePortfolio({
      name: "Alex Rivera",
      role: "engineer",
      color: "noir",
      layout: "bento",
    });
    const surprise = useEditorStore.getState();
    const surpriseCtx: RenderContext = {
      sections: surprise.sections,
      theme: surprise.theme,
      sidebarData: surprise.sidebarData,
      isEdit: true,
    };
    for (const sec of surprise.sections) {
      expect(hasReactSectionRenderer(sec.type)).toBe(true);
      const markup = renderToStaticMarkup(
        <PortfolioSectionNode
          sec={sec}
          ctx={surpriseCtx}
          device="desktop"
          isSelected={false}
          inSplitRow={false}
          assetCacheVersion={0}
        />
      );
      expect(markup).toContain(`data-sec-type="${sec.type}"`);
    }
  });

  it("removes portfolio section & sidebar dangerouslySetInnerHTML from live canvas renderers", () => {
    const root = process.cwd();
    for (const rel of [
      "src/engines/renderer/PortfolioSectionNode.tsx",
      "src/engines/renderer/StickySidebarView.tsx",
    ]) {
      const src = fs.readFileSync(path.join(root, rel), "utf8");
      expect(src).not.toContain("dangerouslySetInnerHTML");
    }
    const canvasSrc = fs.readFileSync(
      path.join(root, "src/engines/canvas/PortfolioCanvas.tsx"),
      "utf8"
    );
    expect(canvasSrc).not.toContain("renderSectionContent");
    expect(canvasSrc).not.toContain("renderStickySidebarInnerHtml");
  });
});
