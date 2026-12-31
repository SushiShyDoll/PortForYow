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

const MIB = 1024 * 1024;
const GIB = 1024 * MIB;

export function createDefaultPlatformControls(
  overrides: Partial<PlatformControlsRecord> = {}
): PlatformControlsRecord {
  const now = new Date();
  return {
    maxRegisteredUsers: 20,
    requireBetaAdmission: false,
    defaultUserQuotaBytes: 50 * MIB,
    maxImageUploadBytes: 10 * MIB,
    maxVideoUploadBytes: 20 * MIB,
    globalStorageWarnBytes: 7 * GIB,
    globalStorageCapBytes: 9 * GIB,
    uploadRateLimitPerHour: 10,
    uploadRateLimitPerDay: 30,
    enableR2Uploads: true,
    uploadsKillSwitch: false,
    globalUsedBytes: 0,
    globalReservedBytes: 0,
    globalRetainedDeletedBytes: 0,
    globalPlatformBytes: 0,
    r2ClassAOpsMonth: 0,
    r2ClassBOpsMonth: 0,
    r2OpsPeriod: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`,
    ...overrides,
  };
}

/**
 * Isolated, synchronous-atomic in-memory AssetRepository mirroring all PostgreSQL RPC
 * invariants (deterministic accounting, rate limits, beta allowlist, reference locks,
 * idempotent finalize, and retained-deleted bytes until physical purge).
 */
export class MemoryAssetRepository implements AssetRepository {
  private controls: PlatformControlsRecord;
  private readonly approvedUsers = new Set<string>();
  private readonly approvedEmails = new Set<string>();
  private readonly usageByUser = new Map<string, UserStorageUsageRecord>();
  private readonly assetsById = new Map<string, AssetRecord>();
  private readonly references: AssetReferenceRecord[] = [];
  private readonly rateBuckets = new Map<string, number>();
  private clockOffsetMs = 0;

  constructor(controlsOverrides: Partial<PlatformControlsRecord> = {}) {
    this.controls = createDefaultPlatformControls(controlsOverrides);
  }

  public advanceClockMs(deltaMs: number): void {
    this.clockOffsetMs += deltaMs;
  }

  public nowMs(): number {
    return Date.now() + this.clockOffsetMs;
  }

  public setPlatformControls(patch: Partial<PlatformControlsRecord>): void {
    this.controls = { ...this.controls, ...patch };
  }

  public admitBetaUser(opts: { userId?: string; email?: string }): void {
    if (opts.userId) this.approvedUsers.add(opts.userId.toLowerCase());
    if (opts.email) this.approvedEmails.add(opts.email.trim().toLowerCase());
  }

  public seedPlatformAsset(asset: AssetRecord): void {
    this.assetsById.set(asset.id, { ...asset });
    this.controls.globalPlatformBytes += asset.sizeBytes;
  }

  public addAssetReferenceForTest(ref: Omit<AssetReferenceRecord, "id" | "createdAt">): void {
    this.references.push({
      ...ref,
      id: crypto.randomUUID(),
      createdAt: new Date(this.nowMs()).toISOString(),
    });
  }

  async getPlatformControls(): Promise<PlatformControlsRecord> {
    return { ...this.controls };
  }

  async recordR2Ops(classADelta: number, classBDelta: number): Promise<void> {
    this.controls.r2ClassAOpsMonth += Math.max(0, classADelta);
    this.controls.r2ClassBOpsMonth += Math.max(0, classBDelta);
  }

  private getOrCreateUsage(userId: string): UserStorageUsageRecord {
    const existing = this.usageByUser.get(userId);
    if (existing) return existing;
    const fresh: UserStorageUsageRecord = {
      userId,
      usedBytes: 0,
      reservedBytes: 0,
      retainedDeletedBytes: 0,
      quotaBytes: this.controls.defaultUserQuotaBytes,
      assetCount: 0,
    };
    this.usageByUser.set(userId, fresh);
    return fresh;
  }

  private checkAndIncRateLimit(key: string, windowSeconds: number, limit: number): boolean {
    const windowBucket = Math.floor(this.nowMs() / 1000 / windowSeconds);
    const fullKey = `${key}:${windowBucket}`;
    const next = (this.rateBuckets.get(fullKey) ?? 0) + 1;
    this.rateBuckets.set(fullKey, next);
    return next <= limit;
  }

  async reserveUpload(params: ReserveUploadParams): Promise<ReserveUploadResult> {
    const c = this.controls;
    if (c.uploadsKillSwitch || !c.enableR2Uploads) {
      return { ok: false, errorCode: "UPLOADS_SUSPENDED", globalWarning: false, expiresAt: null };
    }

    if (c.requireBetaAdmission) {
      const uidOk = this.approvedUsers.has(params.userId.toLowerCase());
      const emailOk = params.userEmail
        ? this.approvedEmails.has(params.userEmail.trim().toLowerCase())
        : false;
      if (!uidOk && !emailOk) {
        return {
          ok: false,
          errorCode: "BETA_ADMISSION_REQUIRED",
          globalWarning: false,
          expiresAt: null,
        };
      }
    }

    const maxSingle =
      params.category === "video" ? c.maxVideoUploadBytes : c.maxImageUploadBytes;
    if (params.sizeBytes <= 0 || params.sizeBytes > maxSingle) {
      return { ok: false, errorCode: "FILE_TOO_LARGE", globalWarning: false, expiresAt: null };
    }

    if (!this.checkAndIncRateLimit(`upload:hour:${params.userId}`, 3600, c.uploadRateLimitPerHour)) {
      return { ok: false, errorCode: "RATE_LIMIT_HOURLY", globalWarning: false, expiresAt: null };
    }
    if (!this.checkAndIncRateLimit(`upload:day:${params.userId}`, 86400, c.uploadRateLimitPerDay)) {
      return { ok: false, errorCode: "RATE_LIMIT_DAILY", globalWarning: false, expiresAt: null };
    }

    const usage = this.getOrCreateUsage(params.userId);
    const projectedUser =
      usage.usedBytes + usage.reservedBytes + usage.retainedDeletedBytes + params.sizeBytes;
    if (projectedUser > usage.quotaBytes) {
      return {
        ok: false,
        errorCode: "USER_QUOTA_EXCEEDED",
        globalWarning: false,
        expiresAt: null,
        usage: { ...usage },
      };
    }

    // Account for transient 2x peak occupancy while tempKey and finalKey coexist during promotion
    const projectedGlobalPeak =
      c.globalUsedBytes +
      c.globalReservedBytes * 2 +
      c.globalRetainedDeletedBytes +
      c.globalPlatformBytes +
      params.sizeBytes * 2;

    if (projectedGlobalPeak > c.globalStorageCapBytes) {
      return {
        ok: false,
        errorCode: "GLOBAL_STORAGE_CAP_REACHED",
        globalWarning: true,
        expiresAt: null,
        usage: { ...usage },
      };
    }

    const projectedGlobalSteady =
      c.globalUsedBytes +
      c.globalReservedBytes +
      c.globalRetainedDeletedBytes +
      c.globalPlatformBytes +
      params.sizeBytes;

    const nowIso = new Date(this.nowMs()).toISOString();
    const expiresAt = new Date(this.nowMs() + Math.max(30, params.ttlSeconds) * 1000).toISOString();

    const record: AssetRecord = {
      id: params.assetId,
      ownerId: params.userId,
      scope: "user",
      category: params.category,
      storageProvider: params.storageProvider,
      objectKey: params.tempKey,
      tempObjectKey: params.tempKey,
      originalFilename: params.originalFilename,
      mimeType: params.mimeType,
      sizeBytes: params.sizeBytes,
      reservedBytes: params.sizeBytes,
      width: null,
      height: null,
      durationSec: null,
      visibility: "private",
      uploadStatus: "pending",
      sha256Hash: null,
      licenseMeta: {},
      expiresAt,
      purgeAfter: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.assetsById.set(record.id, record);
    usage.reservedBytes += params.sizeBytes;
    c.globalReservedBytes += params.sizeBytes;
    c.r2ClassAOpsMonth += 1;

    return {
      ok: true,
      errorCode: null,
      globalWarning: projectedGlobalSteady >= c.globalStorageWarnBytes,
      expiresAt,
      usage: { ...usage },
    };
  }

  async finalizeUpload(params: FinalizeUploadParams): Promise<FinalizeUploadResult> {
    const asset = this.assetsById.get(params.assetId);
    if (!asset || asset.ownerId !== params.userId) {
      return { ok: false, errorCode: "ASSET_NOT_FOUND", alreadyVerified: false };
    }
    if (asset.uploadStatus === "verified") {
      return { ok: true, errorCode: null, alreadyVerified: true };
    }
    if (asset.uploadStatus !== "pending") {
      return { ok: false, errorCode: "INVALID_UPLOAD_STATE", alreadyVerified: false };
    }
    if (params.actualSizeBytes <= 0 || params.actualSizeBytes > asset.reservedBytes) {
      return { ok: false, errorCode: "SIZE_MISMATCH", alreadyVerified: false };
    }

    const usage = this.getOrCreateUsage(params.userId);
    const reserved = asset.reservedBytes;
    asset.objectKey = params.finalKey;
    asset.mimeType = params.verifiedMime;
    asset.sizeBytes = params.actualSizeBytes;
    asset.reservedBytes = 0;
    asset.width = params.width ?? asset.width;
    asset.height = params.height ?? asset.height;
    asset.durationSec = params.durationSec ?? asset.durationSec;
    asset.sha256Hash = params.sha256Hash ?? asset.sha256Hash;
    asset.uploadStatus = "verified";
    asset.expiresAt = null;
    asset.updatedAt = new Date(this.nowMs()).toISOString();

    usage.reservedBytes = Math.max(0, usage.reservedBytes - reserved);
    usage.usedBytes += params.actualSizeBytes;
    usage.assetCount += 1;

    this.controls.globalReservedBytes = Math.max(0, this.controls.globalReservedBytes - reserved);
    this.controls.globalUsedBytes += params.actualSizeBytes;
    this.controls.r2ClassAOpsMonth += 2;

    return { ok: true, errorCode: null, alreadyVerified: false };
  }

  async failUpload(assetId: string, userId: string): Promise<boolean> {
    const asset = this.assetsById.get(assetId);
    if (!asset || asset.ownerId !== userId || asset.uploadStatus !== "pending") {
      return false;
    }
    const reserved = asset.reservedBytes;
    asset.uploadStatus = "failed";
    asset.reservedBytes = 0;
    asset.updatedAt = new Date(this.nowMs()).toISOString();

    const usage = this.getOrCreateUsage(userId);
    usage.reservedBytes = Math.max(0, usage.reservedBytes - reserved);
    this.controls.globalReservedBytes = Math.max(0, this.controls.globalReservedBytes - reserved);
    return true;
  }

  async getAssetById(assetId: string): Promise<AssetRecord | null> {
    const a = this.assetsById.get(assetId);
    return a ? { ...a } : null;
  }

  async listUserAssets(userId: string, includePlatform: boolean): Promise<AssetRecord[]> {
    const out: AssetRecord[] = [];
    for (const a of this.assetsById.values()) {
      if (a.scope === "user" && a.ownerId === userId && a.uploadStatus === "verified") {
        out.push({ ...a });
      } else if (includePlatform && a.scope === "platform" && a.uploadStatus === "verified") {
        out.push({ ...a });
      }
    }
    return out.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  }

  async getUserStorageUsage(userId: string): Promise<UserStorageUsageRecord> {
    return { ...this.getOrCreateUsage(userId) };
  }

  async softDeleteAsset(
    assetId: string,
    userId: string,
    forceDetach: boolean
  ): Promise<SoftDeleteResult> {
    const asset = this.assetsById.get(assetId);
    if (!asset || asset.ownerId !== userId) {
      return { ok: false, errorCode: "ASSET_NOT_FOUND", references: [] };
    }
    if (asset.uploadStatus !== "verified") {
      return { ok: false, errorCode: "INVALID_DELETE_STATE", references: [] };
    }

    const activeRefs = this.references.filter((r) => r.assetId === assetId);
    if (activeRefs.length > 0 && !forceDetach) {
      return { ok: false, errorCode: "ASSET_IN_USE", references: activeRefs };
    }

    if (activeRefs.length > 0 && forceDetach) {
      const immutableRefs = activeRefs.filter(
        (r) => r.refSource === "published_snapshot" || r.refSource === "version"
      );
      if (immutableRefs.length > 0) {
        return { ok: false, errorCode: "ASSET_LOCKED_BY_SNAPSHOT", references: immutableRefs };
      }
      for (let i = this.references.length - 1; i >= 0; i -= 1) {
        if (this.references[i].assetId === assetId && this.references[i].refSource === "draft") {
          this.references.splice(i, 1);
        }
      }
    }

    asset.uploadStatus = "deleting";
    asset.purgeAfter = new Date(this.nowMs() + 7 * 86400 * 1000).toISOString();
    asset.updatedAt = new Date(this.nowMs()).toISOString();

    const usage = this.getOrCreateUsage(userId);
    usage.usedBytes = Math.max(0, usage.usedBytes - asset.sizeBytes);
    usage.retainedDeletedBytes += asset.sizeBytes;
    usage.assetCount = Math.max(0, usage.assetCount - 1);

    this.controls.globalUsedBytes = Math.max(0, this.controls.globalUsedBytes - asset.sizeBytes);
    this.controls.globalRetainedDeletedBytes += asset.sizeBytes;

    return { ok: true, errorCode: null, references: [] };
  }

  async completeAssetPurge(assetId: string): Promise<boolean> {
    const asset = this.assetsById.get(assetId);
    if (!asset || asset.uploadStatus !== "deleting") return false;
    if (asset.ownerId) {
      const usage = this.getOrCreateUsage(asset.ownerId);
      usage.retainedDeletedBytes = Math.max(0, usage.retainedDeletedBytes - asset.sizeBytes);
    }
    asset.uploadStatus = "deleted";
    asset.updatedAt = new Date(this.nowMs()).toISOString();
    this.controls.globalRetainedDeletedBytes = Math.max(
      0,
      this.controls.globalRetainedDeletedBytes - asset.sizeBytes
    );
    this.controls.r2ClassAOpsMonth += 1;
    return true;
  }

  async listExpiredPendingAssets(nowIso: string, limit = 50): Promise<AssetRecord[]> {
    const out: AssetRecord[] = [];
    for (const a of this.assetsById.values()) {
      if (a.uploadStatus === "pending" && a.expiresAt && a.expiresAt < nowIso) {
        out.push({ ...a });
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  async listPurgeableDeletingAssets(nowIso: string, limit = 50): Promise<AssetRecord[]> {
    const out: AssetRecord[] = [];
    for (const a of this.assetsById.values()) {
      if (a.uploadStatus === "deleting" && a.purgeAfter && a.purgeAfter <= nowIso) {
        out.push({ ...a });
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  async syncPortfolioAssetReferences(
    portfolioId: string,
    _userId: string,
    refs: Array<{ assetId: string; nodeId: string; fieldPath: string; refSource?: AssetReferenceSource }>
  ): Promise<void> {
    for (let i = this.references.length - 1; i >= 0; i -= 1) {
      if (
        this.references[i].portfolioId === portfolioId &&
        this.references[i].refSource === "draft"
      ) {
        this.references.splice(i, 1);
      }
    }
    const nowIso = new Date(this.nowMs()).toISOString();
    for (const ref of refs) {
      if (!this.assetsById.has(ref.assetId)) continue;
      this.references.push({
        id: crypto.randomUUID(),
        assetId: ref.assetId,
        portfolioId,
        refSource: ref.refSource ?? "draft",
        sourceRecordId: null,
        nodeId: ref.nodeId,
        fieldPath: ref.fieldPath,
        createdAt: nowIso,
      });
    }
  }
}
