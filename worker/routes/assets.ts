import type { AssetService, AuthenticatedActor, FinalizeUploadInput, RequestUploadInput } from "../assets/AssetService";
import { verifySupabaseRequestAuth } from "../lib/auth";
import { jsonResponse } from "../lib/headers";
import type { WorkerEnv } from "../types";

const UUID_PARAM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_UPLOAD_CATEGORIES = new Set(["image", "video", "generated", "thumbnail"]);

function validateUploadUrlBody(raw: unknown): { ok: true; data: RequestUploadInput } | { ok: false; details: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, details: "Body must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  const filename = typeof obj.filename === "string" ? obj.filename.trim() : "";
  if (filename.length < 1 || filename.length > 255) {
    return { ok: false, details: "filename must be a non-empty string (1..255 chars)." };
  }
  const mimeType = typeof obj.mimeType === "string" ? obj.mimeType.trim() : "";
  if (mimeType.length < 3 || mimeType.length > 128) {
    return { ok: false, details: "mimeType must be a valid MIME string (3..128 chars)." };
  }
  if (typeof obj.sizeBytes !== "number" || !Number.isInteger(obj.sizeBytes) || obj.sizeBytes <= 0) {
    return { ok: false, details: "sizeBytes must be a positive integer." };
  }
  const category = obj.category === undefined ? "image" : obj.category;
  if (typeof category !== "string" || !ALLOWED_UPLOAD_CATEGORIES.has(category)) {
    return { ok: false, details: "category must be image, video, generated, or thumbnail." };
  }
  return {
    ok: true,
    data: {
      filename,
      mimeType,
      sizeBytes: obj.sizeBytes,
      category: category as RequestUploadInput["category"],
    },
  };
}

function validateFinalizeBody(raw: unknown): { ok: true; data: FinalizeUploadInput } | { ok: false } {
  if (raw === undefined || raw === null) return { ok: true, data: {} };
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false };
  const obj = raw as Record<string, unknown>;
  const out: FinalizeUploadInput = {};

  if (obj.width !== undefined && obj.width !== null) {
    if (typeof obj.width !== "number" || !Number.isInteger(obj.width) || obj.width <= 0 || obj.width > 16384) {
      return { ok: false };
    }
    out.width = obj.width;
  } else if (obj.width === null) {
    out.width = null;
  }

  if (obj.height !== undefined && obj.height !== null) {
    if (typeof obj.height !== "number" || !Number.isInteger(obj.height) || obj.height <= 0 || obj.height > 16384) {
      return { ok: false };
    }
    out.height = obj.height;
  } else if (obj.height === null) {
    out.height = null;
  }

  if (obj.durationSec !== undefined && obj.durationSec !== null) {
    if (
      typeof obj.durationSec !== "number" ||
      !Number.isFinite(obj.durationSec) ||
      obj.durationSec < 0 ||
      obj.durationSec > 3600
    ) {
      return { ok: false };
    }
    out.durationSec = obj.durationSec;
  } else if (obj.durationSec === null) {
    out.durationSec = null;
  }

  return { ok: true, data: out };
}

function validateSignReadBatchBody(raw: unknown): { ok: true; assetIds: string[] } | { ok: false } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false };
  const ids = (raw as Record<string, unknown>).assetIds;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 64) return { ok: false };
  for (const id of ids) {
    if (typeof id !== "string" || !UUID_PARAM_RE.test(id)) return { ok: false };
  }
  return { ok: true, assetIds: ids as string[] };
}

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
    const valid = validateUploadUrlBody(parsedJson.data);
    if (!valid.ok) {
      return jsonResponse(
        {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid upload request payload.",
            details: valid.details,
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
    const valid = validateSignReadBatchBody(parsedJson.data);
    if (!valid.ok) {
      return jsonResponse(
        { ok: false, error: { code: "VALIDATION_ERROR", message: "Provide 1-64 valid asset UUIDs." } },
        400,
        privateHeaders
      );
    }
    const result = await service.signReadBatch(auth.actor, valid.assetIds);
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
    const valid = validateFinalizeBody(parsedJson.data);
    if (!valid.ok) {
      return jsonResponse(
        { ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid finalize payload." } },
        400,
        privateHeaders
      );
    }
    const result = await service.finalizeUpload(auth.actor, assetId, valid.data);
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
