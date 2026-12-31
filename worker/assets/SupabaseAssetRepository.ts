import type {
  AssetRecord,
  AssetReferenceRecord,
  AssetReferenceSource,
  AssetRepository,
  FinalizeUploadParams,
  FinalizeUploadResult,
  PlatformControlsRecord,
  ReserveUploadParams,
  ReserveUploadResult,
  SoftDeleteResult,
  UserStorageUsageRecord,
} from "./AssetRepository";

interface SupabaseRestConfig {
  supabaseUrl: string;
  secretKey: string; // Modern opaque `sb_secret_...` key (never exposed to browser clients)
}

/**
 * Lightweight zero-dependency Supabase PostgREST + RPC client for Cloudflare Workers.
 * Authenticates via the `apikey` header using `SUPABASE_SECRET_KEY` (`sb_secret_...`),
 * which Supabase's API Gateway translates to the PostgreSQL `service_role` database role
 * for executing atomic `p2_*` RPCs (never sent as an `Authorization: Bearer` JWT).
 */
export class SupabaseAssetRepository implements AssetRepository {
  private readonly baseUrl: string;
  private readonly secretKey: string;

  constructor(config: SupabaseRestConfig) {
    const trimmedKey = config.secretKey.trim();
    if (!trimmedKey || trimmedKey.startsWith("sb_publishable_")) {
      throw new Error(
        "Invalid SUPABASE_SECRET_KEY: server repository requires a valid sb_secret_ key, not a publishable key."
      );
    }
    this.baseUrl = config.supabaseUrl.replace(/\/+$/, "");
    this.secretKey = trimmedKey;
  }

