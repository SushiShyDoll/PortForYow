import type { StorageAdapter } from "../storage/StorageAdapter";
import type {
  AssetRecord,
  AssetReferenceRecord,
  AssetRepository,
  PlatformControlsRecord,
  UserStorageUsageRecord,
} from "./AssetRepository";
import {
  ALLOWED_IMAGE_MIMES,
  ALLOWED_VIDEO_MIMES,
  normalizeAllowedMime,
  validateAssetBinary,
} from "./fileValidator";
import {
  buildUserFinalAssetKey,
  buildUserTempUploadKey,
  isObjectKeyAuthorizedForUser,
  sanitizeOriginalFilename,
  type UserAssetCategory,
} from "./objectKeys";

const UPLOAD_URL_TTL_SECONDS = 120;
const READ_URL_TTL_SECONDS = 900; // 15 minutes

export interface AuthenticatedActor {
  userId: string;
  email: string | null;
}

export interface RequestUploadInput {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  category: UserAssetCategory;
}

export interface FinalizeUploadInput {
  width?: number | null;
  height?: number | null;
  durationSec?: number | null;
}

export interface ServiceResult<T> {
  status: number;
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function mapReserveErrorToHttp(code: string): { status: number; message: string } {
  switch (code) {
    case "UPLOADS_SUSPENDED":
      return { status: 503, message: "Asset uploads are temporarily paused." };
    case "BETA_ADMISSION_REQUIRED":
      return { status: 403, message: "Your account is not admitted to the private beta yet." };
    case "FILE_TOO_LARGE":
      return { status: 413, message: "File exceeds the maximum allowed upload size." };
    case "RATE_LIMIT_HOURLY":
    case "RATE_LIMIT_DAILY":
      return { status: 429, message: "Upload rate limit reached. Please try again later." };
    case "USER_QUOTA_EXCEEDED":
      return { status: 413, message: "Your account storage quota has been reached." };
    case "GLOBAL_STORAGE_CAP_REACHED":
      return {
        status: 503,
        message: "Platform storage capacity safeguard reached. New uploads are paused.",
      };
    default:
      return { status: 400, message: "Unable to reserve upload slot." };
  }
}

export class AssetService {
  private readonly storage: StorageAdapter;
  private readonly repo: AssetRepository;
  private readonly nowFn: () => Date;

  constructor(storage: StorageAdapter, repo: AssetRepository, nowFn: () => Date = () => new Date()) {
    this.storage = storage;
    this.repo = repo;
    this.nowFn = nowFn;
  }

  public async requestUploadUrl(
    actor: AuthenticatedActor,
    input: RequestUploadInput
  ): Promise<
    ServiceResult<{
      assetId: string;
      uploadUrl: string;
      method: "PUT";
      requiredHeaders: Record<string, string>;
      expiresAt: string;
      globalWarning: boolean;
      usage?: UserStorageUsageRecord;
    }>
  > {
    const normalizedMime = normalizeAllowedMime(input.mimeType);
    if (!normalizedMime) {
      return {
        status: 400,
        ok: false,
        error: {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "Unsupported or prohibited file type (raw SVG and executable files are blocked).",
        },
      };
    }

    if (input.category === "video" && !ALLOWED_VIDEO_MIMES.has(normalizedMime)) {
      return {
        status: 400,
        ok: false,
        error: { code: "CATEGORY_MIME_MISMATCH", message: "Video uploads must be MP4 or WebM." },
      };
    }
    if (input.category !== "video" && !ALLOWED_IMAGE_MIMES.has(normalizedMime)) {
      return {
        status: 400,
        ok: false,
        error: {
          code: "CATEGORY_MIME_MISMATCH",
          message: "Image uploads must be PNG, JPEG, WebP, AVIF, or GIF.",
        },
      };
    }

    if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
      return {
        status: 400,
        ok: false,
        error: { code: "INVALID_SIZE", message: "File size must be a positive integer." },
      };
    }

    const assetId = crypto.randomUUID();
    const uploadToken = crypto.randomUUID();
    const safeFilename = sanitizeOriginalFilename(input.filename);
    const tempKey = buildUserTempUploadKey(actor.userId, uploadToken, normalizedMime);

