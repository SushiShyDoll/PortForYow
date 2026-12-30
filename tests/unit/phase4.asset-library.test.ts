import { describe, expect, it, vi } from "vitest";
import {
  AssetInUseError,
  deleteLibraryAsset,
  listAssetLibrary,
  normalizeQuotaUsage,
} from "@/services/assets/assetClient";
import { isAtomicSaveRpcEnabled } from "@/services/supabase/portfolios";
// @ts-expect-error JS script module tested directly for dry-run validation
import { validatePlatformSeedManifest } from "../../scripts/seed-platform-assets.mjs";

describe("Checkpoint 4.4 — Studio Asset Library, Server Quota & Platform Seed Validator", () => {
  it("computes server-authoritative quota accounting for used + reserved bytes", () => {
    const quota = normalizeQuotaUsage({
      usedBytes: 12 * 1024 * 1024, // includes finalized, thumbnails, and retained deleted objects
      reservedBytes: 3 * 1024 * 1024,
      quotaBytes: 50 * 1024 * 1024,
      assetCount: 6,
    });
    expect(quota.totalAccountedBytes).toBe(15 * 1024 * 1024);
    expect(quota.remainingBytes).toBe(35 * 1024 * 1024);
    expect(quota.percentUsed).toBe(30);
    expect(quota.assetCount).toBe(6);
  });

  it("lists user + platform assets from Worker API and surfaces typed 409 ASSET_IN_USE protection", async () => {
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.endsWith("/api/v1/assets") && init?.method === "GET") {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              items: [
                {
                  id: "aaaaaaaa-1111-4444-8888-000000000001",
                  ownerId: "user-1",
                  scope: "user",
                  category: "image",
                  objectKey: "users/user-1/images/a.png",
                  originalFilename: "hero.png",
                  mimeType: "image/png",
                  sizeBytes: 20480,
                  uploadStatus: "verified",
                  createdAt: "2026-12-30T00:00:00Z",
                },
                {
                  id: "bbbbbbbb-1111-4444-8888-000000000002",
                  ownerId: null,
                  scope: "platform",
                  category: "background",
                  objectKey: "platform/backgrounds/grain.webp",
                  originalFilename: "grain.webp",
                  mimeType: "image/webp",
                  sizeBytes: 40960,
                  uploadStatus: "verified",
                  licenseMeta: { license: "CC0", attribution: "SWI Studio" },
                  createdAt: "2026-12-30T00:00:00Z",
                },
              ],
              usage: {
                usedBytes: 5_000_000,
                reservedBytes: 1_000_000,
                quotaBytes: 52_428_800,
                assetCount: 1,
              },
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/api/v1/assets/aaaaaaaa-") && init?.method === "DELETE") {
        return new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: "ASSET_IN_USE",
              message: "Asset is referenced by 2 portfolio version checkpoints.",
            },
          }),
          { status: 409, headers: { "content-type": "application/json" } }
        );
      }
      return new Response("not found", { status: 404 });
    };

    const lib = await listAssetLibrary(true, {
      fetchImpl: mockFetch,
      getAccessToken: async () => "fake-jwt",
    });
    expect(lib.items).toHaveLength(2);
    expect(lib.usage.totalAccountedBytes).toBe(6_000_000);

    await expect(
      deleteLibraryAsset("aaaaaaaa-1111-4444-8888-000000000001", {
        fetchImpl: mockFetch,
        getAccessToken: async () => "fake-jwt",
      })
    ).rejects.toThrow(AssetInUseError);
  });

  it("coordinates VITE_ENABLE_R2_ASSETS with atomic save RPC flag so references never desync", () => {
    vi.stubEnv("VITE_ENABLE_ATOMIC_SAVE_RPC", "false");
    vi.stubEnv("VITE_ENABLE_R2_ASSETS", "true");
    expect(isAtomicSaveRpcEnabled()).toBe(true);
    vi.unstubAllEnvs();
  });

  it("validates platform asset seeding manifests strictly in dry-run mode (size, MIME, license, duplicates)", () => {
    const res = validatePlatformSeedManifest([
      {
        category: "backgrounds",
        slug: "paper-grain-01",
        mimeType: "image/webp",
        sizeBytes: 120_000,
        licenseMeta: { license: "CC0-1.0", attribution: "SWI Original" },
      },
      {
        category: "backgrounds",
        slug: "paper-grain-01", // duplicate key!
        mimeType: "image/webp",
        sizeBytes: 80_000,
        licenseMeta: { license: "CC0-1.0", attribution: "SWI Original" },
      },
      {
        category: "images",
        slug: "too-big-photo",
        mimeType: "image/jpeg",
        sizeBytes: 3 * 1024 * 1024, // > 1 MiB limit!
        licenseMeta: { license: "CC0-1.0", attribution: "SWI" },
      },
      {
        category: "icons",
        slug: "no-license",
        mimeType: "image/svg+xml", // blocked SVG!
        sizeBytes: 2048,
      },
    ]);

    expect(res.valid).toHaveLength(1);
    expect(res.valid[0].objectKey).toBe("platform/backgrounds/paper-grain-01.webp");
    expect(res.invalid).toHaveLength(3);
  });
});