  private headers(extra: Record<string, string> = {}): Record<string, string> {
    // Official Supabase sb_secret_ convention: send opaque API keys strictly via `apikey`,
    // never as `Authorization: Bearer <sb_secret_...>` (which is reserved for user JWTs).
    return {
      apikey: this.secretKey,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  private async rpc<T>(fnName: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.baseUrl}/rest/v1/rpc/${fnName}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Supabase RPC ${fnName} failed (${res.status})`);
    }
    // PostgREST returns 204 No Content (empty body) for `RETURNS void` PostgreSQL RPCs
    if (res.status === 204) {
      return null as T;
    }
    const text = await res.text();
    if (!text.trim()) {
      return null as T;
    }
    return JSON.parse(text) as T;
  }

  private mapAssetRow(r: Record<string, unknown>): AssetRecord {
    return {
      id: String(r.id),
      ownerId: r.owner_id ? String(r.owner_id) : null,
      scope: r.scope as AssetRecord["scope"],
      category: r.category as AssetRecord["category"],
      storageProvider: String(r.storage_provider || "cloudflare_r2"),
      objectKey: String(r.object_key),
      tempObjectKey: r.temp_object_key ? String(r.temp_object_key) : null,
      originalFilename: String(r.original_filename),
      mimeType: String(r.mime_type),
      sizeBytes: Number(r.size_bytes ?? 0),
      reservedBytes: Number(r.reserved_bytes ?? 0),
      width: r.width != null ? Number(r.width) : null,
      height: r.height != null ? Number(r.height) : null,
      durationSec: r.duration_sec != null ? Number(r.duration_sec) : null,
      visibility: r.visibility as AssetRecord["visibility"],
      uploadStatus: r.upload_status as AssetRecord["uploadStatus"],
      sha256Hash: r.sha256_hash ? String(r.sha256_hash) : null,
      licenseMeta: (r.license_meta as Record<string, unknown>) ?? {},
      expiresAt: r.expires_at ? String(r.expires_at) : null,
      purgeAfter: r.purge_after ? String(r.purge_after) : null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  }

  async getPlatformControls(): Promise<PlatformControlsRecord> {
    const res = await fetch(`${this.baseUrl}/rest/v1/platform_controls?id=eq.1&select=*`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error(`Failed to fetch platform_controls (${res.status})`);
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const r = rows[0];
    if (!r) throw new Error("platform_controls row missing");
    return {
      maxRegisteredUsers: Number(r.max_registered_users),
      requireBetaAdmission: Boolean(r.require_beta_admission),
      defaultUserQuotaBytes: Number(r.default_user_quota_bytes),
      maxImageUploadBytes: Number(r.max_image_upload_bytes),
      maxVideoUploadBytes: Number(r.max_video_upload_bytes),
      globalStorageWarnBytes: Number(r.global_storage_warn_bytes),
      globalStorageCapBytes: Number(r.global_storage_cap_bytes),
      uploadRateLimitPerHour: Number(r.upload_rate_limit_per_hour),
      uploadRateLimitPerDay: Number(r.upload_rate_limit_per_day),
      enableR2Uploads: Boolean(r.enable_r2_uploads),
      uploadsKillSwitch: Boolean(r.uploads_kill_switch),
      globalUsedBytes: Number(r.global_used_bytes),
      globalReservedBytes: Number(r.global_reserved_bytes),
      globalRetainedDeletedBytes: Number(r.global_retained_deleted_bytes),
      globalPlatformBytes: Number(r.global_platform_bytes),
      r2ClassAOpsMonth: Number(r.r2_class_a_ops_month),
      r2ClassBOpsMonth: Number(r.r2_class_b_ops_month),
      r2OpsPeriod: String(r.r2_ops_period),
    };
  }

  async recordR2Ops(classADelta: number, classBDelta: number): Promise<void> {
    await this.rpc<null>("p2_record_r2_ops", {
      p_class_a_delta: classADelta,
      p_class_b_delta: classBDelta,
    });
  }

  async reserveUpload(params: ReserveUploadParams): Promise<ReserveUploadResult> {
    const rows = await this.rpc<Array<Record<string, unknown>>>("p2_reserve_asset_upload", {
      p_asset_id: params.assetId,
      p_user_id: params.userId,
      p_user_email: params.userEmail,
      p_category: params.category,
      p_temp_key: params.tempKey,
      p_original_filename: params.originalFilename,
      p_mime_type: params.mimeType,
      p_size_bytes: params.sizeBytes,
      p_ttl_seconds: params.ttlSeconds,
    });
    const r = rows[0];
    return {
      ok: Boolean(r?.ok),
      errorCode: r?.error_code ? String(r.error_code) : null,
      globalWarning: Boolean(r?.global_warning),
      expiresAt: r?.expires_at ? String(r.expires_at) : null,
      usage: r
        ? {
            userId: params.userId,
            usedBytes: Number(r.user_used_bytes ?? 0),
            reservedBytes: Number(r.user_reserved_bytes ?? 0),
            retainedDeletedBytes: 0,
            quotaBytes: Number(r.user_quota_bytes ?? 0),
            assetCount: 0,
          }
        : undefined,
    };
  }

  async finalizeUpload(params: FinalizeUploadParams): Promise<FinalizeUploadResult> {
    const rows = await this.rpc<Array<Record<string, unknown>>>("p2_finalize_asset_upload", {
      p_asset_id: params.assetId,
      p_user_id: params.userId,
      p_final_key: params.finalKey,
      p_actual_size_bytes: params.actualSizeBytes,
      p_verified_mime: params.verifiedMime,
      p_width: params.width,
      p_height: params.height,
      p_duration_sec: params.durationSec,
      p_sha256_hash: params.sha256Hash,
    });
    const r = rows[0];
    return {
      ok: Boolean(r?.ok),
      errorCode: r?.error_code ? String(r.error_code) : null,
      alreadyVerified: Boolean(r?.already_verified),
    };
  }

  async failUpload(assetId: string, userId: string): Promise<boolean> {
    return await this.rpc<boolean>("p2_fail_asset_upload", {
      p_asset_id: assetId,
      p_user_id: userId,
    });
  }

  async getAssetById(assetId: string): Promise<AssetRecord | null> {
    const res = await fetch(
      `${this.baseUrl}/rest/v1/assets?id=eq.${encodeURIComponent(assetId)}&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows[0] ? this.mapAssetRow(rows[0]) : null;
  }

  async getAssetsByIds(assetIds: string[]): Promise<AssetRecord[]> {
    if (assetIds.length === 0) return [];
    const unique = Array.from(new Set(assetIds));
    const list = unique.map((id) => encodeURIComponent(id)).join(",");
    const res = await fetch(
      `${this.baseUrl}/rest/v1/assets?id=in.(${list})&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAssetRow(r));
  }

  async listUserAssets(userId: string, includePlatform: boolean): Promise<AssetRecord[]> {
    const filter = includePlatform
      ? `or=(and(scope.eq.user,owner_id.eq.${encodeURIComponent(userId)},upload_status.eq.verified),and(scope.eq.platform,upload_status.eq.verified))`
      : `scope=eq.user&owner_id=eq.${encodeURIComponent(userId)}&upload_status=eq.verified`;
    const res = await fetch(
      `${this.baseUrl}/rest/v1/assets?${filter}&order=created_at.desc&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) throw new Error(`Failed to list assets (${res.status})`);
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAssetRow(r));
  }