    const reservation = await this.repo.reserveUpload({
      assetId,
      userId: actor.userId,
      userEmail: actor.email,
      category: input.category,
      tempKey,
      originalFilename: safeFilename,
      mimeType: normalizedMime,
      sizeBytes: Math.floor(input.sizeBytes),
      ttlSeconds: UPLOAD_URL_TTL_SECONDS,
      storageProvider: this.storage.providerName,
    });

    if (!reservation.ok) {
      const mapped = mapReserveErrorToHttp(reservation.errorCode || "RESERVE_FAILED");
      return {
        status: mapped.status,
        ok: false,
        error: { code: reservation.errorCode || "RESERVE_FAILED", message: mapped.message },
      };
    }

    const presigned = await this.storage.createPresignedUploadUrl({
      objectKey: tempKey,
      contentType: normalizedMime,
      contentLength: Math.floor(input.sizeBytes),
      expiresInSeconds: UPLOAD_URL_TTL_SECONDS,
    });

    return {
      status: 200,
      ok: true,
      data: {
        assetId,
        uploadUrl: presigned.url,
        method: presigned.method,
        requiredHeaders: presigned.requiredHeaders,
        expiresAt: reservation.expiresAt || presigned.expiresAt,
        globalWarning: reservation.globalWarning,
        usage: reservation.usage,
      },
    };
  }

