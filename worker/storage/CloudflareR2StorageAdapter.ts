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
  metrics?: StorageOperationMetrics;
}

/**
 * Cloudflare R2 StorageAdapter combining:
 * - Native Cloudflare Workers `R2Bucket` binding for zero-hop head/range/copy/delete
 * - Lightweight WebCrypto SigV4 presigner for direct browser PUT & private GET URLs
 */
export class CloudflareR2StorageAdapter implements StorageAdapter {
  public readonly providerName = "cloudflare_r2";
  private readonly bucket: R2BucketLike;
  private readonly signing: R2SigningConfig;
  private readonly metrics?: StorageOperationMetrics;

  constructor(options: CloudflareR2AdapterOptions) {
    this.bucket = options.bucket;
    this.signing = options.signing;
    this.metrics = options.metrics;
  }

  async createPresignedUploadUrl(req: PresignedUploadRequest): Promise<PresignedUploadResult> {
    const requiredHeaders: Record<string, string> = {
      "Content-Type": req.contentType,
      "Content-Length": String(req.contentLength),
    };
    const signed = await presignR2Url(this.signing, {
      method: "PUT",
      objectKey: req.objectKey,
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
      objectKey: req.objectKey,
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
    const meta = await this.bucket.head(objectKey);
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
    length: number
  ): Promise<Uint8Array | null> {
    this.metrics?.onClassBOp?.(1);
    const obj = await this.bucket.get(objectKey, { range: { offset, length } });
    if (!obj) return null;
    return new Uint8Array(await obj.arrayBuffer());
  }

  async copyObject(sourceKey: string, destinationKey: string, contentType: string): Promise<void> {
    this.metrics?.onClassBOp?.(1);
    const src = await this.bucket.get(sourceKey);
    if (!src) {
      throw new Error(`Source object not found for promotion: ${sourceKey}`);
    }
    this.metrics?.onClassAOp?.(1);
    await this.bucket.put(destinationKey, src.body, {
      httpMetadata: {
        contentType,
        cacheControl: "private, max-age=31536000, immutable",
        contentDisposition: "inline",
      },
    });
  }

  async deleteObject(objectKey: string): Promise<void> {
    this.metrics?.onClassAOp?.(1);
    await this.bucket.delete(objectKey);
  }
}
