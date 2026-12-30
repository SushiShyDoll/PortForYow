import { supabase } from "@/services/supabase/client";
import { assetUrlCache, formatAssetRef } from "./assetResolver";

export interface UploadedAssetResult {
  assetId: string;
  assetRef: string; // stable `pf-asset://<uuid>` stored in portfolio JSON (never expiring URL)
  signedReadUrl: string;
  readUrlExpiresAt: string;
  sizeBytes: number;
  mimeType: string;
}

export interface AssetClientDeps {
  fetchImpl?: typeof fetch;
  getAccessToken?: () => Promise<string | null>;
  apiBase?: string;
}

export function isR2AssetEngineEnabled(): boolean {
  const envVal = (import.meta.env.VITE_ENABLE_R2_ASSETS as string | undefined) ?? "false";
  return envVal.trim().toLowerCase() === "true";
}

async function defaultGetAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/**
 * Executes the full authenticated 3-step direct-to-R2 upload lifecycle:
 * 1. Request short-lived presigned PUT URL (reserves quota atomically)
 * 2. Direct browser PUT to R2 temporary key
 * 3. Finalize upload (server validates binary header, promotes to immutable final key, signs GET URL)
 */
export async function uploadFileToAssetEngine(
  file: File,
  category: "image" | "video" | "generated" | "thumbnail" = "image",
  deps: AssetClientDeps = {}
): Promise<UploadedAssetResult> {
  const fetchFn = deps.fetchImpl ?? fetch;
  const apiBase = (deps.apiBase ?? "").replace(/\/+$/, "");
  const token = await (deps.getAccessToken ?? defaultGetAccessToken)();
  if (!token) {
    throw new Error("Please sign in before uploading cloud assets.");
  }

  // Step 1: Reserve quota & obtain temporary presigned PUT URL
  const reserveRes = await fetchFn(`${apiBase}/api/v1/assets/upload-url`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      filename: file.name || "upload.png",
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      category,
    }),
  });

  const reserveJson = (await reserveRes.json()) as {
    ok: boolean;
    data?: {
      assetId: string;
      uploadUrl: string;
      requiredHeaders: Record<string, string>;
      expiresAt: string;
    };
    error?: { code?: string; message?: string };
  };

  if (!reserveRes.ok || !reserveJson.ok || !reserveJson.data) {
    throw new Error(reserveJson.error?.message || `Upload reservation failed (${reserveRes.status})`);
  }

  const { assetId, uploadUrl, requiredHeaders } = reserveJson.data;

  // Step 2: Direct PUT to presigned temporary key
  const putRes = await fetchFn(uploadUrl, {
    method: "PUT",
    headers: requiredHeaders,
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(`Direct asset upload failed (${putRes.status})`);
  }

  // Step 3: Finalize & promote to immutable final key
  const finRes = await fetchFn(`${apiBase}/api/v1/assets/${encodeURIComponent(assetId)}/finalize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  });

  const finJson = (await finRes.json()) as {
    ok: boolean;
    data?: {
      asset: { id: string; sizeBytes: number; mimeType: string };
      signedReadUrl: string;
      readUrlExpiresAt: string;
    };
    error?: { code?: string; message?: string };
  };

  if (!finRes.ok || !finJson.ok || !finJson.data) {
    throw new Error(finJson.error?.message || `Upload verification failed (${finRes.status})`);
  }

  assetUrlCache.set(
    finJson.data.asset.id,
    finJson.data.signedReadUrl,
    finJson.data.readUrlExpiresAt,
    finJson.data.asset.mimeType
  );

  return {
    assetId: finJson.data.asset.id,
    assetRef: formatAssetRef(finJson.data.asset.id),
    signedReadUrl: finJson.data.signedReadUrl,
    readUrlExpiresAt: finJson.data.readUrlExpiresAt,
    sizeBytes: finJson.data.asset.sizeBytes,
    mimeType: finJson.data.asset.mimeType,
  };
}

/**
 * Hydrates or refreshes runtime signed GET URLs for any `pf-asset://<uuid>` IDs
 * that are missing from `assetUrlCache` or within 2 minutes of expiry.
 */
export async function refreshSignedAssetUrls(
  assetIds: string[],
  forceRefresh = false,
  deps: AssetClientDeps = {}
): Promise<Record<string, { url: string; expiresAt: string; mimeType?: string }>> {
  const needed = Array.from(
    new Set(
      assetIds
        .map((id) => id.trim().toLowerCase())
        .filter((id) => forceRefresh || !assetUrlCache.getFreshUrl(id))
    )
  );
  if (needed.length === 0) return {};

  const fetchFn = deps.fetchImpl ?? fetch;
  const apiBase = (deps.apiBase ?? "").replace(/\/+$/, "");
  const token = await (deps.getAccessToken ?? defaultGetAccessToken)();
  if (!token) return {};

  const res = await fetchFn(`${apiBase}/api/v1/assets/sign-read`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ assetIds: needed.slice(0, 64) }),
  });

  if (!res.ok) return {};
  const json = (await res.json()) as {
    ok: boolean;
    data?: { urls: Record<string, { url: string; expiresAt: string; mimeType?: string }> };
  };
  if (!json.ok || !json.data?.urls) return {};

  assetUrlCache.setBatch(json.data.urls);
  return json.data.urls;
}

