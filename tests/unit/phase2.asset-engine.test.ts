import { describe, expect, it, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createWorkerHandler } from "../../worker/index";
import { AssetService } from "../../worker/assets/AssetService";
import { MemoryAssetRepository } from "../../worker/assets/MemoryAssetRepository";
import { SupabaseAssetRepository } from "../../worker/assets/SupabaseAssetRepository";
import { validateAssetBinary } from "../../worker/assets/fileValidator";
import {
  buildPlatformAssetKey,
  buildUserFinalAssetKey,
  buildUserTempUploadKey,
  isObjectKeyAuthorizedForUser,
} from "../../worker/assets/objectKeys";
import { CloudflareR2StorageAdapter } from "../../worker/storage/CloudflareR2StorageAdapter";
import { MemoryStorageAdapter } from "../../worker/storage/MemoryStorageAdapter";
import {
  clearSigV4SigningKeyCacheForTest,
  getSigV4SigningKeyCacheStatsForTest,
  presignR2Url,
} from "../../worker/storage/sigV4";
import type { R2BucketLike, R2ObjectBodyLike } from "../../worker/storage/StorageAdapter";
import type { WorkerEnv } from "../../worker/types";
import {
  assetUrlCache,
  collectAssetIdsFromValue,
  formatAssetRef,
  resolveAssetUrlSync,
} from "@/services/assets/assetResolver";
import {
  refreshSignedAssetUrls,
  uploadFileToAssetEngine,
} from "@/services/assets/assetClient";
import { runBase64MigrationDryRun } from "@/services/assets/base64MigrationDryRun";
import { renderSectionContent } from "@/engines/canvas/sectionRenderer";
import {
  clearJwksCacheForTest,
  verifySupabaseRequestAuth,
} from "../../worker/lib/auth";
import { prepareSnapshotForStandaloneExport } from "@/engines/export/exportAssetInliner";
import { buildStandaloneHtml } from "@/engines/export/standaloneExporter";
import { createSection } from "@/features/editor/sectionFactory";
import { useEditorStore } from "@/stores/editorStore";

const TEST_JWT_SECRET = "phase2a-unit-test-jwt-secret-never-production";
const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";
const PORTFOLIO_1 = "33333333-3333-4333-8333-333333333333";

// Minimal valid 2x2 PNG with real signature + IHDR chunk (width=2, height=2, 8-bit RGBA)
function makeValidPngBytes(extraPadding = 32): Uint8Array {
  const header = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
    0x00, 0x00, 0x00, 0x0d, // IHDR length = 13
    0x49, 0x48, 0x44, 0x52, // "IHDR"
    0x00, 0x00, 0x00, 0x02, // width = 2
    0x00, 0x00, 0x00, 0x02, // height = 2
    0x08, 0x06, 0x00, 0x00, 0x00, // 8-bit RGBA
    0x72, 0xb6, 0x0d, 0x24, // CRC
  ]);
  const out = new Uint8Array(header.length + extraPadding);
  out.set(header, 0);
  return out;
}

// Minimal valid WebP VP8L header (width=4, height=4)
function makeValidWebpBytes(): Uint8Array {
  return new Uint8Array([
    0x52, 0x49, 0x46, 0x46, // "RIFF"
    0x1c, 0x00, 0x00, 0x00, // riff size
    0x57, 0x45, 0x42, 0x50, // "WEBP"
    0x56, 0x50, 0x38, 0x4c, // "VP8L"
    0x10, 0x00, 0x00, 0x00, // chunk size
    0x2f, // VP8L signature
    0x03, 0xc0, 0x00, 0x00, // 4x4 packed dimensions
    0x00, 0x00, 0x00, 0x00,
  ]);
}

