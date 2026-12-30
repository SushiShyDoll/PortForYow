import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it, vi } from "vitest";
import { ComponentRegistry } from "@/domain/registry/componentRegistry";
import { supportsCornerCustomization } from "@/engines/canvas/cornerEngine";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { buildOfflineZipBundle, preflightExportAssets } from "@/engines/export/zipExporter";
import {
  MAX_DIRECT_VIDEO_BYTES,
  parseAllowlistedVideoEmbed,
  validateDirectVideoFile,
} from "@/engines/media/videoUtils";
import { useEditorStore } from "@/stores/editorStore";
import type { EditorDocumentSnapshot } from "@/types/editor";

function makeBaseSnapshot(freeElements: EditorDocumentSnapshot["freeElements"]): EditorDocumentSnapshot {
  useEditorStore.getState().applyTemplate("minimal-editorial");
  const snap = useEditorStore.getState().serializeSnapshot();
  return {
    ...snap,
    title: "Video Showcase",
    handle: "video-showcase",
    freeElements,
    elementOverrides: {
      desktop: {
        "free-vid-1": {
          corners: {
            linked: false,
            topLeft: { style: "rounded", value: 24, unit: "px" },
            topRight: { style: "square", value: 0, unit: "px" },
            bottomRight: { style: "beveled", value: 18, unit: "px" },
            bottomLeft: { style: "square", value: 0, unit: "px" },
          },
        },
      },
      mobile: {},
    },
  };
}

