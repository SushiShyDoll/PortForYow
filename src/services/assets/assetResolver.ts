/**
 * Stable asset reference URI helpers & in-memory presigned URL cache.
 *
 * Canonical portfolio documents NEVER persist expiring presigned URLs.
 * They store stable references of the form `pf-asset://<uuid>`, which are
 * resolved to short-lived signed read URLs at runtime in memory only.
 */

const ASSET_REF_PREFIX = "pf-asset://";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REFRESH_MARGIN_MS = 120_000; // Refresh 2 minutes before expiry

export interface CachedSignedAssetUrl {
  url: string;
  expiresAtMs: number;
  mimeType?: string;
}

export function isAssetRef(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (!value.startsWith(ASSET_REF_PREFIX)) return false;
  return UUID_RE.test(value.slice(ASSET_REF_PREFIX.length));
}

export function extractAssetId(value: unknown): string | null {
  if (!isAssetRef(value)) return null;
  return value.slice(ASSET_REF_PREFIX.length).toLowerCase();
}

export function formatAssetRef(assetId: string): string {
  const clean = assetId.trim().toLowerCase();
  if (!UUID_RE.test(clean)) {
    throw new Error(`Invalid asset UUID for reference: ${assetId}`);
  }
  return `${ASSET_REF_PREFIX}${clean}`;
}

export class AssetUrlCache {
  private readonly entries = new Map<string, CachedSignedAssetUrl>();
  private readonly listeners = new Set<() => void>();
  private nowFn: () => number;

  constructor(nowFn: () => number = () => Date.now()) {
    this.nowFn = nowFn;
  }

  public setClockForTest(nowFn: () => number): void {
    this.nowFn = nowFn;
  }

  public set(assetId: string, url: string, expiresAtIso: string, mimeType?: string): void {
    const id = assetId.trim().toLowerCase();
    const expiresAtMs = new Date(expiresAtIso).getTime();
    if (!Number.isFinite(expiresAtMs)) return;
    this.entries.set(id, { url, expiresAtMs, mimeType });
    this.notify();
  }

  public setBatch(
    urls: Record<string, { url: string; expiresAt: string; mimeType?: string }>
  ): void {
    let changed = false;
    for (const [id, info] of Object.entries(urls)) {
      const expiresAtMs = new Date(info.expiresAt).getTime();
      if (!Number.isFinite(expiresAtMs)) continue;
      this.entries.set(id.trim().toLowerCase(), {
        url: info.url,
        expiresAtMs,
        mimeType: info.mimeType,
      });
      changed = true;
    }
    if (changed) this.notify();
  }

  public getFreshUrl(assetId: string): string | null {
    const entry = this.entries.get(assetId.trim().toLowerCase());
    if (!entry) return null;
    if (this.nowFn() >= entry.expiresAtMs - REFRESH_MARGIN_MS) {
      return null;
    }
    return entry.url;
  }

  public getUsableUrl(assetId: string): string | null {
    const entry = this.entries.get(assetId.trim().toLowerCase());
    if (!entry) return null;
    if (this.nowFn() >= entry.expiresAtMs) {
      return null;
    }
    return entry.url;
  }

  public invalidate(assetId: string): void {
    if (this.entries.delete(assetId.trim().toLowerCase())) {
      this.notify();
    }
  }

  public clear(): void {
    if (this.entries.size > 0) {
      this.entries.clear();
      this.notify();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }
}

export const assetUrlCache = new AssetUrlCache();

/**
 * Resolves a stored image value for rendering:
 * - If `pf-asset://<uuid>`, returns the cached runtime presigned URL (or `""` until hydrated).
 * - Otherwise returns the original string (legacy Base64 or external HTTPS URL) untouched.
 */
export function resolveAssetUrlSync(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const id = extractAssetId(raw);
  if (!id) return raw;
  return assetUrlCache.getUsableUrl(id) ?? "";
}

/**
 * Recursively collects all stable `pf-asset://<uuid>` IDs referenced in any portfolio object.
 */
export function collectAssetIdsFromValue(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    const id = extractAssetId(value);
    if (id) out.add(id);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectAssetIdsFromValue(item, out);
    return out;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) {
      collectAssetIdsFromValue(v, out);
    }
  }
  return out;
}
