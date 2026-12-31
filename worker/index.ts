import type { AssetRepository } from "./assets/AssetRepository";
import { AssetService } from "./assets/AssetService";
import { SupabaseAssetRepository } from "./assets/SupabaseAssetRepository";
import { jsonResponse } from "./lib/headers";
import { handleAssetApiRequest } from "./routes/assets";
import { CloudflareR2StorageAdapter } from "./storage/CloudflareR2StorageAdapter";
import type { StorageAdapter } from "./storage/StorageAdapter";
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
    uploadsKillSwitch: parseFlag(env.UPLOADS_KILL_SWITCH, false),
  };
}

export interface WorkerRuntimeOverrides {
  assetService?: AssetService;
  storage?: StorageAdapter;
  assetRepo?: AssetRepository;
}

interface BuiltAssetContext {
  service: AssetService;
  flushMetrics: () => Promise<void>;
}

function buildAssetServiceFromEnv(
  env: WorkerEnv,
  overrides?: WorkerRuntimeOverrides
): BuiltAssetContext | null {
  if (overrides?.assetService) {
    return { service: overrides.assetService, flushMetrics: async () => {} };
  }

  const repo =
    overrides?.assetRepo ??
    (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY
      ? new SupabaseAssetRepository({
          supabaseUrl: env.SUPABASE_URL,
          secretKey: env.SUPABASE_SECRET_KEY,
        })
      : null);

  const endpoint =
    env.R2_ENDPOINT ||
    (env.R2_ACCOUNT_ID ? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : "");

  // Coalesce R2 operation counters per-request so multi-op calls (e.g. finalize: head+range+copy+delete)
  // emit ONE Supabase metrics RPC instead of 4-5 redundant HTTPS TLS round-trips.
  let pendingClassA = 0;
  let pendingClassB = 0;

  const storage =
    overrides?.storage ??
    (env.PORTFOLIO_ASSETS &&
    endpoint &&
    env.R2_BUCKET_NAME &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY
      ? new CloudflareR2StorageAdapter({
          bucket: env.PORTFOLIO_ASSETS,
          signing: {
            endpoint,
            bucketName: env.R2_BUCKET_NAME,
            accessKeyId: env.R2_ACCESS_KEY_ID,
            secretAccessKey: env.R2_SECRET_ACCESS_KEY,
          },
          keyPrefix: env.R2_KEY_PREFIX,
          metrics: repo
            ? {
                onClassAOp: (n) => {
                  pendingClassA += n;
                },
                onClassBOp: (n) => {
                  pendingClassB += n;
                },
              }
            : undefined,
        })
      : null);

  if (!repo || !storage) return null;
  return {
    service: new AssetService(storage, repo),
    flushMetrics: async () => {
      if (pendingClassA > 0 || pendingClassB > 0) {
        const a = pendingClassA;
        const b = pendingClassB;
        pendingClassA = 0;
        pendingClassB = 0;
        await repo.recordR2Ops(a, b).catch(() => {});
      }
    },
  };
}

interface WorkerExecutionContextLike {
  waitUntil?(promise: Promise<unknown>): void;
}

export function createWorkerHandler(overrides?: WorkerRuntimeOverrides) {
  return {
    async fetch(
      request: Request,
      env: WorkerEnv,
      ctx?: WorkerExecutionContextLike
    ): Promise<Response> {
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

        if (url.pathname.startsWith("/api/v1/assets")) {
          const flags = resolveRuntimeFlags(env);
          if (!flags.r2Uploads && !overrides?.assetService && !overrides?.storage) {
            return jsonResponse(
              {
                ok: false,
                error: {
                  code: "FEATURE_DISABLED",
                  message: "Cloudflare R2 Asset Engine is currently disabled by feature flag.",
                },
              },
              503
            );
          }

          const assetCtx = buildAssetServiceFromEnv(env, overrides);
          if (!assetCtx) {
            return jsonResponse(
              {
                ok: false,
                error: {
                  code: "ASSET_ENGINE_NOT_CONFIGURED",
                  message:
                    "Server-side R2 storage or Supabase service credentials are not configured yet.",
                },
              },
              503
            );
          }

          try {
            const res = await handleAssetApiRequest(request, env, assetCtx.service);
            if (ctx?.waitUntil) {
              ctx.waitUntil(assetCtx.flushMetrics());
            } else {
              await assetCtx.flushMetrics();
            }
            if (res) return res;
          } catch (err) {
            if (ctx?.waitUntil) {
              ctx.waitUntil(assetCtx.flushMetrics());
            }
            console.error("Asset API unhandled error:", err instanceof Error ? err.message : "unknown");
            return jsonResponse(
              {
                ok: false,
                error: {
                  code: "INTERNAL_ERROR",
                  message: "An unexpected server error occurred while processing the asset request.",
                },
              },
              500,
              { "Cache-Control": "private, no-store" }
            );
          }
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

    /**
     * Scheduled Cloudflare Cron handler for releasing expired `pending` reservations
     * and physically purging `deleting` objects past their 7-day grace window.
     */
    async scheduled(_controller: unknown, env: WorkerEnv): Promise<void> {
      const assetCtx = buildAssetServiceFromEnv(env, overrides);
      if (!assetCtx) return;
      await assetCtx.service.runCleanup();
      await assetCtx.flushMetrics();
    },
  };
}

export default createWorkerHandler();