describe("Phase 4.5 — Hybrid Video Component", () => {
  it("registers free.video with corners, resizing, rotation, and video mediaSource", () => {
    const def = ComponentRegistry.get("free.video");
    expect(def).toBeDefined();
    expect(def?.capabilities.corners).toBe(true);
    expect(def?.capabilities.resizable).toBe("both");
    expect(def?.capabilities.rotatable).toBe(true);
    expect(def?.capabilities.mediaSource).toBe("video");

    expect(
      supportsCornerCustomization(null, {
        id: "free-vid-1",
        kind: "video",
        x: 40,
        y: 80,
        width: 360,
        height: 204,
      })
    ).toBe(true);
  });

  it("parses allowlisted YouTube & Vimeo URLs into privacy-enhanced embeds and rejects arbitrary hosts", () => {
    const yt1 = parseAllowlistedVideoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(yt1).toEqual({
      provider: "youtube",
      videoId: "dQw4w9WgXcQ",
      embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      posterUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
      requiresInternet: true,
    });

    const yt2 = parseAllowlistedVideoEmbed("https://youtu.be/dQw4w9WgXcQ?t=42");
    expect(yt2?.embedUrl).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");

    const vimeo = parseAllowlistedVideoEmbed("https://vimeo.com/123456789");
    expect(vimeo).toEqual({
      provider: "vimeo",
      videoId: "123456789",
      embedUrl: "https://player.vimeo.com/video/123456789?dnt=1",
      requiresInternet: true,
    });

    // Reject arbitrary domains, javascript:, data:, and spoofed hosts
    expect(parseAllowlistedVideoEmbed("https://evil.example.com/embed/dQw4w9WgXcQ")).toBeNull();
    expect(parseAllowlistedVideoEmbed("https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseAllowlistedVideoEmbed("javascript:alert(1)")).toBeNull();
    expect(parseAllowlistedVideoEmbed("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(parseAllowlistedVideoEmbed("https://youtube.com/watch?v=short")).toBeNull();
  });

  it("enforces MP4/WebM MIME types and the 20 MiB direct video cap", () => {
    expect(validateDirectVideoFile({ name: "reel.mp4", type: "video/mp4", size: 5_000_000 })).toEqual({
      ok: true,
    });
    expect(validateDirectVideoFile({ name: "clip.webm", type: "video/webm", size: 1024 })).toEqual({
      ok: true,
    });

    const oversized = validateDirectVideoFile({
      name: "huge.mp4",
      type: "video/mp4",
      size: MAX_DIRECT_VIDEO_BYTES + 1,
    });
    expect(oversized.ok).toBe(false);

    const wrongType = validateDirectVideoFile({
      name: "movie.mov",
      type: "video/quicktime",
      size: 1024,
    });
    expect(wrongType.ok).toBe(false);

    const spoofedExt = validateDirectVideoFile({
      name: "script.html",
      type: "video/mp4",
      size: 1024,
    });
    expect(spoofedExt.ok).toBe(false);
  });

  it("packages direct R2 videos and WebP posters into offline ZIP exports with relative paths", async () => {
    const vidAssetId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const posterAssetId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

    const snapshot = makeBaseSnapshot([
      {
        id: "free-vid-1",
        kind: "video",
        x: 60,
        y: 120,
        width: 360,
        height: 204,
        videoSource: "direct",
        src: `pf-asset://${vidAssetId}`,
        poster: `pf-asset://${posterAssetId}`,
        title: "Interactive Reel",
      },
    ]);

    const fakeMp4 = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]);
    const fakeWebp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x12, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/v1/assets/sign-read")) {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              urls: {
                [vidAssetId]: {
                  url: "https://r2.example.test/reel.mp4?X-Amz-Signature=1",
                  expiresAt: new Date(Date.now() + 600_000).toISOString(),
                  mimeType: "video/mp4",
                },
                [posterAssetId]: {
                  url: "https://r2.example.test/poster.webp?X-Amz-Signature=2",
                  expiresAt: new Date(Date.now() + 600_000).toISOString(),
                  mimeType: "image/webp",
                },
              },
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.includes("reel.mp4")) {
        return new Response(fakeMp4, { status: 200, headers: { "Content-Type": "video/mp4" } });
      }
      if (url.includes("poster.webp")) {
        return new Response(fakeWebp, { status: 200, headers: { "Content-Type": "image/webp" } });
      }
      return new Response("Not Found", { status: 404 });
    });

    const result = await buildOfflineZipBundle(snapshot, {
      packageOfflineFonts: false,
      deps: {
        fetchImpl: mockFetch as unknown as typeof fetch,
        getAccessToken: async () => "test-jwt",
      },
    });

    const entries = unzipSync(result.zipBytes);
    const fileNames = Object.keys(entries);
    expect(fileNames.some((n) => n.startsWith("assets/") && n.endsWith(".mp4"))).toBe(true);
    expect(fileNames.some((n) => n.startsWith("assets/") && n.endsWith(".webp"))).toBe(true);

    const html = strFromU8(entries["index.html"]);
    expect(html).toContain("<video src=\"./assets/");
    expect(html).toContain("poster=\"./assets/");
    expect(html).toContain("aria-label=\"Interactive Reel\"");
    expect(html).not.toContain("pf-asset://");
    expect(html).not.toContain("X-Amz-Signature=");

    const css = strFromU8(entries["styles.css"]);
    expect(css).toContain('[data-el-id="free-vid-1"]');
    expect(css).toContain("clip-path:polygon(");
  });

  it("emits click-to-load facade with internet notice and preflight warning for YouTube/Vimeo embeds", () => {
    const snapshot = makeBaseSnapshot([
      {
        id: "free-vid-embed",
        kind: "video",
        x: 60,
        y: 120,
        width: 360,
        height: 204,
        videoSource: "embed",
        embedProvider: "youtube",
        embedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        title: "Case Study Walkthrough",
      },
    ]);

    const preflight = preflightExportAssets(snapshot);
    expect(preflight.externalVideoEmbedCount).toBe(1);
    expect(preflight.requiresConfirmation).toBe(true);
    expect(preflight.warnings.some((w) => w.includes("internet connection"))).toBe(true);

    const html = buildStandaloneHtml(snapshot);
    expect(html).toContain('data-action="load-video-embed"');
    expect(html).toContain('data-embed-url="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
    expect(html).toContain("Requires internet connection");
    // Must never auto-mount an eager iframe before click
    expect(html).not.toContain("<iframe");
  });
});
