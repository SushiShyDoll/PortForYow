import {
  extractAssetReferencesFromDocumentV2,
  migrateV1ToV2,
  validateAndNormalizeDocument,
  v2ToV1Snapshot,
} from "@/domain/document/migrations";
import { authService } from "@/services/supabase/auth";
import { supabase } from "@/services/supabase/client";
import {
  PortfolioRevisionConflictError,
  portfoliosService,
} from "@/services/supabase/portfolios";
import type { PortfolioRecord } from "@/types/supabase";

export type VersionReason = "manual" | "pre_migration" | "pre_publish" | "restore_backup";

export interface PortfolioVersionRecord {
  id: string;
  portfolio_id: string;
  user_id: string;
  version_number: number;
  schema_version: number;
  doc_revision: number;
  reason: VersionReason;
  label: string;
  pinned: boolean;
  snapshot: Record<string, unknown>;
  created_at: string;
}

export interface VersionQuotaSummary {
  unpinnedCount: number;
  maxUnpinned: number;
  pinnedCount: number;
  maxPinned: number;
}

export const VERSION_QUOTA_DEFAULTS = {
  maxUnpinned: 10,
  maxPinned: 5,
  maxSnapshotBytes: 2 * 1024 * 1024,
} as const;

export function summarizeVersionQuotas(versions: PortfolioVersionRecord[]): VersionQuotaSummary {
  let unpinnedCount = 0;
  let pinnedCount = 0;
  for (const v of versions) {
    if (v.pinned) pinnedCount++;
    else unpinnedCount++;
  }
  return {
    unpinnedCount,
    maxUnpinned: VERSION_QUOTA_DEFAULTS.maxUnpinned,
    pinnedCount,
    maxPinned: VERSION_QUOTA_DEFAULTS.maxPinned,
  };
}

export function formatVersionError(errorCode: string): string {
  switch (errorCode) {
    case "PINNED_LIMIT_REACHED":
      return `Maximum ${VERSION_QUOTA_DEFAULTS.maxPinned} pinned checkpoints reached for this portfolio.`;
    case "SNAPSHOT_TOO_LARGE":
      return "This portfolio snapshot exceeds the 2 MiB version limit (likely due to large legacy Base64 images). Replace embedded images with R2 assets to save a checkpoint.";
    case "FORBIDDEN":
    case "FORBIDDEN_USER_MISMATCH":
      return "You do not have permission to manage versions for this portfolio.";
    case "PORTFOLIO_NOT_FOUND":
      return "Portfolio not found.";
    default:
      return `Version operation rejected (${errorCode}).`;
  }
}

export interface VersionServiceDeps {
  listVersions?: (portfolioId: string) => Promise<PortfolioVersionRecord[]>;
  createCheckpoint?: (
    portfolioId: string,
    opts: { reason?: VersionReason; label?: string; pinned?: boolean }
  ) => Promise<{ versionId: string; versionNumber: number; prunedCount: number }>;
  getPortfolio?: (portfolioId: string) => Promise<PortfolioRecord>;
  saveAtomic?: typeof portfoliosService.saveAtomic;
}