  public async finalizeUpload(
    actor: AuthenticatedActor,
    assetId: string,
    input: FinalizeUploadInput = {}
  ): Promise<
    ServiceResult<{
      asset: AssetRecord;
      signedReadUrl: string;
      readUrlExpiresAt: string;
      alreadyVerified: boolean;
      usage: UserStorageUsageRecord;
    }>
  > {
    const asset = await this.repo.getAssetById(assetId);
    if (!asset) {
      return {
        status: 404,
        ok: false,
        error: { code: "ASSET_NOT_FOUND", message: "Asset not found." },
      };
    }
    if (asset.scope !== "user" || asset.ownerId !== actor.userId) {
      return {
        status: 403,
        ok: false,
        error: { code: "FORBIDDEN", message: "You do not own this asset." },
      };
    }

    // Idempotent retry on an already-verified immutable asset (prevents double quota or replay overwrite)
    if (asset.uploadStatus === "verified") {
      const signed = await this.storage.createPresignedReadUrl({
        objectKey: asset.objectKey,
        expiresInSeconds: READ_URL_TTL_SECONDS,
        responseContentType: asset.mimeType,
        responseContentDisposition: "inline",
      });
      const usage = await this.repo.getUserStorageUsage(actor.userId);
      return {
        status: 200,
        ok: true,
        data: {
          asset,
          signedReadUrl: signed.url,
          readUrlExpiresAt: signed.expiresAt,
          alreadyVerified: true,
          usage,
        },
      };
    }

    if (asset.uploadStatus !== "pending") {
      return {
        status: 409,
        ok: false,
        error: {
          code: "INVALID_UPLOAD_STATE",
          message: `Cannot finalize asset in state "${asset.uploadStatus}".`,
        },
      };
    }

    const tempKey = asset.tempObjectKey || asset.objectKey;
    const head = await this.storage.headObject(tempKey);

    if (!head.exists || !head.contentLength || head.contentLength <= 0) {
      const expired = asset.expiresAt ? new Date(asset.expiresAt).getTime() < this.nowFn().getTime() : false;
      await this.repo.failUpload(asset.id, actor.userId);
      return {
        status: expired ? 410 : 400,
        ok: false,
        error: {
          code: expired ? "UPLOAD_EXPIRED" : "OBJECT_NOT_UPLOADED",
          message: expired
            ? "Upload reservation expired before object arrived."
            : "Uploaded file was not found in temporary storage.",
        },
      };
    }

    if (head.contentLength > asset.reservedBytes) {
      await this.storage.deleteObject(tempKey).catch(() => {});
      await this.repo.failUpload(asset.id, actor.userId);
      return {
        status: 400,
        ok: false,
        error: {
          code: "UPLOAD_SIZE_EXCEEDS_RESERVATION",
          message: "Uploaded object size exceeds the reserved quota.",
        },
      };
    }

    // Capture exact ETag + size at validation time to eliminate TOCTOU modification races
    const expectedEtag = head.etag;
    const expectedSize = head.contentLength;

    // Format-specific structural binary validation locked to expectedEtag
    const headerBytes = await this.storage.getObjectRange(
      tempKey,
      0,
      Math.min(1024, expectedSize),
      expectedEtag
    );
    const validation = headerBytes
      ? validateAssetBinary(headerBytes, asset.mimeType)
      : { valid: false, reason: "Object header unreadable or modified during validation" };

    if (!validation.valid || !validation.detectedMime) {
      await this.storage.deleteObject(tempKey).catch(() => {});
      await this.repo.failUpload(asset.id, actor.userId);
      return {
        status: 400,
        ok: false,
        error: {
          code: "UPLOAD_VERIFICATION_FAILED",
          message: validation.reason || "File content validation failed.",
        },
      };
    }

    const userCategory = asset.category as UserAssetCategory;
    const finalKey = buildUserFinalAssetKey(
      actor.userId,
      userCategory,
      asset.id,
      validation.detectedMime
    );

    // Promote temp -> immutable finalized key with atomic ETag + size verification
    try {
      await this.storage.copyObject(
        tempKey,
        finalKey,
        validation.detectedMime,
        expectedEtag,
        expectedSize
      );
    } catch (err) {
      // Handle concurrent finalization race cleanly: if a parallel request already verified this asset, return idempotent 200
      const latest = await this.repo.getAssetById(asset.id);
      if (latest && latest.ownerId === actor.userId && latest.uploadStatus === "verified") {
        const signed = await this.storage.createPresignedReadUrl({
          objectKey: latest.objectKey,
          expiresInSeconds: READ_URL_TTL_SECONDS,
          responseContentType: latest.mimeType,
          responseContentDisposition: "inline",
        });
        const usage = await this.repo.getUserStorageUsage(actor.userId);
        return {
          status: 200,
          ok: true,
          data: {
            asset: latest,
            signedReadUrl: signed.url,
            readUrlExpiresAt: signed.expiresAt,
            alreadyVerified: true,
            usage,
          },
        };
      }

      // Otherwise treat as TOCTOU tamper/modification: delete tampered temp object and release reservation
      await this.storage.deleteObject(tempKey).catch(() => {});
      await this.repo.failUpload(asset.id, actor.userId);
      const isEtagMismatch = err instanceof Error && err.message.includes("ETAG_MISMATCH");
      return {
        status: 409,
        ok: false,
        error: {
          code: isEtagMismatch ? "UPLOAD_MODIFIED_DURING_FINALIZATION" : "UPLOAD_PROMOTION_FAILED",
          message: isEtagMismatch
            ? "Uploaded object changed between validation and finalization. Upload rejected."
            : "Failed to promote validated upload into immutable storage.",
        },
      };
    }

    await this.storage.deleteObject(tempKey).catch(() => {});

    const fin = await this.repo.finalizeUpload({
      assetId: asset.id,
      userId: actor.userId,
      finalKey,
      actualSizeBytes: expectedSize,
      verifiedMime: validation.detectedMime,
      width: validation.width ?? input.width ?? null,
      height: validation.height ?? input.height ?? null,
      durationSec: input.durationSec ?? null,
      sha256Hash: null,
    });

    if (!fin.ok) {
      if (!fin.alreadyVerified) {
        await this.storage.deleteObject(finalKey).catch(() => {});
      }
      return {
        status: 409,
        ok: false,
        error: {
          code: fin.errorCode || "FINALIZE_FAILED",
          message: "Failed to finalize asset record.",
        },
      };
    }

    const nowIso = this.nowFn().toISOString();
    const resolvedWidth = validation.width ?? input.width ?? null;
    const resolvedHeight = validation.height ?? input.height ?? null;
    const resolvedDuration = input.durationSec ?? null;

    let updated: AssetRecord;
    if (fin.alreadyVerified) {
      updated = (await this.repo.getAssetById(asset.id)) ?? asset;
    } else {
      // Avoid a redundant post-finalize PostgREST round-trip; construct exact verified record
      updated = {
        ...asset,
        objectKey: finalKey,
        sizeBytes: expectedSize,
        reservedBytes: 0,
        mimeType: validation.detectedMime,
        width: resolvedWidth,
        height: resolvedHeight,
        durationSec: resolvedDuration,
        uploadStatus: "verified",
        expiresAt: null,
        updatedAt: nowIso,
      };
    }

    const [signed, usage] = await Promise.all([
      this.storage.createPresignedReadUrl({
        objectKey: updated.objectKey,
        expiresInSeconds: READ_URL_TTL_SECONDS,
        responseContentType: updated.mimeType,
        responseContentDisposition: "inline",
      }),
      this.repo.getUserStorageUsage(actor.userId),
    ]);

    return {
      status: 200,
      ok: true,
      data: {
        asset: updated,
        signedReadUrl: signed.url,
        readUrlExpiresAt: signed.expiresAt,
        alreadyVerified: fin.alreadyVerified,
        usage,
      },
    };
  }

