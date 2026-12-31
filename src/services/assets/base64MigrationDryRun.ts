/**
 * Non-destructive Dry-Run Migration Utility for Legacy Embedded Base64 Images.
 *
 * Scans portfolio documents in memory without modifying records, uploading objects,
 * or rehosting external Unsplash/HTTPS URLs. Produces:
 * - Exact embedded Base64 inventory with SHA-256 content deduplication
 * - Estimated per-user quota impact vs. 50 MiB free-tier limit
 * - Security flags for legacy inline SVG payloads
 * - External URL count (explicitly excluded from automatic rehosting pending license review)
 * - Explicit rollback procedure metadata
 */

const DATA_IMAGE_RE = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;
const EXTERNAL_URL_RE = /^https?:\/\//i;
const ALLOWED_MIGRATION_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export interface Base64Occurrence {
  portfolioId: string;
  fieldPath: string;
  mimeType: string;
  decodedBytes: number;
  sha256: string;
  allowedForR2: boolean;
  reason?: string;
}

export interface Base64DryRunReport {
  scannedPortfolios: number;
  totalBase64Occurrences: number;
  uniqueBase64Blobs: number;
  duplicateOccurrencesSaved: number;
  totalDecodedBytes: number;
  deduplicatedUploadBytes: number;
  exceedsUserQuota: boolean;
  userQuotaBytes: number;
  blockedOccurrences: Base64Occurrence[];
  externalUrlsDetectedNotMigrated: number;
  occurrences: Base64Occurrence[];
  rollbackSteps: string[];
}

function estimateBase64Bytes(b64: string): number {
  const clean = b64.replace(/\s+/g, "");
  const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

async function sha256HexString(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function runBase64MigrationDryRun(
  portfolios: Array<{ id: string; data: unknown }>,
  userQuotaBytes = 50 * 1024 * 1024
): Promise<Base64DryRunReport> {
  const occurrences: Base64Occurrence[] = [];
  const uniqueSizesByHash = new Map<string, number>();
  let externalUrlsDetectedNotMigrated = 0;

  async function walk(portfolioId: string, node: unknown, path: string): Promise<void> {
    if (typeof node === "string") {
      const m = DATA_IMAGE_RE.exec(node.trim());
      if (m) {
        const mimeType = m[1].toLowerCase();
        const b64 = m[2].replace(/\s+/g, "");
        const decodedBytes = estimateBase64Bytes(b64);
        const sha256 = await sha256HexString(b64);
        const allowedForR2 = ALLOWED_MIGRATION_MIMES.has(mimeType) && decodedBytes <= 10 * 1024 * 1024;
        const reason = !ALLOWED_MIGRATION_MIMES.has(mimeType)
          ? `Disallowed MIME type (${mimeType}); must be manually converted before migration.`
          : decodedBytes > 10 * 1024 * 1024
            ? "Exceeds 10 MiB single-image limit."
            : undefined;
        occurrences.push({
          portfolioId,
          fieldPath: path,
          mimeType,
          decodedBytes,
          sha256,
          allowedForR2,
          reason,
        });
        if (allowedForR2 && !uniqueSizesByHash.has(sha256)) {
          uniqueSizesByHash.set(sha256, decodedBytes);
        }
        return;
      }
      if (EXTERNAL_URL_RE.test(node.trim())) {
        externalUrlsDetectedNotMigrated += 1;
      }
      return;
    }

    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i += 1) {
        await walk(portfolioId, node[i], `${path}[${i}]`);
      }
      return;
    }

    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        await walk(portfolioId, v, path ? `${path}.${k}` : k);
      }
    }
  }

  for (const p of portfolios) {
    await walk(p.id, p.data, "data");
  }

  const totalDecodedBytes = occurrences.reduce((acc, o) => acc + o.decodedBytes, 0);
  const deduplicatedUploadBytes = Array.from(uniqueSizesByHash.values()).reduce((a, b) => a + b, 0);
  const blockedOccurrences = occurrences.filter((o) => !o.allowedForR2);
  const allowedCount = occurrences.length - blockedOccurrences.length;

  return {
    scannedPortfolios: portfolios.length,
    totalBase64Occurrences: occurrences.length,
    uniqueBase64Blobs: uniqueSizesByHash.size,
    duplicateOccurrencesSaved: Math.max(0, allowedCount - uniqueSizesByHash.size),
    totalDecodedBytes,
    deduplicatedUploadBytes,
    exceedsUserQuota: deduplicatedUploadBytes > userQuotaBytes,
    userQuotaBytes,
    blockedOccurrences,
    externalUrlsDetectedNotMigrated,
    occurrences,
    rollbackSteps: [
      "1. Before executing any live migration, take a full pg_dump backup using scripts/db-backup.ps1.",
      "2. Preserve pre-migration portfolios.data JSONB snapshots per portfolio ID before rewriting references.",
      "3. Upload deduplicated Base64 blobs to R2 and verify HeadObject + binary headers before updating JSONB.",
      "4. To roll back, restore the pre-migration portfolios.data JSONB (re-enabling embedded Base64 immediately) and defer R2 object cleanup until rollback verification completes.",
    ],
  };
}
