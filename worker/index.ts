import { jsonResponse } from "./lib/headers";
import type { RuntimeFeatureFlags, WorkerEnv } from "./types";

const MAX_API_BODY_BYTES = 512 * 1024; // 512 KB hard guard for JSON API routes

function parseFlag(raw: string | undefined, defaultValue: boolean): boolean {
  if (raw === undefined) return defaultValue;
  return raw.trim().toLowerCase() === "true";
}

export function resolveRuntimeFlags(env: WorkerEnv): RuntimeFeatureFlags {
  return {
    r2Uploads: parseFlag(env.FLAG_R2_UPLOADS, false),
    managedPublish: parseFlag(env.FLAG_MANAGED_PUBLISH, false),
    meyuLlm: parseFlag(env.FLAG_MEYU_LLM, false),
    byoaPublish: parseFlag(env.FLAG_BYOA_PUBLISH, false),
    betaInviteOnly: parseFlag(env.FLAG_BETA_INVITE_ONLY, true),
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      const contentLength = Number(request.headers.get("content-length") || "0");
      if (Number.isFinite(contentLength) && contentLength > MAX_API_BODY_BYTES) {
        return jsonResponse(
          { ok: false, error: "Payload Too Large", maxBytes: MAX_API_BODY_BYTES },
          413
        );
      }

      if (url.pathname === "/api/v1/health") {
        if (request.method !== "GET" && request.method !== "HEAD") {
          return jsonResponse({ ok: false, error: "Method Not Allowed" }, 405, {
            Allow: "GET, HEAD",
          });
        }
        return jsonResponse({
          ok: true,
          service: "portforyow-worker",
          runtime: "cloudflare-worker",
          env: env.APP_ENV || "development",
          timestamp: new Date().toISOString(),
        });
      }

      if (url.pathname === "/api/v1/config/runtime") {
        if (request.method !== "GET") {
          return jsonResponse({ ok: false, error: "Method Not Allowed" }, 405, {
            Allow: "GET",
          });
        }
        return jsonResponse({
          ok: true,
          env: env.APP_ENV || "development",
          features: resolveRuntimeFlags(env),
        });
      }

      return jsonResponse({ ok: false, error: "Not Found", path: url.pathname }, 404);
    }

    // Non-API routes are served by Cloudflare Workers Static Assets (SPA fallback via wrangler.jsonc)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse(
      { ok: false, error: "Static assets binding unavailable in this runtime context" },
      503
    );
  },
};
