import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildFilteredGoogleFontsUrl,
  collectUsedFontFamilies,
} from "@/engines/export/fontCatalog";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { buildOfflineZipBundle, preflightExportAssets } from "@/engines/export/zipExporter";
import { assetUrlCache } from "@/services/assets/assetResolver";
import { useEditorStore } from "@/stores/editorStore";

const SAMPLE_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2dIAAAAASUVORK5CYII=";
const SAMPLE_PNG_DATA_URI = `data:image/png;base64,${SAMPLE_PNG_BASE64}`;
const SAMPLE_PNG_BYTES = Uint8Array.from(atob(SAMPLE_PNG_BASE64), (c) => c.charCodeAt(0));

describe("Checkpoint 4.1 — Export Engine v2 (Filtered Fonts, Overrides Parity & Offline ZIP)", () => {
  it("filters Google Fonts strictly to the families used by the active theme and overrides", () => {
    useEditorStore.getState().applyTemplate("terminal-cli");
    const snap = useEditorStore.getState().serializeSnapshot();
    const used = collectUsedFontFamilies(snap);
    const url = buildFilteredGoogleFontsUrl(used);
    expect(used.length).toBeGreaterThanOrEqual(1);
    expect(used.length).toBeLessThanOrEqual(4);
    expect(url).toContain("fonts.googleapis.com/css2?");
    // Must not dump unrelated all-28 font families like Pacifico/Righteous/Caveat
    expect(url).not.toContain("Pacifico");
    expect(url).not.toContain("Righteous");

    const html = buildStandaloneHtml(snap);
    expect(html).not.toContain("Pacifico");
    expect(html).toContain(url);
  });

  it("embeds deterministic data-el-id tagging and inlineTextMap hydration in standalone exports", () => {
    useEditorStore.getState().applyTemplate("wabi-sabi-zen");
    const firstSec = useEditorStore.getState().sections[0];
    const targetId = `${firstSec.id}__zen-headline_0`;
    useEditorStore.getState().setElementOverride(
      targetId,
      {
        corners: {
          linked: false,
          topLeft: { style: "rounded", value: 32, unit: "px" },
          topRight: { style: "square", value: 0, unit: "px" },
          bottomRight: { style: "beveled", value: 20, unit: "px" },
          bottomLeft: { style: "square", value: 0, unit: "px" },
        },
      },
      true
    );
    useEditorStore.getState().setInlineText(targetId, "Edited Export Heading", false);
    const snap = useEditorStore.getState().serializeSnapshot();
    const html = buildStandaloneHtml(snap);

    expect(html).toContain("clip-path:polygon(");
    expect(html).toContain("Edited Export Heading");
    expect(html).toContain("TARGET_SELS");
    expect(html).toContain("INLINE_TEXT");
  });

  it("packages deduplicated offline ZIP bundle with relative file:// paths, fonts, license notices, and progress", async () => {
    useEditorStore.getState().applyTemplate("noir-monochrome");
    const assetId = "11111111-aaaa-4444-8888-111111111111";
    assetUrlCache.set(assetId, "https://signed.r2.example/photo.png?X-Amz-Signature=abc", Date.now() + 60_000);

    const snap = useEditorStore.getState().serializeSnapshot();
    // Place duplicate Base64 images AND a managed pf-asset:// ref + an external YouTube embed
    snap.freeElements = [
      { id: "img-a", kind: "image", x: 10, y: 10, width: 120, src: SAMPLE_PNG_DATA_URI, title: "Dup A" },
      { id: "img-b", kind: "image", x: 150, y: 10, width: 120, src: SAMPLE_PNG_DATA_URI, title: "Dup B" },
      { id: "img-r2", kind: "image", x: 290, y: 10, width: 120, src: `pf-asset://${assetId}`, title: "R2 Photo" },
      {
        id: "vid-yt",
        kind: "video",
        x: 10,
        y: 160,
        width: 320,
        height: 180,
        videoSource: "embed",
        embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        title: "Demo Reel",
      },
    ];

    const pre = preflightExportAssets(snap);
    expect(pre.privateAssetIds).toEqual([assetId]);
    expect(pre.inlineDataUriCount).toBe(2);
    expect(pre.externalVideoEmbedCount).toBe(1);
    expect(pre.warnings.some((w) => w.includes("YouTube/Vimeo"))).toBe(true);

    const progressEvents: number[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("fonts.googleapis.com")) {
        return new Response(
          `@font-face { font-family: 'Inter'; src: url(https://fonts.gstatic.com/s/inter/v18/test.woff2) format('woff2'); }`,
          { status: 200, headers: { "content-type": "text/css" } }
        );
      }
      if (url.includes("fonts.gstatic.com")) {
        return new Response(new Uint8Array([0x77, 0x4f, 0x46, 0x32, 0x00, 0x01]), {
          status: 200,
          headers: { "content-type": "font/woff2" },
        });
      }
      if (url.includes("signed.r2.example")) {
        return new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]), {
          status: 200,
          headers: { "content-type": "image/png" },
        });
      }
      return new Response("not found", { status: 404 });
    };

    const res = await buildOfflineZipBundle(snap, {
      packageOfflineFonts: true,
      onProgress: (p) => progressEvents.push(p.percent),
      deps: { fetchImpl: mockFetch },
    });

    expect(progressEvents.length).toBeGreaterThanOrEqual(4);
    expect(progressEvents[progressEvents.length - 1]).toBe(100);
    expect(res.failedAssetIds).toEqual([]);
    expect(res.deduplicatedCount).toBe(1); // img-a & img-b share identical Base64 bytes
    expect(res.fontsPackagedOffline).toBe(true);

    const unzipped = unzipSync(res.zipBytes);
    const names = Object.keys(unzipped);
    expect(names).toEqual(
      expect.arrayContaining([
        "index.html",
        "styles.css",
        "runtime.js",
        "ASSETS_LICENSE.txt",
        "README.txt",
        "assets/fonts/font-1.woff2",
      ])
    );

    const indexHtml = strFromU8(unzipped["index.html"]);
    const stylesCss = strFromU8(unzipped["styles.css"]);
    const licenseTxt = strFromU8(unzipped["ASSETS_LICENSE.txt"]);

    // Strictly relative paths for file:// AND static HTTP hosting
    expect(indexHtml).toContain('href="./styles.css"');
    expect(indexHtml).toContain('src="./runtime.js"');
    expect(indexHtml).toContain("./assets/asset-11111111-aaa.png");
    expect(indexHtml).toContain("Requires internet connection");
    expect(indexHtml).not.toContain("pf-asset://");
    expect(indexHtml).not.toContain("X-Amz-Signature=");
    expect(stylesCss).toContain("./assets/fonts/font-1.woff2");
    expect(licenseTxt).toContain("SIL OFL 1.1");

    // Verify PNG media files exist in archive
    const mediaEntries = names.filter((n) => n.startsWith("assets/media-") || n.startsWith("assets/asset-"));
    expect(mediaEntries.length).toBe(2); // 1 deduplicated Base64 + 1 R2 asset
    expect(unzipped[mediaEntries.find((m) => m.startsWith("assets/media-"))!].byteLength).toBe(
      SAMPLE_PNG_BYTES.byteLength
    );

    assetUrlCache.invalidate(assetId);
  });

  it("reports missing/inaccessible private assets explicitly instead of silently succeeding", async () => {
    useEditorStore.getState().startFromBlank();
    const missingId = "99999999-aaaa-4444-8888-999999999999";
    const snap = useEditorStore.getState().serializeSnapshot();
    snap.freeElements = [
      { id: "img-missing", kind: "image", x: 10, y: 10, width: 120, src: `pf-asset://${missingId}` },
    ];
    const mockFetch: typeof fetch = async () => new Response("nope", { status: 404 });
    const res = await buildOfflineZipBundle(snap, {
      packageOfflineFonts: false,
      deps: { fetchImpl: mockFetch, getAccessToken: async () => null },
    });
    expect(res.failedAssetIds).toEqual([missingId]);
    expect(res.warnings.some((w) => w.includes("could not be resolved"))).toBe(true);
  });
});
