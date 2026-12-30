import { presignR2Url, type R2SigningConfig } from "./sigV4";
import type {
  PresignedReadRequest,
  PresignedReadResult,
  PresignedUploadRequest,
  PresignedUploadResult,
  R2BucketLike,
  StorageAdapter,
  StorageHeadResult,
  StorageOperationMetrics,
} from "./StorageAdapter";

export interface CloudflareR2AdapterOptions {
  bucket: R2BucketLike;
  signing: R2SigningConfig;
  keyPrefix?: string; // Optional server-controlled staging namespace prefix e.g. "staging/"
  metrics?: StorageOperationMetrics;
}

function normalizeKeyPrefix(raw?: string): string {
  const clean = (raw || "").trim().replace(/^\/+/, "");
  if (!clean) return "";
  if (!/^[a-z0-9_-]+\/?$/i.test(clean)) {
    throw new Error("Invalid R2_KEY_PREFIX: must match ^[a-z0-9_-]+/?$");
  }
  return clean.endsWith("/") ? clean : `${clean}/`;
}

/**
 * Cloudflare R2 StorageAdapter combining:
 * - Native Cloudflare Workers `R2Bucket` binding for zero-hop head/range/copy/delete
 * - Atomic ETag precondition (`onlyIf: { etagMatches }`) preventing TOCTOU swaps
 * - Lightweight WebCrypto SigV4 presigner for direct browser PUT & private GET URLs
 */
export class CloudflareR2StorageAdapter implements StorageAdapter {
  public readonly providerName = "cloudflare_r2";
  private readonly bucket: R2BucketLike;
  private readonly signing: R2SigningConfig;
  private readonly keyPrefix: string;
  private readonly metrics?: StorageOperationMetrics;

  constructor(options: CloudflareR2AdapterOptions) {
    this.bucket = options.bucket;
    this.signing = options.signing;
    this.keyPrefix = normalizeKeyPrefix(options.keyPrefix);
    this.metrics = options.metrics;
  }

  private physicalKey(logicalKey: string): string {
    return `${this.keyPrefix}${logicalKey.replace(/^\/+/, "")}`;
  }

  async createPresignedUploadUrl(req: PresignedUploadRequest): Promise<PresignedUploadResult> {
    const requiredHeaders: Record<string, string> = {
      "Content-Type": req.contentType,
      "Content-Length": String(req.contentLength),
    };
    const signed = await presignR2Url(this.signing, {
      method: "PUT",
      objectKey: this.physicalKey(req.objectKey),
      expiresInSeconds: req.expiresInSeconds,
      headers: requiredHeaders,
    });
    return {
      url: signed.url,
      method: "PUT",
      requiredHeaders,
      expiresAt: signed.expiresAt,
    };
  }

  async createPresignedReadUrl(req: PresignedReadRequest): Promise<PresignedReadResult> {
    const queryParams: Record<string, string> = {};
    if (req.responseContentType) {
      queryParams["response-content-type"] = req.responseContentType;
    }
    if (req.responseContentDisposition) {
      queryParams["response-content-disposition"] = req.responseContentDisposition;
    }
    queryParams["response-cache-control"] = "private, no-store, max-age=0";

    const signed = await presignR2Url(this.signing, {
      method: "GET",
      objectKey: this.physicalKey(req.objectKey),
      expiresInSeconds: req.expiresInSeconds,
      queryParams,
    });
    return {
      url: signed.url,
      expiresAt: signed.expiresAt,
    };
  }

  async headObject(objectKey: string): Promise<StorageHeadResult> {
    this.metrics?.onClassBOp?.(1);
    const meta = await this.bucket.head(this.physicalKey(objectKey));
    if (!meta) return { exists: false };
    return {
      exists: true,
      contentLength: meta.size,
      contentType: meta.httpMetadata?.contentType,
      etag: meta.etag,
    };
  }

  async getObjectRange(
    objectKey: string,
    offset: number,
    length: number,
    expectedEtag?: string
  ): Promise<Uint8Array | null> {
    this.metrics?.onClassBOp?.(1);
    const obj = await this.bucket.get(this.physicalKey(objectKey), {
      range: { offset, length },
      ...(expectedEtag ? { onlyIf: { etagMatches: expectedEtag } } : {}),
    });
    if (!obj || !obj.body) return null;
    if (expectedEtag && obj.etag && obj.etag !== expectedEtag) return null;
    return new Uint8Array(await obj.arrayBuffer());
  }

  async copyObject(
    sourceKey: string,
    destinationKey: string,
    contentType: string,
    expectedEtag?: string,
    expectedSize?: number
  ): Promise<void> {
    this.metrics?.onClassBOp?.(1);
    const src = await this.bucket.get(
      this.physicalKey(sourceKey),
      expectedEtag ? { onlyIf: { etagMatches: expectedEtag } } : undefined
    );
    if (!src || !src.body) {
      throw new Error(
        expectedEtag
          ? "ETAG_MISMATCH: Source object was modified or removed prior to promotion"
          : `Source object not found for promotion: ${sourceKey}`
      );
    }
    if (expectedEtag && src.etag && src.etag !== expectedEtag) {
      throw new Error("ETAG_MISMATCH: Source object ETag changed prior to promotion");
    }
    if (expectedSize !== undefined && src.size !== expectedSize) {
      throw new Error("SIZE_MISMATCH: Source object size changed prior to promotion");
    }
    this.metrics?.onClassAOp?.(1);
    await this.bucket.put(this.physicalKey(destinationKey), src.body, {
      httpMetadata: {
        contentType,
        cacheControl: "private, max-age=31536000, immutable",
        contentDisposition: "inline",
      },
    });
  }

  async deleteObject(objectKey: string): Promise<void> {
    this.metrics?.onClassAOp?.(1);
    await this.bucket.delete(this.physicalKey(objectKey));
  }
}