  public async getSignedReadUrl(
    actor: AuthenticatedActor,
    assetId: string
  ): Promise<
    ServiceResult<{
      assetId: string;
      url: string;
      expiresAt: string;
      mimeType: string;
    }>
  > {
    const asset = await this.repo.getAssetById(assetId);
    if (!asset || asset.uploadStatus !== "verified") {
      return {
        status: 404,
        ok: false,
        error: { code: "ASSET_NOT_FOUND", message: "Asset not found." },
      };
    }

    const isOwner = asset.scope === "user" && asset.ownerId === actor.userId;
    const isPlatform = asset.scope === "platform";
    if (!isOwner && !isPlatform) {
      return {
        status: 403,
        ok: false,
        error: { code: "FORBIDDEN", message: "Access to this private asset is denied." },
      };
    }

    if (!isObjectKeyAuthorizedForUser(asset.objectKey, asset.scope, asset.ownerId)) {
      return {
        status: 403,
        ok: false,
        error: { code: "INVALID_OBJECT_SCOPE", message: "Asset key failed scope verification." },
      };
    }

    const signed = await this.storage.createPresignedReadUrl({
      objectKey: asset.objectKey,
      expiresInSeconds: READ_URL_TTL_SECONDS,
      responseContentType: asset.mimeType,
      responseContentDisposition: "inline",
    });

    await this.repo.recordR2Ops(0, 1);

    return {
      status: 200,
      ok: true,
      data: {
        assetId: asset.id,
        url: signed.url,
        expiresAt: signed.expiresAt,
        mimeType: asset.mimeType,
      },
    };
  }

  public async signReadBatch(
    actor: AuthenticatedActor,
    assetIds: string[]
  ): Promise<
    ServiceResult<{
      urls: Record<string, { url: string; expiresAt: string; mimeType: string }>;
      denied: string[];
    }>
  > {
    const unique = Array.from(new Set(assetIds.slice(0, 64)));
    const urls: Record<string, { url: string; expiresAt: string; mimeType: string }> = {};
    const denied: string[] = [];

    // Fetch all requested assets in a single batched DB lookup when supported
    const byId = new Map<string, AssetRecord>();
    if (this.repo.getAssetsByIds) {
      const rows = await this.repo.getAssetsByIds(unique);
      for (const row of rows) byId.set(row.id, row);
    } else {
      const rows = await Promise.all(unique.map((id) => this.repo.getAssetById(id)));
      for (const row of rows) {
        if (row) byId.set(row.id, row);
      }
    }

    const authorized: AssetRecord[] = [];
    for (const id of unique) {
      const asset = byId.get(id);
      if (!asset || asset.uploadStatus !== "verified") {
        denied.push(id);
        continue;
      }
      const isOwner = asset.scope === "user" && asset.ownerId === actor.userId;
      const isPlatform = asset.scope === "platform";
      if ((!isOwner && !isPlatform) || !isObjectKeyAuthorizedForUser(asset.objectKey, asset.scope, asset.ownerId)) {
        denied.push(id);
        continue;
      }
      authorized.push(asset);
    }

    if (authorized.length > 0) {
      const signedList = await Promise.all(
        authorized.map(async (asset) => {
          const signed = await this.storage.createPresignedReadUrl({
            objectKey: asset.objectKey,
            expiresInSeconds: READ_URL_TTL_SECONDS,
            responseContentType: asset.mimeType,
            responseContentDisposition: "inline",
          });
          return { asset, signed };
        })
      );
      for (const { asset, signed } of signedList) {
        urls[asset.id] = {
          url: signed.url,
          expiresAt: signed.expiresAt,
          mimeType: asset.mimeType,
        };
      }
      await this.repo.recordR2Ops(0, authorized.length);
    }

    return { status: 200, ok: true, data: { urls, denied } };
  }

