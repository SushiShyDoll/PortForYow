import { describe, expect, it } from "vitest";
import worker, { resolveRuntimeFlags } from "../../worker/index";
import { extractBearerToken, verifyHs256Jwt } from "../../worker/lib/auth";
import type { WorkerEnv } from "../../worker/types";

function createMockEnv(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  return {
    APP_ENV: "test",
    FLAG_R2_UPLOADS: "false",
    FLAG_MANAGED_PUBLISH: "false",
    FLAG_MEYU_LLM: "false",
    FLAG_BYOA_PUBLISH: "false",
    FLAG_BETA_INVITE_ONLY: "true",
    ASSETS: {
      fetch: async (req: Request) =>
        new Response(`SPA:${new URL(req.url).pathname}`, {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
    },
    ...overrides,
  };
}

async function signTestHs256(payload: Record<string, unknown>, secret: string): Promise<string> {
  const b64u = (str: string) =>
    btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const header = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64u(JSON.stringify(payload));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${header}.${body}`)
  );
  const sigStr = String.fromCharCode(...new Uint8Array(sigBuf));
  return `${header}.${body}.${b64u(sigStr)}`;
}

describe("Phase 1 Workstream E — Cloudflare Worker Foundation", () => {
  it("serves /api/v1/health with JSON status and security headers", async () => {
    const res = await worker.fetch(new Request("http://127.0.0.1:8787/api/v1/health"), createMockEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const json = (await res.json()) as { ok: boolean; runtime: string; env: string };
    expect(json.ok).toBe(true);
    expect(json.runtime).toBe("cloudflare-worker");
    expect(json.env).toBe("test");
  });

  it("serves /api/v1/config/runtime with zero-budget MVP feature flags disabled by default", async () => {
    const res = await worker.fetch(
      new Request("http://127.0.0.1:8787/api/v1/config/runtime"),
      createMockEnv()
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; features: ReturnType<typeof resolveRuntimeFlags> };
    expect(json.ok).toBe(true);
    expect(json.features).toEqual({
      r2Uploads: false,
      managedPublish: false,
      meyuLlm: false,
      byoaPublish: false,
      betaInviteOnly: true,
      uploadsKillSwitch: false,
    });
  });

  it("returns 404 JSON for unknown /api/* paths instead of SPA HTML", async () => {
    const res = await worker.fetch(new Request("http://127.0.0.1:8787/api/v1/nope"), createMockEnv());
    expect(res.status).toBe(404);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toBe("Not Found");
  });

  it("rejects oversized API payloads with 413 Payload Too Large", async () => {
    const res = await worker.fetch(
      new Request("http://127.0.0.1:8787/api/v1/health", {
        method: "POST",
        headers: { "content-length": String(600 * 1024) },
      }),
      createMockEnv()
    );
    expect(res.status).toBe(413);
  });

  it("returns 405 Method Not Allowed for POST /api/v1/health", async () => {
    const res = await worker.fetch(
      new Request("http://127.0.0.1:8787/api/v1/health", { method: "POST" }),
      createMockEnv()
    );
    expect(res.status).toBe(405);
  });

  it("delegates SPA routes to ASSETS binding", async () => {
    const res = await worker.fetch(new Request("http://127.0.0.1:8787/studio?template=noir-editorial"), createMockEnv());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("SPA:/studio");
  });

  it("verifies valid WebCrypto HS256 JWTs and rejects tampered or expired tokens", async () => {
    const secret = "unit-test-only-jwt-secret-not-production";
    const now = Math.floor(Date.now() / 1000);
    const validToken = await signTestHs256({ sub: "user-123", exp: now + 300 }, secret);
    const expiredToken = await signTestHs256({ sub: "user-123", exp: now - 10 }, secret);

    const req = new Request("http://127.0.0.1:8787/api/v1/health", {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    expect(extractBearerToken(req)).toBe(validToken);

    const claims = await verifyHs256Jwt(validToken, secret, now);
    expect(claims?.sub).toBe("user-123");
    expect(await verifyHs256Jwt(expiredToken, secret, now)).toBeNull();
    expect(await verifyHs256Jwt(validToken, "wrong-secret", now)).toBeNull();
  });
});