  async getUserStorageUsage(userId: string): Promise<UserStorageUsageRecord> {
    const res = await fetch(
      `${this.baseUrl}/rest/v1/user_storage_usage?user_id=eq.${encodeURIComponent(userId)}&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) throw new Error(`Failed to read storage usage (${res.status})`);
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    const r = rows[0];
    if (!r) {
      const ctrl = await this.getPlatformControls();
      return {
        userId,
        usedBytes: 0,
        reservedBytes: 0,
        retainedDeletedBytes: 0,
        quotaBytes: ctrl.defaultUserQuotaBytes,
        assetCount: 0,
      };
    }
    return {
      userId,
      usedBytes: Number(r.used_bytes),
      reservedBytes: Number(r.reserved_bytes),
      retainedDeletedBytes: Number(r.retained_deleted_bytes),
      quotaBytes: Number(r.quota_bytes),
      assetCount: Number(r.asset_count),
    };
  }

  async softDeleteAsset(
    assetId: string,
    userId: string,
    forceDetach: boolean
  ): Promise<SoftDeleteResult> {
    const rows = await this.rpc<Array<Record<string, unknown>>>("p2_soft_delete_asset", {
      p_asset_id: assetId,
      p_user_id: userId,
      p_force_detach: forceDetach,
    });
    const r = rows[0];
    if (r?.ok) {
      return { ok: true, errorCode: null, references: [] };
    }
    let references: AssetReferenceRecord[] = [];
    if (r?.error_code === "ASSET_IN_USE" || r?.error_code === "ASSET_LOCKED_BY_SNAPSHOT") {
      const refRes = await fetch(
        `${this.baseUrl}/rest/v1/asset_references?asset_id=eq.${encodeURIComponent(assetId)}&select=*`,
        { headers: this.headers() }
      );
      if (refRes.ok) {
        const refRows = (await refRes.json()) as Array<Record<string, unknown>>;
        references = refRows.map((x) => ({
          id: String(x.id),
          assetId: String(x.asset_id),
          portfolioId: String(x.portfolio_id),
          refSource: x.ref_source as AssetReferenceSource,
          sourceRecordId: x.source_record_id ? String(x.source_record_id) : null,
          nodeId: String(x.node_id),
          fieldPath: String(x.field_path),
          createdAt: String(x.created_at),
        }));
      }
    }
    return {
      ok: false,
      errorCode: r?.error_code ? String(r.error_code) : "DELETE_FAILED",
      references,
    };
  }

  async completeAssetPurge(assetId: string): Promise<boolean> {
    return await this.rpc<boolean>("p2_complete_asset_purge", { p_asset_id: assetId });
  }

  async listExpiredPendingAssets(nowIso: string, limit = 50): Promise<AssetRecord[]> {
    const res = await fetch(
      `${this.baseUrl}/rest/v1/assets?upload_status=eq.pending&expires_at=lt.${encodeURIComponent(nowIso)}&limit=${limit}&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAssetRow(r));
  }

  async listPurgeableDeletingAssets(nowIso: string, limit = 50): Promise<AssetRecord[]> {
    const res = await fetch(
      `${this.baseUrl}/rest/v1/assets?upload_status=eq.deleting&purge_after=lte.${encodeURIComponent(nowIso)}&limit=${limit}&select=*`,
      { headers: this.headers() }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows.map((r) => this.mapAssetRow(r));
  }

  async syncPortfolioAssetReferences(
    portfolioId: string,
    _userId: string,
    refs: Array<{ assetId: string; nodeId: string; fieldPath: string; refSource?: AssetReferenceSource }>
  ): Promise<void> {
    await fetch(
      `${this.baseUrl}/rest/v1/asset_references?portfolio_id=eq.${encodeURIComponent(portfolioId)}&ref_source=eq.draft`,
      { method: "DELETE", headers: this.headers() }
    );
    if (refs.length === 0) return;
    await fetch(`${this.baseUrl}/rest/v1/asset_references`, {
      method: "POST",
      headers: this.headers({ Prefer: "resolution=ignore-duplicates" }),
      body: JSON.stringify(
        refs.map((r) => ({
          asset_id: r.assetId,
          portfolio_id: portfolioId,
          ref_source: r.refSource ?? "draft",
          node_id: r.nodeId,
          field_path: r.fieldPath,
        }))
      ),
    });
  }
}