export interface LibraryAssetItem {
  id: string;
  ownerId: string | null;
  scope: "user" | "platform";
  category: string;
  objectKey: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number | null;
  height?: number | null;
  durationSec?: number | null;
  uploadStatus: string;
  licenseMeta?: Record<string, unknown>;
  createdAt: string;
}

export interface AuthoritativeQuotaUsage {
  usedBytes: number;
  reservedBytes: number;
  totalAccountedBytes: number;
  quotaBytes: number;
  remainingBytes: number;
  assetCount: number;
  percentUsed: number;
}

export class AssetInUseError extends Error {
  public readonly code: "ASSET_IN_USE" | "ASSET_LOCKED_BY_SNAPSHOT";

  constructor(message: string, code: "ASSET_IN_USE" | "ASSET_LOCKED_BY_SNAPSHOT" = "ASSET_IN_USE") {
    super(message);
    this.name = "AssetInUseError";
    this.code = code;
  }
}

export function normalizeQuotaUsage(raw: {
  usedBytes?: number;
  reservedBytes?: number;
  quotaBytes?: number;
  assetCount?: number;
}): AuthoritativeQuotaUsage {
  const usedBytes = Math.max(0, Number(raw?.usedBytes) || 0);
  const reservedBytes = Math.max(0, Number(raw?.reservedBytes) || 0);
  const quotaBytes = Math.max(1, Number(raw?.quotaBytes) || 50 * 1024 * 1024);
  const totalAccountedBytes = usedBytes + reservedBytes;
  const remainingBytes = Math.max(0, quotaBytes - totalAccountedBytes);
  const percentUsed = Math.min(100, Math.round((totalAccountedBytes / quotaBytes) * 100));
  return {
    usedBytes,
    reservedBytes,
    totalAccountedBytes,
    quotaBytes,
    remainingBytes,
    assetCount: Math.max(0, Number(raw?.assetCount) || 0),
    percentUsed,
  };
}

/**
 * Fetches the authenticated user's uploaded assets, shared platform assets,
 * and server-authoritative storage quota usage (used + reserved + retained bytes).
 */
export async function listAssetLibrary(
  includePlatform = true,
  deps: AssetClientDeps = {}
): Promise<{ items: LibraryAssetItem[]; usage: AuthoritativeQuotaUsage }> {
  const fetchFn = deps.fetchImpl ?? fetch;
  const apiBase = (deps.apiBase ?? "").replace(/\/+$/, "");
  const token = await (deps.getAccessToken ?? defaultGetAccessToken)();
  if (!token) {
    throw new Error("Sign in to browse your Asset Library.");
  }

  const query = includePlatform ? "" : "?scope=user";
  const res = await fetchFn(`${apiBase}/api/v1/assets${query}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = (await res.json()) as {
    ok: boolean;
    data?: {
      items: LibraryAssetItem[];
      usage: {
        usedBytes: number;
        reservedBytes: number;
        quotaBytes: number;
        assetCount: number;
      };
    };
    error?: { code?: string; message?: string };
  };
  if (!res.ok || !json.ok || !json.data) {
    throw new Error(json.error?.message || `Could not load assets (${res.status}).`);
  }
  return {
    items: json.data.items ?? [],
    usage: normalizeQuotaUsage(json.data.usage ?? {}),
  };
}

/**
 * Soft-deletes a user-owned asset via the Worker API.
 * Throws typed `AssetInUseError` when HTTP 409 indicates active portfolio drafts
 * or immutable version checkpoints still reference the asset.
 */
export async function deleteLibraryAsset(
  assetId: string,
  deps: AssetClientDeps = {}
): Promise<{ deleted: boolean; usage: AuthoritativeQuotaUsage }> {
  const fetchFn = deps.fetchImpl ?? fetch;
  const apiBase = (deps.apiBase ?? "").replace(/\/+$/, "");
  const token = await (deps.getAccessToken ?? defaultGetAccessToken)();
  if (!token) {
    throw new Error("Sign in to manage assets.");
  }

  const res = await fetchFn(`${apiBase}/api/v1/assets/${encodeURIComponent(assetId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = (await res.json()) as {
    ok: boolean;
    data?: {
      deleted: boolean;
      usage: {
        usedBytes: number;
        reservedBytes: number;
        quotaBytes: number;
        assetCount: number;
      };
    };
    error?: { code?: string; message?: string };
  };

  if (res.status === 409 || json.error?.code === "ASSET_IN_USE" || json.error?.code === "ASSET_LOCKED_BY_SNAPSHOT") {
    const code =
      json.error?.code === "ASSET_LOCKED_BY_SNAPSHOT"
        ? "ASSET_LOCKED_BY_SNAPSHOT"
        : "ASSET_IN_USE";
    throw new AssetInUseError(
      json.error?.message ||
        "This asset is still referenced by a saved portfolio draft or version checkpoint and cannot be deleted.",
      code
    );
  }

  if (!res.ok || !json.ok || !json.data) {
    throw new Error(json.error?.message || `Could not delete asset (${res.status}).`);
  }

  assetUrlCache.invalidate(assetId);
  return {
    deleted: Boolean(json.data.deleted),
    usage: normalizeQuotaUsage(json.data.usage ?? {}),
  };
}