export const portfolioVersionsService = {
  async list(portfolioId: string): Promise<PortfolioVersionRecord[]> {
    const user = await authService.getUser();
    if (!user) throw new Error("You must be signed in to view version history.");
    const { data, error } = await supabase
      .from("portfolio_versions")
      .select(
        "id, portfolio_id, user_id, version_number, schema_version, doc_revision, reason, label, pinned, snapshot, created_at"
      )
      .eq("portfolio_id", portfolioId)
      .order("version_number", { ascending: false });
    if (error) throw error;
    return (data ?? []) as PortfolioVersionRecord[];
  },

  async createCheckpoint(
    portfolioId: string,
    opts: { reason?: VersionReason; label?: string; pinned?: boolean } = {}
  ): Promise<{ versionId: string; versionNumber: number; prunedCount: number }> {
    try {
      return await portfoliosService.createVersionCheckpoint(portfolioId, opts);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const codeMatch = msg.match(/\(([A-Z0-9_]+)\)/);
      if (codeMatch) {
        throw new Error(formatVersionError(codeMatch[1]));
      }
      throw err;
    }
  },

  /**
   * Non-destructive historical restore with strict revision-conflict enforcement:
   * 1. Verifies the live cloud `doc_revision` matches `expectedRevision` (unless
   *    `allowOverwriteNewer: true` was explicitly confirmed by the user after a conflict).
   * 2. Creates an automatic `reason = 'restore_backup'` checkpoint of the current live
   *    portfolio BEFORE restoring so no work is ever lost.
   * 3. Validates & extracts `pf-asset://` references from the target version snapshot
   *    and saves atomically via `p3_save_portfolio_with_assets` (enforcing ownership &
   *    optimistic concurrency in one transaction).
   */
  async restoreVersion(
    portfolioId: string,
    targetVersion: PortfolioVersionRecord,
    opts: {
      expectedRevision?: number;
      expectedUpdatedAt?: string;
      allowOverwriteNewer?: boolean;
    },
    deps: VersionServiceDeps = {}
  ): Promise<{
    restoredRecord: PortfolioRecord;
    backupVersionNumber: number;
  }> {
    const getPortfolio = deps.getPortfolio ?? ((id) => portfoliosService.get(id));
    const createCheckpoint =
      deps.createCheckpoint ?? ((id, o) => this.createCheckpoint(id, o));
    const saveAtomic = deps.saveAtomic ?? portfoliosService.saveAtomic.bind(portfoliosService);

    const liveRecord = await getPortfolio(portfolioId);
    if (
      !opts.allowOverwriteNewer &&
      opts.expectedRevision !== undefined &&
      liveRecord.doc_revision !== undefined &&
      liveRecord.doc_revision !== opts.expectedRevision
    ) {
      throw new PortfolioRevisionConflictError(
        `A newer revision (v${liveRecord.doc_revision}) exists in the cloud. Confirm restore explicitly to avoid losing newer changes.`,
        {
          currentRevision: liveRecord.doc_revision,
          currentUpdatedAt: liveRecord.updated_at,
        }
      );
    }

    // Step 1: Non-destructive safety checkpoint of the current cloud state BEFORE restoring
    const backup = await createCheckpoint(portfolioId, {
      reason: "restore_backup",
      label: `Auto-backup before restoring v${targetVersion.version_number}`,
      pinned: false,
    });

    // Step 2: Normalize snapshot & extract asset references for atomic ownership/ref sync
    const normalized = validateAndNormalizeDocument(targetVersion.snapshot, {
      documentId: portfolioId,
      templateId: liveRecord.template_id ?? null,
      description: liveRecord.description ?? "",
    });
    const assetRefs =
      normalized.ok && normalized.document
        ? extractAssetReferencesFromDocumentV2(normalized.document)
        : [];
    const snapV1 =
      normalized.ok && normalized.document
        ? v2ToV1Snapshot(normalized.document)
        : null;
    const restoredName = snapV1?.title || liveRecord.name;
    const restoredHandle = snapV1?.handle || liveRecord.handle;

    // Step 3: Atomic save guarded by optimistic revision lock (unless user confirmed overwrite)
    const restoredRecord = await saveAtomic(
      portfolioId,
      {
        name: restoredName,
        handle: restoredHandle,
        description: liveRecord.description,
        template_id: liveRecord.template_id,
        mode: snapV1?.mode || liveRecord.mode,
        status: liveRecord.status,
        theme_bg: snapV1?.theme?.bg || liveRecord.theme_bg,
        theme_accent: snapV1?.theme?.accent || liveRecord.theme_accent,
        theme_text: snapV1?.theme?.text || liveRecord.theme_text,
        section_count: snapV1?.sections?.length ?? liveRecord.section_count,
        data: targetVersion.snapshot,
      },
      {
        expectedRevision: opts.allowOverwriteNewer
          ? undefined
          : (opts.expectedRevision ?? liveRecord.doc_revision),
        expectedUpdatedAt: opts.allowOverwriteNewer
          ? undefined
          : (opts.expectedUpdatedAt ?? liveRecord.updated_at),
        schemaVersion: targetVersion.schema_version ?? 1,
        assetRefs,
        forceOverwrite: Boolean(opts.allowOverwriteNewer),
      }
    );

    return {
      restoredRecord,
      backupVersionNumber: backup.versionNumber,
    };
  },
};

export function extractAssetRefsForCurrentSnapshot(
  snap: Parameters<typeof migrateV1ToV2>[0],
  portfolioId: string
) {
  const v2 = migrateV1ToV2(snap, { documentId: portfolioId });
  return extractAssetReferencesFromDocumentV2(v2);
}