  public async listAssets(
    actor: AuthenticatedActor,
    includePlatform = true
  ): Promise<
    ServiceResult<{
      items: AssetRecord[];
      usage: UserStorageUsageRecord;
    }>
  > {
    const [items, usage] = await Promise.all([
      this.repo.listUserAssets(actor.userId, includePlatform),
      this.repo.getUserStorageUsage(actor.userId),
    ]);
    return { status: 200, ok: true, data: { items, usage } };
  }

  public async deleteAsset(
    actor: AuthenticatedActor,
    assetId: string,
    forceDetach = false
  ): Promise<
    ServiceResult<{
      deleted: boolean;
      assetId: string;
      usage: UserStorageUsageRecord;
    }>
  > {
    const asset = await this.repo.getAssetById(assetId);
    if (!asset) {
      return {
        status: 404,
        ok: false,
        error: { code: "ASSET_NOT_FOUND", message: "Asset not found." },
      };
    }
    if (asset.scope !== "user" || asset.ownerId !== actor.userId) {
      return {
        status: 403,
        ok: false,
        error: { code: "FORBIDDEN", message: "You do not have permission to delete this asset." },
      };
    }

    const res = await this.repo.softDeleteAsset(assetId, actor.userId, forceDetach);
    if (!res.ok) {
      const status =
        res.errorCode === "ASSET_IN_USE" || res.errorCode === "ASSET_LOCKED_BY_SNAPSHOT"
          ? 409
          : 400;
      return {
        status,
        ok: false,
        error: {
          code: res.errorCode || "DELETE_FAILED",
          message:
            res.errorCode === "ASSET_IN_USE"
              ? "Asset is currently referenced by one or more portfolios."
              : res.errorCode === "ASSET_LOCKED_BY_SNAPSHOT"
                ? "Asset is referenced by an immutable version or published snapshot."
                : "Could not delete asset.",
          details: res.references.length > 0 ? { references: res.references } : undefined,
        },
      };
    }

    const usage = await this.repo.getUserStorageUsage(actor.userId);
    return { status: 200, ok: true, data: { deleted: true, assetId, usage } };
  }

  /**
   * Releases abandoned expired `pending` reservations (deleting any orphaned temp objects)
   * and physically purges `deleting` objects past their 7-day retention deadline,
   * decrementing `retained_deleted_bytes` ONLY after R2 deletion succeeds.
   */
  public async runCleanup(): Promise<{
    expiredReleased: number;
    purgedObjects: number;
    controls: PlatformControlsRecord;
  }> {
    const nowIso = this.nowFn().toISOString();
    let expiredReleased = 0;
    let purgedObjects = 0;

    const expiredPending = await this.repo.listExpiredPendingAssets(nowIso, 100);
    for (const asset of expiredPending) {
      const tempKey = asset.tempObjectKey || asset.objectKey;
      await this.storage.deleteObject(tempKey).catch(() => {});
      if (asset.ownerId) {
        const failed = await this.repo.failUpload(asset.id, asset.ownerId);
        if (failed) expiredReleased += 1;
      }
    }

    const purgeable = await this.repo.listPurgeableDeletingAssets(nowIso, 100);
    for (const asset of purgeable) {
      await this.storage.deleteObject(asset.objectKey);
      const purged = await this.repo.completeAssetPurge(asset.id);
      if (purged) purgedObjects += 1;
    }

    const controls = await this.repo.getPlatformControls();
    return { expiredReleased, purgedObjects, controls };
  }
}