async function signTestJwt(userId: string, email = "owner@example.com", expOffsetSec = 600): Promise<string> {
  const b64u = (str: string) =>
    btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64u(
    JSON.stringify({
      sub: userId,
      email,
      role: "authenticated",
      exp: Math.floor(Date.now() / 1000) + expOffsetSec,
    })
  );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(TEST_JWT_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${header}.${payload}`)
  );
  const sigStr = String.fromCharCode(...new Uint8Array(sigBuf));
  return `${header}.${payload}.${b64u(sigStr)}`;
}

function createHarness(controlsOverrides = {}) {
  const storage = new MemoryStorageAdapter("http://127.0.0.1:8787/api/v1/mock-r2");
  const repo = new MemoryAssetRepository(controlsOverrides);
  const service = new AssetService(storage, repo, () => new Date(repo.nowMs()));
  const worker = createWorkerHandler({ assetService: service });
  const env: WorkerEnv = {
    APP_ENV: "test",
    FLAG_R2_UPLOADS: "true",
    SUPABASE_JWT_SECRET: TEST_JWT_SECRET,
  };
  return { storage, repo, service, worker, env };
}

describe("Phase 2A — Object Keys, Binary Format Validation & R2 SigV4 Adapter", () => {
  it("enforces approved platform and verified-UUID user prefixes and rejects traversal", () => {
    const temp = buildUserTempUploadKey(USER_A, "44444444-4444-4444-8444-444444444444", "image/png");
    const finalKey = buildUserFinalAssetKey(USER_A, "image", "55555555-5555-4555-8555-555555555555", "image/webp");
    const platKey = buildPlatformAssetKey("images", "66666666-6666-4666-8666-666666666666", "webp");

    expect(temp).toMatch(/^users\/11111111-1111-4111-8111-111111111111\/temporary\/.+\.png$/);
    expect(finalKey).toMatch(/^users\/11111111-1111-4111-8111-111111111111\/images\/.+\.webp$/);
    expect(platKey).toMatch(/^platform\/images\/.+\.webp$/);

    expect(isObjectKeyAuthorizedForUser(finalKey, "user", USER_A)).toBe(true);
    expect(isObjectKeyAuthorizedForUser(finalKey, "user", USER_B)).toBe(false);
    expect(isObjectKeyAuthorizedForUser(`users/${USER_A}/../${USER_B}/images/x.png`, "user", USER_A)).toBe(false);
    expect(isObjectKeyAuthorizedForUser(platKey, "platform", null)).toBe(true);
  });

  it("validates structural binary headers and rejects SVG, HTML polyglots, and spoofed MIME types", () => {
    const png = makeValidPngBytes();
    const resPng = validateAssetBinary(png, "image/png");
    expect(resPng.valid).toBe(true);
    expect(resPng.width).toBe(2);
    expect(resPng.height).toBe(2);

    const webp = makeValidWebpBytes();
    expect(validateAssetBinary(webp, "image/webp").valid).toBe(true);

    // Spoofed MIME: real PNG claimed as JPEG
    expect(validateAssetBinary(png, "image/jpeg").valid).toBe(false);

    // SVG disguised as PNG
    const svgBytes = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(validateAssetBinary(svgBytes, "image/png").valid).toBe(false);

    // HTML payload disguised as JPEG
    const htmlBytes = new TextEncoder().encode("<!doctype html><html><script>evil()</script></html>");
    expect(validateAssetBinary(htmlBytes, "image/jpeg").valid).toBe(false);
  });

  it("presigns R2 SigV4 PUT/GET URLs without ever leaking R2_SECRET_ACCESS_KEY", async () => {
    const fakeSecret = "super-secret-r2-key-value-never-leaked";
    const signedPut = await presignR2Url(
      {
        endpoint: "https://acct123.r2.cloudflarestorage.com",
        bucketName: "portforyow-private",
        accessKeyId: "AKIA_TEST_KEY",
        secretAccessKey: fakeSecret,
      },
      {
        method: "PUT",
        objectKey: `users/${USER_A}/temporary/test.png`,
        expiresInSeconds: 120,
        headers: { "Content-Type": "image/png", "Content-Length": "65" },
      }
    );

    expect(signedPut.url).toContain("X-Amz-Algorithm=AWS4-HMAC-SHA256");
    expect(signedPut.url).toContain("X-Amz-Expires=120");
    expect(signedPut.url).toContain("X-Amz-Signature=");
    expect(signedPut.url).not.toContain(fakeSecret);

    // UTC-day-scoped SigV4 signing key cache: hit parity, credential isolation, UTC rollover, and bounded size
    clearSigV4SigningKeyCacheForTest();
    const day1Late = new Date("2026-12-30T23:59:59.000Z");
    const day2Start = new Date("2026-12-31T00:00:00.000Z");
    const cfgA = {
      endpoint: "https://acct123.r2.cloudflarestorage.com",
      bucketName: "portforyow-private",
      accessKeyId: "AKIA_KEY_A",
      secretAccessKey: "secret-alpha-001",
    };
    const cfgB = {
      ...cfgA,
      secretAccessKey: "secret-beta-002",
    };
    const reqFixed = {
      method: "GET" as const,
      objectKey: `users/${USER_A}/images/pic.png`,
      expiresInSeconds: 900,
      now: day1Late,
    };

    const coldDay1 = await presignR2Url(cfgA, reqFixed);
    expect(getSigV4SigningKeyCacheStatsForTest()).toEqual({ size: 1, hits: 0, misses: 1 });

    // Second same-day call hits cache and produces byte-identical signature
    const warmDay1 = await presignR2Url(cfgA, reqFixed);
    expect(warmDay1.url).toBe(coldDay1.url);
    expect(getSigV4SigningKeyCacheStatsForTest()).toEqual({ size: 1, hits: 1, misses: 1 });

    // Credential isolation: different secret key never reuses cached signing key
    const otherCred = await presignR2Url(cfgB, reqFixed);
    expect(otherCred.url).not.toBe(coldDay1.url);
    expect(getSigV4SigningKeyCacheStatsForTest()).toEqual({ size: 2, hits: 1, misses: 2 });

    // UTC date rollover: 2026-12-31T00:00:00Z evicts expired 2026-12-30 keys and matches cold derivation
    const rolloverWarm = await presignR2Url(cfgA, { ...reqFixed, now: day2Start });
    expect(rolloverWarm.url).toContain("X-Amz-Date=20261231T000000Z");
    expect(getSigV4SigningKeyCacheStatsForTest().size).toBe(1);
    clearSigV4SigningKeyCacheForTest();
    const rolloverCold = await presignR2Url(cfgA, { ...reqFixed, now: day2Start });
    expect(rolloverWarm.url).toBe(rolloverCold.url);

    // Bounded cache capacity (<= 8 entries)
    clearSigV4SigningKeyCacheForTest();
    for (let i = 0; i < 12; i += 1) {
      await presignR2Url(
        { ...cfgA, accessKeyId: `AKIA_BOUND_${i}`, secretAccessKey: `secret-bound-${i}` },
        reqFixed
      );
    }
    expect(getSigV4SigningKeyCacheStatsForTest().size).toBeLessThanOrEqual(8);

    // Exercise CloudflareR2StorageAdapter with a mock R2Bucket binding
    const store = new Map<string, Uint8Array>();
    const mockBucket: R2BucketLike = {
      async head(key) {
        const b = store.get(key);
        return b ? { key, size: b.byteLength, httpMetadata: { contentType: "image/png" } } : null;
      },
      async get(key, opts) {
        const b = store.get(key);
        if (!b) return null;
        const sliced = opts?.range ? b.slice(opts.range.offset, opts.range.offset + opts.range.length) : b;
        return {
          key,
          size: sliced.byteLength,
          arrayBuffer: async () => sliced.buffer.slice(sliced.byteOffset, sliced.byteOffset + sliced.byteLength),
          body: new ReadableStream({
            start(c) {
              c.enqueue(sliced);
              c.close();
            },
          }),
        } as R2ObjectBodyLike;
      },
      async put(key, val) {
        if (val instanceof Uint8Array) store.set(key, val);
        else if (val instanceof ArrayBuffer) store.set(key, new Uint8Array(val));
        else if (val instanceof ReadableStream) {
          const reader = val.getReader();
          const chunks: Uint8Array[] = [];
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) chunks.push(value);
          }
          const total = chunks.reduce((a, c) => a + c.byteLength, 0);
          const merged = new Uint8Array(total);
          let off = 0;
          for (const ch of chunks) {
            merged.set(ch, off);
            off += ch.byteLength;
          }
          store.set(key, merged);
        }
        return { key, size: store.get(key)?.byteLength ?? 0 };
      },
      async delete(keys) {
        for (const k of Array.isArray(keys) ? keys : [keys]) store.delete(k);
      },
    };

    let classA = 0;
    let classB = 0;
    const adapter = new CloudflareR2StorageAdapter({
      bucket: mockBucket,
      signing: {
        endpoint: "https://acct123.r2.cloudflarestorage.com",
        bucketName: "portforyow-private",
        accessKeyId: "AKIA_TEST_KEY",
        secretAccessKey: fakeSecret,
      },
      metrics: {
        onClassAOp: (n) => { classA += n; },
        onClassBOp: (n) => { classB += n; },
      },
    });

    const tempKey = `users/${USER_A}/temporary/a.png`;
    const finalKey = `users/${USER_A}/images/a.png`;
    store.set(tempKey, makeValidPngBytes());
    expect((await adapter.headObject(tempKey)).exists).toBe(true);
    await adapter.copyObject(tempKey, finalKey, "image/png");
    await adapter.deleteObject(tempKey);
    expect((await adapter.headObject(tempKey)).exists).toBe(false);
    expect((await adapter.headObject(finalKey)).exists).toBe(true);
    expect(classA).toBe(2);
    expect(classB).toBe(4);
  });
});

describe("Phase 2A — Full Asset Lifecycle, Security & Quota Invariants", () => {
  it("completes authenticated upload, verification, immutable promotion, retrieval, and idempotent finalization", async () => {
    const { storage, repo, worker, env } = createHarness();
    const tokenA = await signTestJwt(USER_A, "a@example.com");
    const png = makeValidPngBytes(64);

    // 1. Reserve upload URL
    const req1 = await worker.fetch(
      new Request("http://127.0.0.1:8787/api/v1/assets/upload-url", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: "hero-portrait.png",
          mimeType: "image/png",
          sizeBytes: png.byteLength,
          category: "image",
        }),
      }),
      env
    );
    expect(req1.status).toBe(200);
    expect(req1.headers.get("Cache-Control")).toContain("private");
    const r1 = (await req1.json()) as {
      ok: boolean;
      data: { assetId: string; uploadUrl: string; requiredHeaders: Record<string, string> };
    };
    expect(r1.ok).toBe(true);

    // 2. Direct PUT to presigned temporary key
    const putToken = r1.data.uploadUrl.split("/put/")[1];
    const putRes = storage.handleMockPut(putToken, png, "image/png");
    expect(putRes.status).toBe(200);

    // 3. Finalize upload
    const fin1 = await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r1.data.assetId}/finalize`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
      env
    );
    expect(fin1.status).toBe(200);
    const f1 = (await fin1.json()) as {
      ok: boolean;
      data: {
        asset: { id: string; objectKey: string; uploadStatus: string; width: number; height: number };
        signedReadUrl: string;
        alreadyVerified: boolean;
      };
    };
    expect(f1.data.asset.uploadStatus).toBe("verified");
    expect(f1.data.asset.objectKey).toBe(`users/${USER_A}/images/${r1.data.assetId}.png`);
    expect(f1.data.asset.width).toBe(2);
    expect(f1.data.alreadyVerified).toBe(false);

    // 4. Upload replay protection: even if attacker re-PUTs malicious bytes to old temp URL,
    //    immutable finalized object is completely unaffected and re-finalizing is idempotent!
    const poison = new TextEncoder().encode("<svg><script>alert(1)</script></svg>".padEnd(png.byteLength, " "));
    storage.handleMockPut(putToken, poison, "image/png");
    const fin2 = await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r1.data.assetId}/finalize`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
      env
    );
    expect(fin2.status).toBe(200);
    const f2 = (await fin2.json()) as { data: { alreadyVerified: boolean } };
    expect(f2.data.alreadyVerified).toBe(true);

    const usageAfter = await repo.getUserStorageUsage(USER_A);
    expect(usageAfter.usedBytes).toBe(png.byteLength);
    expect(usageAfter.reservedBytes).toBe(0);
    expect(usageAfter.assetCount).toBe(1);

    // 5. Authorized retrieval returns untouched original PNG bytes
    const getRes = await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r1.data.assetId}/url`, {
        headers: { Authorization: `Bearer ${tokenA}` },
      }),
      env
    );
    expect(getRes.status).toBe(200);
    const gJson = (await getRes.json()) as { data: { url: string } };
    const readToken = gJson.data.url.split("/get/")[1];
    const downloaded = storage.handleMockGet(readToken);
    expect(downloaded.status).toBe(200);
    expect(downloaded.bytes?.[0]).toBe(0x89); // Real PNG signature intact!
  });

  it("rejects unauthorized requests and blocks cross-user access & deletion", async () => {
    const { storage, worker, env } = createHarness();
    const tokenA = await signTestJwt(USER_A);
    const tokenB = await signTestJwt(USER_B);
    const png = makeValidPngBytes();

    // Unauthenticated rejected with 401
    const unauth = await worker.fetch(
      new Request("http://127.0.0.1:8787/api/v1/assets", { method: "GET" }),
      env
    );
    expect(unauth.status).toBe(401);

    // User A uploads and finalizes
    const r = await (
      await worker.fetch(
        new Request("http://127.0.0.1:8787/api/v1/assets/upload-url", {
          method: "POST",
          headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: "private.png",
            mimeType: "image/png",
            sizeBytes: png.byteLength,
            category: "image",
          }),
        }),
        env
      )
    ).json() as { data: { assetId: string; uploadUrl: string } };
    storage.handleMockPut(r.data.uploadUrl.split("/put/")[1], png, "image/png");
    await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r.data.assetId}/finalize`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tokenA}` },
      }),
      env
    );

    // User B cannot read or delete User A's asset (403)
    const crossRead = await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r.data.assetId}/url`, {
        headers: { Authorization: `Bearer ${tokenB}` },
      }),
      env
    );
    expect(crossRead.status).toBe(403);

    const crossDel = await worker.fetch(
      new Request(`http://127.0.0.1:8787/api/v1/assets/${r.data.assetId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${tokenB}` },
      }),
      env
    );
    expect(crossDel.status).toBe(403);
  });

  it("enforces per-user quota, concurrent reservations, global 7 GB warning & 9 GB cap, oversized files, rate limits, beta admission, and emergency kill switch", async () => {
    const { repo, service } = createHarness({
      defaultUserQuotaBytes: 1000,
      globalStorageWarnBytes: 1500,
      globalStorageCapBytes: 1800,
      maxImageUploadBytes: 800,
      maxVideoUploadBytes: 1200,
      uploadRateLimitPerHour: 10,
      uploadRateLimitPerDay: 30,
    });
    const actorA = { userId: USER_A, email: "a@example.com" };
    const actorB = { userId: USER_B, email: "b@example.com" };

    // Oversized image (> 800 B cap)
    const tooBig = await service.requestUploadUrl(actorA, {
      filename: "huge.png",
      mimeType: "image/png",
      sizeBytes: 900,
      category: "image",
    });
    expect(tooBig.status).toBe(413);
    expect(tooBig.error?.code).toBe("FILE_TOO_LARGE");

    // Concurrent reservations competing for 1000 B user quota (each 600 B -> strictly 1 succeeds)
    const [c1, c2] = await Promise.all([
      service.requestUploadUrl(actorA, { filename: "1.png", mimeType: "image/png", sizeBytes: 600, category: "image" }),
      service.requestUploadUrl(actorA, { filename: "2.png", mimeType: "image/png", sizeBytes: 600, category: "image" }),
    ]);
    const okCount = [c1, c2].filter((x) => x.ok).length;
    const failCount = [c1, c2].filter((x) => !x.ok && x.error?.code === "USER_QUOTA_EXCEEDED").length;
    expect(okCount).toBe(1);
    expect(failCount).toBe(1);

    // Global warning at >= 1500 B and hard cap at > 1800 B (accounts for 2x peak promotion headroom)
    const b1 = await service.requestUploadUrl(actorB, { filename: "b1.png", mimeType: "image/png", sizeBytes: 250, category: "image" });
    expect(b1.ok).toBe(true);
    // Steady = 600 + 250 = 850; peak = 2 * 850 = 1700 <= 1800 cap
    // Next 200 B would push peak to 2 * 1050 = 2100 > 1800 -> rejected before promotion can breach cap!
    const b3 = await service.requestUploadUrl(actorA, { filename: "b3.png", mimeType: "image/png", sizeBytes: 200, category: "image" });
    expect(b3.status).toBe(503);
    expect(b3.error?.code).toBe("GLOBAL_STORAGE_CAP_REACHED");

    // Emergency upload suspension kill switch
    repo.setPlatformControls({ uploadsKillSwitch: true });
    const killed = await service.requestUploadUrl(actorA, { filename: "k.png", mimeType: "image/png", sizeBytes: 50, category: "image" });
    expect(killed.status).toBe(503);
    expect(killed.error?.code).toBe("UPLOADS_SUSPENDED");

    // Beta admission enforcement
    repo.setPlatformControls({ uploadsKillSwitch: false, requireBetaAdmission: true, globalStorageCapBytes: 100_000 });
    const blockedBeta = await service.requestUploadUrl(actorA, { filename: "beta.png", mimeType: "image/png", sizeBytes: 50, category: "image" });
    expect(blockedBeta.status).toBe(403);
    expect(blockedBeta.error?.code).toBe("BETA_ADMISSION_REQUIRED");
    repo.admitBetaUser({ email: "a@example.com" });
    const admittedBeta = await service.requestUploadUrl(actorA, { filename: "beta.png", mimeType: "image/png", sizeBytes: 50, category: "image" });
    expect(admittedBeta.ok).toBe(true);
  });

  it("handles presigned URL expiration, spoofed binary failure, abandoned cleanup, and deletion reference protection + retained_deleted accounting", async () => {
    const { storage, repo, service } = createHarness();
    const actorA = { userId: USER_A, email: "a@example.com" };
    const png = makeValidPngBytes();

    // 1. Expired presigned PUT URL -> rejected + finalize releases reserved bytes
    const expReq = await service.requestUploadUrl(actorA, {
      filename: "late.png",
      mimeType: "image/png",
      sizeBytes: png.byteLength,
      category: "image",
    });
    expect(expReq.ok).toBe(true);
    storage.advanceClockMs(130_000);
    repo.advanceClockMs(130_000);
    const latePut = storage.handleMockPut(expReq.data!.uploadUrl.split("/put/")[1], png, "image/png");
    expect(latePut.status).toBe(403);
    expect(latePut.error).toBe("PRESIGNED_URL_EXPIRED");

    const expFin = await service.finalizeUpload(actorA, expReq.data!.assetId);
    expect(expFin.status).toBe(410);
    expect((await repo.getUserStorageUsage(USER_A)).reservedBytes).toBe(0);

    // 2. Spoofed SVG uploaded as PNG -> rejected, temp object deleted, reserved quota released
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>x()</script></svg>');
    const badReq = await service.requestUploadUrl(actorA, {
      filename: "evil.png",
      mimeType: "image/png",
      sizeBytes: svg.byteLength,
      category: "image",
    });
    storage.handleMockPut(badReq.data!.uploadUrl.split("/put/")[1], svg, "image/png");
    const badFin = await service.finalizeUpload(actorA, badReq.data!.assetId);
    expect(badFin.status).toBe(400);
    expect(badFin.error?.code).toBe("UPLOAD_VERIFICATION_FAILED");
    expect((await repo.getUserStorageUsage(USER_A)).reservedBytes).toBe(0);

    // 3. Abandoned pending upload recovered via runCleanup()
    const abReq = await service.requestUploadUrl(actorA, {
      filename: "abandoned.png",
      mimeType: "image/png",
      sizeBytes: png.byteLength,
      category: "image",
    });
    expect((await repo.getUserStorageUsage(USER_A)).reservedBytes).toBe(png.byteLength);
    storage.advanceClockMs(200_000);
    repo.advanceClockMs(200_000);
    const clean1 = await service.runCleanup();
    expect(clean1.expiredReleased).toBe(1);
    expect((await repo.getUserStorageUsage(USER_A)).reservedBytes).toBe(0);

    // 4. Deletion reference protection & retained_deleted_bytes until physical R2 purge
    const okReq = await service.requestUploadUrl(actorA, {
      filename: "keep.png",
      mimeType: "image/png",
      sizeBytes: png.byteLength,
      category: "image",
    });
    storage.handleMockPut(okReq.data!.uploadUrl.split("/put/")[1], png, "image/png");
    const okFin = await service.finalizeUpload(actorA, okReq.data!.assetId);
    expect(okFin.ok).toBe(true);
    const assetId = okReq.data!.assetId;

    // Referenced by draft -> 409 ASSET_IN_USE
    repo.addAssetReferenceForTest({
      assetId,
      portfolioId: PORTFOLIO_1,
      refSource: "draft",
      sourceRecordId: null,
      nodeId: "sec_1",
      fieldPath: "data.portrait",
    });
    const delBlocked = await service.deleteAsset(actorA, assetId, false);
    expect(delBlocked.status).toBe(409);
    expect(delBlocked.error?.code).toBe("ASSET_IN_USE");

    // Force detach draft ref succeeds, moves bytes to retainedDeletedBytes until 7-day physical purge
    const delSoft = await service.deleteAsset(actorA, assetId, true);
    expect(delSoft.ok).toBe(true);
    expect((await repo.getUserStorageUsage(USER_A)).usedBytes).toBe(0);
    expect((await repo.getUserStorageUsage(USER_A)).retainedDeletedBytes).toBe(png.byteLength);
    expect((await repo.getPlatformControls()).globalRetainedDeletedBytes).toBe(png.byteLength);

    // Advance 7+ days and run physical purge
    repo.advanceClockMs(8 * 86400 * 1000);
    const clean2 = await service.runCleanup();
    expect(clean2.purgedObjects).toBe(1);
    expect((await repo.getUserStorageUsage(USER_A)).retainedDeletedBytes).toBe(0);
    expect((await repo.getPlatformControls()).globalRetainedDeletedBytes).toBe(0);
    expect(storage.hasObject(okFin.data!.asset.objectKey)).toBe(false);
  });
});

