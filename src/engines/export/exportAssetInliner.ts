import { ALLOWED_UPLOAD_IMAGE_MIMES } from "@/domain/security/sanitizers";
import { refreshSignedAssetUrls, type AssetClientDeps } from "@/services/assets/assetClient";
import {
  assetUrlCache,
  collectAssetIdsFromValue,
  extractAssetId,
} from "@/services/assets/assetResolver";
import type { EditorDocumentSnapshot } from "@/types/editor";

const MAX_INLINE_EXPORT_TOTAL_BYTES = 25 * 1024 * 1024; // 25 MiB safeguard for single-file HTML export

export interface ExportInlineResult {
  snapshot: EditorDocumentSnapshot;
  inlinedCount: number;
  failedAssetIds: string[];
  totalInlinedBytes: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function deepRewriteAssetRefs(value: unknown, dataUriByAssetId: Map<string, string>): unknown {
  if (typeof value === "string") {
    const id = extractAssetId(value);
    if (!id) return value;
    return dataUriByAssetId.get(id) ?? "";
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepRewriteAssetRefs(item, dataUriByAssetId));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = deepRewriteAssetRefs(v, dataUriByAssetId);
    }
    return out;
  }
  return value;
}

/**
 * Prepares a cloned export-only snapshot where every `pf-asset://<uuid>` reference is
 * resolved and inlined as a self-contained raster `data:<mime>;base64,...` URI so exported
 * standalone HTML NEVER contains unusable `pf-asset://` URIs or expiring private R2 URLs.
 *
 * Canonical editor state is NEVER mutated. Legacy Base64 and external HTTPS URLs are preserved untouched.
 */
export async function prepareSnapshotForStandaloneExport(
  snapshot: EditorDocumentSnapshot,
  deps: AssetClientDeps = {}
): Promise<ExportInlineResult> {
  const assetIds = Array.from(collectAssetIdsFromValue(snapshot));
  if (assetIds.length === 0) {
    return {
      snapshot,
      inlinedCount: 0,
      failedAssetIds: [],
      totalInlinedBytes: 0,
    };
  }

  const fetchFn = deps.fetchImpl ?? fetch;
  await refreshSignedAssetUrls(assetIds, false, deps);

  const dataUriByAssetId = new Map<string, string>();
  const failedAssetIds: string[] = [];
  let totalInlinedBytes = 0;

  for (const id of assetIds) {
    const signedUrl = assetUrlCache.getUsableUrl(id);
    if (!signedUrl) {
      failedAssetIds.push(id);
      continue;
    }

    try {
      const res = await fetchFn(signedUrl);
      if (!res.ok) {
        failedAssetIds.push(id);
        continue;
      }
      const rawMime = (res.headers.get("content-type") || "image/png").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_UPLOAD_IMAGE_MIMES.has(rawMime)) {
        failedAssetIds.push(id);
        continue;
      }
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength === 0 || totalInlinedBytes + bytes.byteLength > MAX_INLINE_EXPORT_TOTAL_BYTES) {
        failedAssetIds.push(id);
        continue;
      }
      totalInlinedBytes += bytes.byteLength;
      dataUriByAssetId.set(id, `data:${rawMime};base64,${bytesToBase64(bytes)}`);
    } catch {
      failedAssetIds.push(id);
    }
  }

  const cloned = deepRewriteAssetRefs(snapshot, dataUriByAssetId) as EditorDocumentSnapshot;
  return {
    snapshot: cloned,
    inlinedCount: dataUriByAssetId.size,
    failedAssetIds,
    totalInlinedBytes,
  };
}
