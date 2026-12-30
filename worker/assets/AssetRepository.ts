import type { UserAssetCategory } from "./objectKeys";

export type AssetUploadStatus = "pending" | "verified" | "failed" | "deleting" | "deleted";
export type AssetScope = "platform" | "user";
export type AssetVisibility = "private" | "public_platform" | "published";
export type AssetReferenceSource = "draft" | "version" | "published_snapshot";

export interface AssetRecord {
  id: string;
  ownerId: string | null;
  scope: AssetScope;
  category: UserAssetCategory | "icon" | "background" | "motion";
  storageProvider: string;
  objectKey: string;
  tempObjectKey: string | null;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  reservedBytes: number;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  visibility: AssetVisibility;
  uploadStatus: AssetUploadStatus;
  sha256Hash: string | null;
  licenseMeta: Record<string, unknown>;
  expiresAt: string | null;
  purgeAfter: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssetReferenceRecord {
  id: string;
  assetId: string;
  portfolioId: string;
  refSource: AssetReferenceSource;
  sourceRecordId: string | null;
  nodeId: string;
  fieldPath: string;
  createdAt: string;
}

export interface UserStorageUsageRecord {
  userId: string;
  usedBytes: number;
  reservedBytes: number;
  retainedDeletedBytes: number;
  quotaBytes: number;
  assetCount: number;
}

export interface PlatformControlsRecord {
  maxRegisteredUsers: number;
  requireBetaAdmission: boolean;
  defaultUserQuotaBytes: number;
  maxImageUploadBytes: number;
  maxVideoUploadBytes: number;
  globalStorageWarnBytes: number;
  globalStorageCapBytes: number;
  uploadRateLimitPerHour: number;
  uploadRateLimitPerDay: number;
  enableR2Uploads: boolean;
  uploadsKillSwitch: boolean;
  globalUsedBytes: number;
  globalReservedBytes: number;
  globalRetainedDeletedBytes: number;
  globalPlatformBytes: number;
  r2ClassAOpsMonth: number;
  r2ClassBOpsMonth: number;
  r2OpsPeriod: string;
}

export interface ReserveUploadParams {
  assetId: string;
  userId: string;
  userEmail: string | null;
  category: UserAssetCategory;
  tempKey: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  ttlSeconds: number;
  storageProvider: string;
}

export interface ReserveUploadResult {
  ok: boolean;
  errorCode: string | null;
  globalWarning: boolean;
  expiresAt: string | null;
  usage?: UserStorageUsageRecord;
}

export interface FinalizeUploadParams {
  assetId: string;
  userId: string;
  finalKey: string;
  actualSizeBytes: number;
  verifiedMime: string;
  width: number | null;
  height: number | null;
  durationSec: number | null;
  sha256Hash: string | null;
}

export interface FinalizeUploadResult {
  ok: boolean;
  errorCode: string | null;
  alreadyVerified: boolean;
}

export interface SoftDeleteResult {
  ok: boolean;
  errorCode: string | null;
  references: AssetReferenceRecord[];
}

export interface AssetRepository {
  getPlatformControls(): Promise<PlatformControlsRecord>;
  recordR2Ops(classADelta: number, classBDelta: number): Promise<void>;
  reserveUpload(params: ReserveUploadParams): Promise<ReserveUploadResult>;
  finalizeUpload(params: FinalizeUploadParams): Promise<FinalizeUploadResult>;
  failUpload(assetId: string, userId: string): Promise<boolean>;
  getAssetById(assetId: string): Promise<AssetRecord | null>;
  getAssetsByIds?(assetIds: string[]): Promise<AssetRecord[]>;
  listUserAssets(userId: string, includePlatform: boolean): Promise<AssetRecord[]>;
  getUserStorageUsage(userId: string): Promise<UserStorageUsageRecord>;
  softDeleteAsset(assetId: string, userId: string, forceDetach: boolean): Promise<SoftDeleteResult>;
  completeAssetPurge(assetId: string): Promise<boolean>;
  listExpiredPendingAssets(nowIso: string, limit?: number): Promise<AssetRecord[]>;
  listPurgeableDeletingAssets(nowIso: string, limit?: number): Promise<AssetRecord[]>;
  syncPortfolioAssetReferences(
    portfolioId: string,
    userId: string,
    refs: Array<{ assetId: string; nodeId: string; fieldPath: string; refSource?: AssetReferenceSource }>
  ): Promise<void>;
}