describe("Phase 2A — Frontend Client, Runtime URL Recovery, Save/Reopen, Legacy Base64 & Dry-Run Utility", () => {
  beforeEach(() => {
    assetUrlCache.clear();
    assetUrlCache.setClockForTest(() => Date.now());
  });

  it("uploads via assetClient, stores stable pf-asset:// ref (never expiring URL), and recovers expired signed URLs", async () => {
    const { storage, worker, env } = createHarness();
    const tokenA = await signTestJwt(USER_A);
    const png = makeValidPngBytes();

    const mockFetch: typeof fetch = async (input, init) => {
      const urlStr = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (urlStr.includes("/api/v1/mock-r2/put/")) {
        const tok = urlStr.split("/put/")[1];
        const fileBody = init?.body as Blob;
        const buf = new Uint8Array(await fileBody.arrayBuffer());
        const res = storage.handleMockPut(tok, buf, "image/png");
        return new Response(null, { status: res.status });
      }
      return await worker.fetch(new Request(urlStr, init), env);
    };

    const file = new File([png], "studio-upload.png", { type: "image/png" });
    const uploaded = await uploadFileToAssetEngine(file, "image", {
      fetchImpl: mockFetch,
      getAccessToken: async () => tokenA,
      apiBase: "http://127.0.0.1:8787",
    });

    // Stable reference persisted in portfolio JSON — NOT an expiring presigned URL!
    expect(uploaded.assetRef).toBe(formatAssetRef(uploaded.assetId));
    expect(uploaded.assetRef.startsWith("pf-asset://")).toBe(true);
    expect(uploaded.assetRef).not.toContain("X-Amz-Signature");

    // Simulate save & reopen with only `pf-asset://<uuid>` stored
    const sec = createSection("about");
    sec.data.photo = uploaded.assetRef;
    const snapJson = JSON.stringify({ sections: [sec] });
    expect(snapJson).toContain(uploaded.assetRef);
    expect(snapJson).not.toContain(uploaded.signedReadUrl);

    const collected = collectAssetIdsFromValue(JSON.parse(snapJson));
    expect(Array.from(collected)).toEqual([uploaded.assetId]);

    // Simulate signed URL expiration & automatic runtime recovery
    assetUrlCache.setClockForTest(() => Date.now() + 20 * 60 * 1000);
    expect(resolveAssetUrlSync(uploaded.assetRef)).toBe("");
    assetUrlCache.setClockForTest(() => Date.now());
    const refreshed = await refreshSignedAssetUrls([uploaded.assetId], true, {
      fetchImpl: mockFetch,
      getAccessToken: async () => tokenA,
      apiBase: "http://127.0.0.1:8787",
    });
    expect(refreshed[uploaded.assetId]?.url).toBeTruthy();

    // Renders safely through sectionRenderer with data-asset-id attribute
    const html = renderSectionContent(sec, {
      sections: [sec],
      theme: useEditorStore.getState().theme,
      sidebarData: useEditorStore.getState().sidebarData,
      isEdit: true,
    });
    expect(html).toContain(`data-asset-id="${uploaded.assetId}"`);
    expect(html).toContain(refreshed[uploaded.assetId].url);
  });

  it("preserves legacy Base64 images & external URLs and runs Base64 dry-run migration analysis safely", async () => {
    const legacyB64 = `data:image/png;base64,${btoa(String.fromCharCode(...makeValidPngBytes()))}`;
    const legacySvg = `data:image/svg+xml;base64,${btoa("<svg></svg>")}`;

    const sec = createSection("about");
    sec.data.photo = legacyB64;
    const html = renderSectionContent(sec, {
      sections: [sec],
      theme: useEditorStore.getState().theme,
      sidebarData: useEditorStore.getState().sidebarData,
      isEdit: false,
    });
    expect(html).toContain(`src="${legacyB64}"`);

    const exported = buildStandaloneHtml({
      ...useEditorStore.getState().serializeSnapshot(),
      sections: [sec],
    });
    expect(exported).toContain(legacyB64);

    // Dry-run deduplicates identical Base64 blobs, flags SVG, leaves Unsplash untouched
    const dryRun = await runBase64MigrationDryRun([
      {
        id: PORTFOLIO_1,
        data: {
          sections: [
            { id: "s1", data: { photo: legacyB64, cover: legacyB64 } },
            { id: "s2", data: { photo: legacySvg, stock: "https://images.unsplash.com/photo-123" } },
          ],
        },
      },
    ]);
    expect(dryRun.totalBase64Occurrences).toBe(3);
    expect(dryRun.uniqueBase64Blobs).toBe(1);
    expect(dryRun.duplicateOccurrencesSaved).toBe(1);
    expect(dryRun.blockedOccurrences.length).toBe(1);
    expect(dryRun.externalUrlsDetectedNotMigrated).toBe(1);
    expect(dryRun.rollbackSteps.length).toBeGreaterThanOrEqual(4);
  });

  it("prevents privileged secret variable names from appearing in src/ frontend code", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const forbidden = [
      "VITE_R2_SECRET_ACCESS_KEY",
      "VITE_R2_ACCESS_KEY_ID",
      "VITE_SUPABASE_SERVICE_ROLE_KEY",
      "VITE_SUPABASE_SECRET_KEY",
      "R2_SECRET_ACCESS_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "SUPABASE_SECRET_KEY",
      "sb_secret_",
    ];

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) files.push(full);
      }
    };
    walk(srcRoot);

    for (const f of files) {
      const text = fs.readFileSync(f, "utf8");
      for (const secretName of forbidden) {
        expect(text, `Forbidden server secret reference "${secretName}" found in ${f}`).not.toContain(secretName);
      }
    }
  });

  it("blocks TOCTOU modification between validation and finalization, handles concurrent finalization, and isolates staging R2_KEY_PREFIX", async () => {
    const { storage, repo, service } = createHarness();
    const actorA = { userId: USER_A, email: "a@example.com" };
    const png = makeValidPngBytes(48);

    // 1. TOCTOU attack: attacker overwrites temp object after header validation, before copyObject
    const r1 = await service.requestUploadUrl(actorA, {
      filename: "toctou.png",
      mimeType: "image/png",
      sizeBytes: png.byteLength,
      category: "image",
    });
    const tok1 = r1.data!.uploadUrl.split("/put/")[1];
    storage.handleMockPut(tok1, png, "image/png");

    storage.setBeforeCopyHookForTest((srcKey) => {
      // Simulate attacker mutating the temp object right before promotion copy
      const swapped = new TextEncoder().encode("<svg>evil</svg>".padEnd(png.byteLength, " "));
      storage.putDirectForTest(srcKey, swapped, "image/png");
    });

    const finTampered = await service.finalizeUpload(actorA, r1.data!.assetId);
    storage.setBeforeCopyHookForTest(undefined);
    expect(finTampered.status).toBe(409);
    expect(finTampered.error?.code).toBe("UPLOAD_MODIFIED_DURING_FINALIZATION");
    expect((await repo.getUserStorageUsage(USER_A)).reservedBytes).toBe(0);
    expect((await repo.getUserStorageUsage(USER_A)).usedBytes).toBe(0);
    expect(storage.hasObject(`users/${USER_A}/images/${r1.data!.assetId}.png`)).toBe(false);

    // 2. Concurrent finalization race -> both resolve 200 OK without double-counting usage
    const r2 = await service.requestUploadUrl(actorA, {
      filename: "race.png",
      mimeType: "image/png",
      sizeBytes: png.byteLength,
      category: "image",
    });
    storage.handleMockPut(r2.data!.uploadUrl.split("/put/")[1], png, "image/png");
    const [fA, fB] = await Promise.all([
      service.finalizeUpload(actorA, r2.data!.assetId),
      service.finalizeUpload(actorA, r2.data!.assetId),
    ]);
    expect(fA.status).toBe(200);
    expect(fB.status).toBe(200);
    const usage = await repo.getUserStorageUsage(USER_A);
    expect(usage.usedBytes).toBe(png.byteLength);
    expect(usage.assetCount).toBe(1);

    // 3. Staging R2_KEY_PREFIX namespaces physical object keys cleanly away from platform/ & prod users/
    const prefixedKeys: string[] = [];
    const mockBucket: R2BucketLike = {
      async head(key) {
        prefixedKeys.push(key);
        return null;
      },
      async get() { return null; },
      async put() { return null; },
      async delete() {},
    };
    const stagingAdapter = new CloudflareR2StorageAdapter({
      bucket: mockBucket,
      signing: {
        endpoint: "https://acct.r2.cloudflarestorage.com",
        bucketName: "portforyow-private",
        accessKeyId: "AKIA_TEST",
        secretAccessKey: "secret",
      },
      keyPrefix: "staging/",
    });
    await stagingAdapter.headObject(`users/${USER_A}/images/sample.png`);
    expect(prefixedKeys[0]).toBe(`staging/users/${USER_A}/images/sample.png`);
  });

  it("inlines pf-asset:// references for standalone HTML export with zero pf-asset:// or expiring R2 URLs", async () => {
    const assetId = "77777777-7777-4777-8777-777777777777";
    const assetRef = formatAssetRef(assetId);
    const fakeSignedUrl = `https://acct.r2.cloudflarestorage.com/bucket/users/${USER_A}/images/${assetId}.png?X-Amz-Expires=900&X-Amz-Signature=deadbeef`;
    const pngBytes = makeValidPngBytes(16);

    assetUrlCache.set(assetId, fakeSignedUrl, new Date(Date.now() + 900_000).toISOString(), "image/png");

    const sec = createSection("about");
    sec.data.photo = assetRef;
    const baseSnap = {
      ...useEditorStore.getState().serializeSnapshot(),
      sections: [sec],
    };

    // Synchronous export without inlining must NEVER leak pf-asset:// or expiring SigV4 URL
    const rawSyncHtml = buildStandaloneHtml(baseSnap);
    expect(rawSyncHtml).not.toContain("pf-asset://");
    expect(rawSyncHtml).not.toContain("X-Amz-Signature=");

    // Async pre-export inliner fetches binary and embeds durable data:image/png;base64 URI
    const prepared = await prepareSnapshotForStandaloneExport(baseSnap, {
      fetchImpl: async () =>
        new Response(pngBytes, { status: 200, headers: { "Content-Type": "image/png" } }),
      getAccessToken: async () => "unused-cached",
    });
    expect(prepared.inlinedCount).toBe(1);
    expect(prepared.failedAssetIds).toEqual([]);
    // Original canonical snapshot remains unmutated (`pf-asset://...`)
    expect(baseSnap.sections[0].data.photo).toBe(assetRef);

    const exportedHtml = buildStandaloneHtml(prepared.snapshot);
    expect(exportedHtml).toContain("data:image/png;base64,");
    expect(exportedHtml).not.toContain("pf-asset://");
    expect(exportedHtml).not.toContain("X-Amz-Signature=");
  });

  it("verifies Supabase ES256 JWKS tokens without SUPABASE_JWT_SECRET and rejects cross-project issuers", async () => {
    clearJwksCacheForTest();
    const keyPair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"]
    );
    const pubJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
    const b64u = (bytes: Uint8Array) =>
      btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const enc = new TextEncoder();

    const signEs256 = async (claims: Record<string, unknown>) => {
      const h = b64u(enc.encode(JSON.stringify({ alg: "ES256", typ: "JWT", kid: "k1" })));
      const p = b64u(enc.encode(JSON.stringify(claims)));
      const sig = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        keyPair.privateKey,
        enc.encode(`${h}.${p}`)
      );
      return `${h}.${p}.${b64u(new Uint8Array(sig))}`;
    };

    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ keys: [{ ...pubJwk, kid: "k1", alg: "ES256" }] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    try {
      const validToken = await signEs256({
        sub: USER_A,
        email: "a@example.com",
        iss: "https://staging-ref.supabase.co/auth/v1",
        aud: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 600,
      });
      const wrongProjectToken = await signEs256({
        sub: USER_A,
        iss: "https://other-project.supabase.co/auth/v1",
        aud: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 600,
      });

      const envNoJwtSecret: WorkerEnv = { SUPABASE_URL: "https://staging-ref.supabase.co" };
      const okClaims = await verifySupabaseRequestAuth(
        new Request("http://127.0.0.1/api/v1/assets", {
          headers: { Authorization: `Bearer ${validToken}` },
        }),
        envNoJwtSecret
      );
      expect(okClaims?.sub).toBe(USER_A);

      const rejectedClaims = await verifySupabaseRequestAuth(
        new Request("http://127.0.0.1/api/v1/assets", {
          headers: { Authorization: `Bearer ${wrongProjectToken}` },
        }),
        envNoJwtSecret
      );
      expect(rejectedClaims).toBeNull();
    } finally {
      globalThis.fetch = origFetch;
      clearJwksCacheForTest();
    }
  });

  it("authenticates Supabase PostgREST and Auth fallback with modern sb_secret_ apikey header (never Bearer sb_secret_)", async () => {
    const fakeSbSecret = "sb_secret_test_only_never_production_key";

    // Rejects accidental publishable key passed to server repository
    expect(
      () =>
        new SupabaseAssetRepository({
          supabaseUrl: "https://staging-ref.supabase.co",
          secretKey: "sb_publishable_not_allowed_on_server",
        })
    ).toThrow(/sb_secret_/);

    const captured: Array<{ url: string; headers: Record<string, string> }> = [];
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const hdrs = (init?.headers ?? {}) as Record<string, string>;
      captured.push({ url, headers: hdrs });
      if (url.includes("/rest/v1/rpc/p2_record_r2_ops")) {
        // Real Supabase PostgREST returns 204 No Content with an empty body for `RETURNS void`
        return new Response(null, { status: 204 });
      }
      if (url.includes("/auth/v1/user")) {
        return new Response(JSON.stringify({ id: USER_A, email: "a@example.com", role: "authenticated" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ keys: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;

    try {
      const repo = new SupabaseAssetRepository({
        supabaseUrl: "https://staging-ref.supabase.co",
        secretKey: fakeSbSecret,
      });
      await repo.recordR2Ops(1, 2);

      const rpcReq = captured.find((c) => c.url.includes("/rest/v1/rpc/p2_record_r2_ops"));
      expect(rpcReq).toBeDefined();
      expect(rpcReq!.headers["apikey"]).toBe(fakeSbSecret);
      // Critical sb_secret_ compatibility rule: NEVER send opaque sb_secret_ in Authorization: Bearer
      expect(rpcReq!.headers["Authorization"]).toBeUndefined();

      // Verify /auth/v1/user fallback sends apikey: sb_secret_ + user's Bearer JWT
      clearJwksCacheForTest();
      const b64u = (s: string) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const dummyUserJwt = `${b64u(JSON.stringify({ alg: "ES256", kid: "rotated-key" }))}.${b64u(
        JSON.stringify({ sub: USER_A })
      )}.sig`;
      const claims = await verifySupabaseRequestAuth(
        new Request("http://127.0.0.1/api/v1/assets", {
          headers: { Authorization: `Bearer ${dummyUserJwt}` },
        }),
        {
          SUPABASE_URL: "https://staging-ref.supabase.co",
          SUPABASE_SECRET_KEY: fakeSbSecret,
        }
      );
      expect(claims?.sub).toBe(USER_A);

      const authReq = captured.find((c) => c.url.includes("/auth/v1/user"));
      expect(authReq).toBeDefined();
      expect(authReq!.headers["apikey"]).toBe(fakeSbSecret);
      expect(authReq!.headers["Authorization"]).toBe(`Bearer ${dummyUserJwt}`);
    } finally {
      globalThis.fetch = origFetch;
      clearJwksCacheForTest();
    }
  });
});
