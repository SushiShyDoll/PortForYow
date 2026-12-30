import { z } from "zod";
import type { AssetService, AuthenticatedActor } from "../assets/AssetService";
import { verifySupabaseRequestAuth } from "../lib/auth";
import { jsonResponse } from "../lib/headers";
import type { WorkerEnv } from "../types";

const UUID_PARAM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const uploadUrlBodySchema = z.object({
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(3).max(128),
  sizeBytes: z.number().int().positive(),
  category: z.enum(["image", "video", "generated", "thumbnail"]).default("image"),
});

const finalizeBodySchema = z
  .object({
    width: z.number().int().positive().max(16384).nullable().optional(),
    height: z.number().int().positive().max(16384).nullable().optional(),
    durationSec: z.number().nonnegative().max(3600).nullable().optional(),
  })
  .optional();

const signReadBatchSchema = z.object({
  assetIds: z.array(z.string().regex(UUID_PARAM_RE)).min(1).max(64),
});

async function requireActor(
  request: Request,
  env: WorkerEnv
): Promise<{ actor: AuthenticatedActor } | { response: Response }> {
  const claims = await verifySupabaseRequestAuth(request, env);
  if (!claims) {
    return {
      response: jsonResponse(
        {
          ok: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Valid authentication token is required.",
          },
        },
        401,
        { "Cache-Control": "private, no-store" }
      ),
    };
  }
  return {
    actor: {
      userId: claims.sub,
      email: typeof claims.email === "string" ? claims.email : null,
    },
  };
}

async function parseJsonBody(request: Request): Promise<{ ok: true; data: unknown } | { ok: false }> {
  try {
    const text = await request.text();
    if (!text.trim()) return { ok: true, data: {} };
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

export async function handleAssetApiRequest(
  request: Request,
  env: WorkerEnv,
  service: AssetService
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!path.startsWith("/api/v1/assets")) return null;

  const privateHeaders = {
    "Cache-Control": "private, no-store, max-age=0",
    Vary: "Authorization",
  };

  // POST /api/v1/assets/upload-url
  if (path === "/api/v1/assets/upload-url") {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use POST" } }, 405, {
        Allow: "POST",
      });
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    if (env.UPLOADS_KILL_SWITCH?.toLowerCase() === "true") {
      return jsonResponse(
        {
          ok: false,
          error: { code: "UPLOADS_SUSPENDED", message: "Uploads are paused by emergency kill switch." },
        },
        503,
        privateHeaders
      );
    }

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_JSON", message: "Malformed JSON request body." } },
        400,
        privateHeaders
      );
    }
    const valid = uploadUrlBodySchema.safeParse(parsedJson.data);
    if (!valid.success) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid upload request payload.",
            details: valid.error.flatten(),
          },
        },
        400,
        privateHeaders
      );
    }

    const result = await service.requestUploadUrl(auth.actor, valid.data);
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  // POST /api/v1/assets/sign-read
  if (path === "/api/v1/assets/sign-read") {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use POST" } }, 405, {
        Allow: "POST",
      });
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_JSON", message: "Malformed JSON request body." } },
        400,
        privateHeaders
      );
    }
    const valid = signReadBatchSchema.safeParse(parsedJson.data);
    if (!valid.success) {
      return jsonResponse(
        { ok: false, error: { code: "VALIDATION_ERROR", message: "Provide 1-64 valid asset UUIDs." } },
        400,
        privateHeaders
      );
    }
    const result = await service.signReadBatch(auth.actor, valid.data.assetIds);
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  // GET /api/v1/assets
  if (path === "/api/v1/assets") {
    if (request.method !== "GET") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use GET" } }, 405, {
        Allow: "GET",
      });
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    const includePlatform = url.searchParams.get("scope") !== "user";
    const result = await service.listAssets(auth.actor, includePlatform);
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  // POST /api/v1/assets/:assetId/finalize
  const finalizeMatch = /^\/api\/v1\/assets\/([0-9a-f-]+)\/finalize$/i.exec(path);
  if (finalizeMatch) {
    if (request.method !== "POST") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use POST" } }, 405, {
        Allow: "POST",
      });
    }
    const assetId = finalizeMatch[1];
    if (!UUID_PARAM_RE.test(assetId)) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_ASSET_ID", message: "Invalid asset UUID." } },
        400,
        privateHeaders
      );
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    const parsedJson = await parseJsonBody(request);
    if (!parsedJson.ok) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_JSON", message: "Malformed JSON request body." } },
        400,
        privateHeaders
      );
    }
    const valid = finalizeBodySchema.safeParse(parsedJson.data);
    if (!valid.success) {
      return jsonResponse(
        { ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid finalize payload." } },
        400,
        privateHeaders
      );
    }
    const result = await service.finalizeUpload(auth.actor, assetId, valid.data ?? {});
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  // GET /api/v1/assets/:assetId/url
  const readUrlMatch = /^\/api\/v1\/assets\/([0-9a-f-]+)\/url$/i.exec(path);
  if (readUrlMatch) {
    if (request.method !== "GET") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use GET" } }, 405, {
        Allow: "GET",
      });
    }
    const assetId = readUrlMatch[1];
    if (!UUID_PARAM_RE.test(assetId)) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_ASSET_ID", message: "Invalid asset UUID." } },
        400,
        privateHeaders
      );
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    const result = await service.getSignedReadUrl(auth.actor, assetId);
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  // DELETE /api/v1/assets/:assetId
  const deleteMatch = /^\/api\/v1\/assets\/([0-9a-f-]+)$/i.exec(path);
  if (deleteMatch) {
    if (request.method !== "DELETE") {
      return jsonResponse({ ok: false, error: { code: "METHOD_NOT_ALLOWED", message: "Use DELETE" } }, 405, {
        Allow: "DELETE",
      });
    }
    const assetId = deleteMatch[1];
    if (!UUID_PARAM_RE.test(assetId)) {
      return jsonResponse(
        { ok: false, error: { code: "INVALID_ASSET_ID", message: "Invalid asset UUID." } },
        400,
        privateHeaders
      );
    }
    const auth = await requireActor(request, env);
    if ("response" in auth) return auth.response;

    const forceDetach = url.searchParams.get("forceDetach") === "true";
    const result = await service.deleteAsset(auth.actor, assetId, forceDetach);
    return jsonResponse(
      result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error },
      result.status,
      privateHeaders
    );
  }

  return jsonResponse({ ok: false, error: { code: "NOT_FOUND", message: "Asset route not found." } }, 404, privateHeaders);
}
